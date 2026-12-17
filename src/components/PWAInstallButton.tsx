import { useEffect, useState } from 'react';
import { useOnlineStatus, usePWAInstall, usePWAUpdate } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'home' | 'settings';
  onInstalled?: () => void;
}

export function PWAInstallButton({ variant = 'home', onInstalled }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        onInstalled?.();
        return;
      }
    }
    setGuideOpen(true);
  };

  return (
    <>
      <button
        type="button"
        data-pwa-install="1"
        className={variant === 'home' ? 'go sec isFull isInstall' : 'btn sm isInstallSettings'}
        onClick={handleClick}
      >
        {variant === 'home' ? (
          <>
            <span className="goIc" aria-hidden="true">📲</span>
            <span>{isInstallable ? 'ติดตั้งเป็นแอปลงเครื่อง' : 'ติดตั้งลงหน้าจอหลัก'}</span>
          </>
        ) : (
          <span>📲 ติดตั้งลงเครื่อง</span>
        )}
      </button>

      {guideOpen && (
        <div
          className="ov pwaGuideOv"
          data-pwa-install="1"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="card cardSteady pwaGuideCard"
            data-pwa-install="1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cardHead hasCloseBtn">
              <div className="cardHeadMain">
                <h2>ติดตั้งลงเครื่อง</h2>
              </div>
              <button
                type="button"
                className="modalCloseX"
                aria-label="ปิด"
                onClick={() => setGuideOpen(false)}
              >
                ✕
              </button>
            </div>

            <div className="cardBody pwaGuideBody">
              <div className="pwaGuideAppRow">
                <img
                  src="./pwa-192x192.png"
                  alt="Sky Sect"
                  className="pwaGuideIcon"
                  referrerPolicy="no-referrer"
                />
                <div className="pwaGuideAppInfo">
                  <b>Sky Sect: สำนักเซียนลอยฟ้า</b>
                  <span>เปิดเล่นเต็มจอไร้แถบเบราว์เซอร์ พร้อมเล่นออฟไลน์ได้</span>
                </div>
              </div>

              {isIOS ? (
                <ol className="pwaGuideSteps">
                  <li>
                    เปิดด้วยเบราว์เซอร์ <b>Safari</b> แล้วแตะปุ่ม <b>แชร์ (Share ⬆️)</b> ที่แถบเครื่องมือ
                  </li>
                  <li>
                    เลื่อนลงแล้วเลือก <b>&ldquo;เพิ่มไปยังหน้าจอโฮม&rdquo; (Add to Home Screen)</b>
                  </li>
                  <li>
                    แตะ <b>เพิ่ม (Add)</b> ที่มุมขวาบน เพื่อเข้าเล่นแบบแอปเต็มจอได้เลย
                  </li>
                </ol>
              ) : (
                <ol className="pwaGuideSteps">
                  <li>
                    แตะเมนูเบราว์เซอร์ <b>⋮</b> (Chrome / Edge) ที่มุมขวาบน
                  </li>
                  <li>
                    เลือก <b>&ldquo;ติดตั้งแอป&rdquo;</b> หรือ <b>&ldquo;เพิ่มลงในหน้าจอหลัก&rdquo;</b>
                  </li>
                  <li>
                    หากเปิดผ่านลิงก์ในแชท (เช่น LINE / Facebook) ให้เลือก <b>เปิดในเบราว์เซอร์</b> ก่อนติดตั้ง
                  </li>
                </ol>
              )}
            </div>

            <div className="cardFoot">
              <button
                type="button"
                className="btn sm"
                onClick={() => setGuideOpen(false)}
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface PWAUpdateButtonProps {
  variant?: 'settings' | 'home' | 'top' | 'manual';
  onBeforeUpdate?: () => void;
  onStatusMessage?: (msg: string) => void;
}

export function PWAUpdateButton({
  variant = 'settings',
  onBeforeUpdate,
  onStatusMessage,
}: PWAUpdateButtonProps) {
  const { updateAvailable, isChecking, isUpdating, checkForUpdate, applyUpdate } = usePWAUpdate();

  if (variant !== 'settings' && !updateAvailable) {
    return null;
  }

  const handleClick = async () => {
    if (updateAvailable) {
      await applyUpdate(onBeforeUpdate);
      return;
    }
    const res = await checkForUpdate();
    if (res === 'update') {
      await applyUpdate(onBeforeUpdate);
    } else if (res === 'latest') {
      onStatusMessage?.('✅ เกมเป็นเวอร์ชั่นล่าสุดแล้ว');
    } else {
      onStatusMessage?.('ℹ️ ยังไม่พบการอัปเดตในสภาพแวดล้อมนี้');
    }
  };

  if (variant === 'home') {
    return (
      <button
        type="button"
        data-pwa-install="1"
        className="go sec isFull isUpdateHome"
        disabled={isUpdating}
        onClick={handleClick}
      >
        <span className="goIc" aria-hidden="true">
          {isUpdating ? '⏳' : '🔄'}
        </span>
        <span>
          {isUpdating ? 'กำลังบันทึกและอัปเดตเกม...' : 'มีเวอร์ชั่นใหม่! กดเพื่ออัปเดต'}
        </span>
      </button>
    );
  }

  if (variant === 'top' || variant === 'manual') {
    return (
      <button
        type="button"
        data-pwa-install="1"
        className={variant === 'manual' ? 'topUpdateBtn isManual' : 'topUpdateBtn'}
        disabled={isUpdating}
        title="มีเวอร์ชั่นใหม่! แตะเพื่อบันทึกเซฟและอัปเดตเกม"
        aria-label="มีเวอร์ชั่นใหม่ แตะเพื่ออัปเดตเกม"
        onClick={handleClick}
      >
        <span aria-hidden="true">{isUpdating ? '⏳' : '🔄'}</span>
        <span>{isUpdating ? 'อัปเดต...' : 'อัปเดต'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      data-pwa-install="1"
      className={`btn sm ${updateAvailable ? 'isUpdateSettingsReady' : 'sec isUpdateSettingsCheck'}`}
      disabled={isChecking || isUpdating}
      onClick={handleClick}
    >
      {isUpdating
        ? '⏳ กำลังบันทึกและอัปเดตเกม...'
        : updateAvailable
          ? '🔄 มีเวอร์ชั่นใหม่! แตะเพื่ออัปเดต'
          : isChecking
            ? '🔍 กำลังตรวจหาเวอร์ชั่นใหม่...'
            : '🔍 ตรวจหาอัปเดต'}
    </button>
  );
}

interface PWAUpdateBannerProps {
  onBeforeUpdate?: () => void;
}

export function PWAUpdateBanner({ onBeforeUpdate }: PWAUpdateBannerProps) {
  const { updateAvailable, isUpdating, bannerDismissed, dismissBanner, applyUpdate } =
    usePWAUpdate();

  if (!updateAvailable || bannerDismissed) {
    return null;
  }

  return (
    <div
      className="pwaUpdateBanner"
      data-pwa-install="1"
      role="status"
      aria-live="polite"
    >
      <div className="pwaUpdateBannerText">
        <span className="pwaUpdateBannerIc" aria-hidden="true">
          🔄
        </span>
        <div className="pwaUpdateBannerCopy">
          <b>มีเวอร์ชั่นใหม่พร้อมใช้งาน</b>
          <span>กดอัปเดตเพื่อบันทึกเซฟและโหลดเกมล่าสุด</span>
        </div>
      </div>
      <div className="pwaUpdateBannerActions">
        <button
          type="button"
          className="pwaUpdateBannerBtn"
          disabled={isUpdating}
          onClick={() => applyUpdate(onBeforeUpdate)}
        >
          {isUpdating ? 'กำลังอัปเดต...' : 'อัปเดตเลย'}
        </button>
        <button
          type="button"
          className="pwaUpdateBannerClose"
          aria-label="ซ่อนแจ้งเตือนอัปเดตชั่วคราว"
          title="ซ่อนแจ้งเตือนชั่วคราว (ยังกดอัปเดตจากปุ่มด้านบนได้)"
          disabled={isUpdating}
          onClick={dismissBanner}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

let offlineNoticeDismissed = false;

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [visible, setVisible] = useState(() => !isOnline && !offlineNoticeDismissed);

  useEffect(() => {
    if (isOnline) {
      offlineNoticeDismissed = false;
      setVisible(false);
      return;
    }
    if (offlineNoticeDismissed) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => {
      offlineNoticeDismissed = true;
      setVisible(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [isOnline]);

  if (isOnline || !visible) return null;

  return (
    <button
      type="button"
      className="pwaOfflineBanner"
      role="status"
      aria-live="polite"
      aria-label="โหมดออฟไลน์ แตะเพื่อปิด"
      onClick={() => {
        offlineNoticeDismissed = true;
        setVisible(false);
      }}
    >
      <span aria-hidden="true">📡</span>
      <span>ออฟไลน์</span>
      <span className="pwaOfflineBannerClose" aria-hidden="true">
        ✕
      </span>
    </button>
  );
}
