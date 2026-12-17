import { useEffect, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(evt: BeforeInstallPromptEvent | null) => void>();

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    promptListeners.forEach((cb) => cb(cachedDeferredPrompt));
  });
  window.addEventListener('appinstalled', () => {
    cachedDeferredPrompt = null;
    promptListeners.forEach((cb) => cb(null));
  });
}

let swInitialized = false;
let swRegistration: ServiceWorkerRegistration | null = null;
let updateSWCallback: ((reloadPage?: boolean) => Promise<void>) | null = null;
let updateAvailableState = false;
let isCheckingState = false;
let isUpdatingState = false;
let controllerAlreadyChanged = false;
let updateBannerDismissedState = false;

interface UpdateStateSnapshot {
  updateAvailable: boolean;
  isChecking: boolean;
  isUpdating: boolean;
  bannerDismissed: boolean;
}

const updateListeners = new Set<(snap: UpdateStateSnapshot) => void>();

function emitUpdateState(): void {
  const snap: UpdateStateSnapshot = {
    updateAvailable: updateAvailableState,
    isChecking: isCheckingState,
    isUpdating: isUpdatingState,
    bannerDismissed: updateBannerDismissedState,
  };
  updateListeners.forEach((cb) => cb(snap));
}

function setUpdateAvailable(next: boolean): void {
  if (updateAvailableState === next) return;
  updateAvailableState = next;
  if (next) {
    updateBannerDismissedState = false;
  }
  emitUpdateState();
}

export function dismissUpdateBanner(): void {
  if (updateBannerDismissedState) return;
  updateBannerDismissedState = true;
  emitUpdateState();
}

const watchedRegistrations = new WeakSet<ServiceWorkerRegistration>();
let lastAutoCheckAt = 0;

function triggerBackgroundUpdateCheck(force = false): void {
  if (typeof window === 'undefined' || !swRegistration) return;
  if (swRegistration.waiting && navigator.serviceWorker?.controller) {
    setUpdateAvailable(true);
    return;
  }
  if (!navigator.onLine) return;
  if (!force && document.visibilityState !== 'visible') return;
  const now = Date.now();
  if (!force && now - lastAutoCheckAt < 10_000) return;
  lastAutoCheckAt = now;
  swRegistration.update().catch(() => {});
}

function activateWaitingWorker(reg: ServiceWorkerRegistration): boolean {
  if (reg.waiting && navigator.serviceWorker?.controller) {
    try {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      return true;
    } catch {
      // fall through
    }
  }
  return false;
}

function watchRegistration(reg: ServiceWorkerRegistration): void {
  swRegistration = reg;
  if (reg.waiting && navigator.serviceWorker?.controller) {
    setUpdateAvailable(true);
  }
  if (watchedRegistrations.has(reg)) return;
  watchedRegistrations.add(reg);

  reg.addEventListener('updatefound', () => {
    const installing = reg.installing;
    if (!installing) return;
    installing.addEventListener('statechange', () => {
      if (installing.state === 'installed' && navigator.serviceWorker?.controller) {
        setUpdateAvailable(true);
      }
    });
  });
}

export function initPWAUpdates(): void {
  if (swInitialized || typeof window === 'undefined') return;
  swInitialized = true;

  const hadControllerAtBoot =
    'serviceWorker' in navigator && !!navigator.serviceWorker.controller;

  try {
    updateSWCallback = registerSW({
      immediate: true,
      onNeedRefresh() {
        setUpdateAvailable(true);
      },
      onRegisteredSW(_swUrl, reg) {
        if (!reg) return;
        watchRegistration(reg);
        triggerBackgroundUpdateCheck(true);
      },
    });
  } catch {
    // ignore registration failure in restricted environments
  }

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistration?.()
      .then((reg) => {
        if (!reg) return;
        watchRegistration(reg);
        triggerBackgroundUpdateCheck(true);
      })
      .catch(() => {});

    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloading) return;
      if (isUpdatingState) {
        setUpdateAvailable(false);
        reloading = true;
        window.location.reload();
        return;
      }
      if (hadControllerAtBoot) {
        controllerAlreadyChanged = true;
        setUpdateAvailable(true);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        triggerBackgroundUpdateCheck();
      }
    });
    window.addEventListener('focus', () => triggerBackgroundUpdateCheck());
    window.addEventListener('online', () => triggerBackgroundUpdateCheck(true));

    window.setInterval(() => {
      triggerBackgroundUpdateCheck();
    }, 2 * 60 * 1000);
  }
}

export type UpdateCheckOutcome = 'update' | 'latest' | 'unavailable';

export function usePWAUpdate() {
  const [snap, setSnap] = useState<UpdateStateSnapshot>(() => ({
    updateAvailable: updateAvailableState,
    isChecking: isCheckingState,
    isUpdating: isUpdatingState,
    bannerDismissed: updateBannerDismissedState,
  }));

  useEffect(() => {
    const onChange = (next: UpdateStateSnapshot) => setSnap(next);
    updateListeners.add(onChange);
    setSnap({
      updateAvailable: updateAvailableState,
      isChecking: isCheckingState,
      isUpdating: isUpdatingState,
      bannerDismissed: updateBannerDismissedState,
    });
    return () => {
      updateListeners.delete(onChange);
    };
  }, []);

  const checkForUpdate = async (): Promise<UpdateCheckOutcome> => {
    if (updateAvailableState) return 'update';
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      return 'unavailable';
    }
    if (isCheckingState) {
      return updateAvailableState ? 'update' : 'latest';
    }
    isCheckingState = true;
    emitUpdateState();
    try {
      const reg = swRegistration ?? (await navigator.serviceWorker.getRegistration()) ?? null;
      if (!reg) return 'unavailable';
      watchRegistration(reg);
      if (reg.waiting && navigator.serviceWorker.controller) {
        setUpdateAvailable(true);
        return 'update';
      }
      await reg.update();
      if (reg.waiting && navigator.serviceWorker.controller) {
        setUpdateAvailable(true);
        return 'update';
      }
      const installing = reg.installing;
      if (installing) {
        await new Promise<void>((resolve) => {
          const timer = window.setTimeout(resolve, 4000);
          const onState = () => {
            if (
              installing.state === 'installed' ||
              installing.state === 'redundant' ||
              installing.state === 'activated'
            ) {
              window.clearTimeout(timer);
              installing.removeEventListener('statechange', onState);
              resolve();
            }
          };
          installing.addEventListener('statechange', onState);
        });
      }
      if ((reg.waiting && navigator.serviceWorker.controller) || updateAvailableState) {
        setUpdateAvailable(true);
        return 'update';
      }
      return 'latest';
    } catch {
      return 'unavailable';
    } finally {
      isCheckingState = false;
      emitUpdateState();
    }
  };

  const applyUpdate = async (onBeforeReload?: () => void): Promise<void> => {
    if (isUpdatingState) return;
    isUpdatingState = true;
    emitUpdateState();
    try {
      onBeforeReload?.();
    } catch {
      // keep updating even if save callback throws
    }
    if (controllerAlreadyChanged) {
      window.location.reload();
      return;
    }
    try {
      const reg = swRegistration ?? (await navigator.serviceWorker?.getRegistration()) ?? null;
      if (reg?.waiting) {
        if (updateSWCallback) {
          await updateSWCallback(true);
        } else {
          activateWaitingWorker(reg);
        }
      } else if (updateSWCallback) {
        await updateSWCallback(true);
      }
    } catch {
      // fall through to reload fallback
    }
    window.setTimeout(() => {
      window.location.reload();
    }, 1500);
  };

  return {
    updateAvailable: snap.updateAvailable,
    isChecking: snap.isChecking,
    isUpdating: snap.isUpdating,
    bannerDismissed: snap.bannerDismissed,
    dismissBanner: dismissUpdateBanner,
    checkForUpdate,
    applyUpdate,
  };
}

function checkIsStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    nav.standalone === true
  );
}

function checkIsIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isAppleTouchMac =
    navigator.platform === 'MacIntel' && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  return /iphone|ipad|ipod/.test(ua) || isAppleTouchMac;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone());
  const [isIOS] = useState<boolean>(() => checkIsIOS());

  useEffect(() => {
    setIsInstalled(checkIsStandalone());

    const syncPrompt = (evt: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(evt);
    };
    promptListeners.add(syncPrompt);

    const onInstalled = () => {
      cachedDeferredPrompt = null;
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    const standaloneMq = window.matchMedia('(display-mode: standalone)');
    const onDisplayChange = () => setIsInstalled(checkIsStandalone());

    window.addEventListener('appinstalled', onInstalled);
    standaloneMq.addEventListener?.('change', onDisplayChange);

    return () => {
      promptListeners.delete(syncPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      standaloneMq.removeEventListener?.('change', onDisplayChange);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    const promptEvt = deferredPrompt || cachedDeferredPrompt;
    if (!promptEvt) return false;
    try {
      await promptEvt.prompt();
      const { outcome } = await promptEvt.userChoice;
      if (outcome === 'accepted') {
        cachedDeferredPrompt = null;
        setDeferredPrompt(null);
        setIsInstalled(true);
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}
