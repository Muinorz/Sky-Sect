import { useState } from 'react';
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
            className="card cardCompact pwaGuideCard"
            data-pwa-install="1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cardHead">
              <h2>📲 ติดตั้งสำนักเซียนลงเครื่อง</h2>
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
  variant?: 'home' | 'hud' | 'settings';
  onBeforeUpdate?: () => void;
  onStatusMessage?: (msg: string) => void;
}

export function PWAUpdateButton({
  variant = 'settings',
  onBeforeUpdate,
  onStatusMessage,
}: PWAUpdateButtonProps) {
  const { updateAvailable, isChecking, isUpdating, checkForUpdate, applyUpdate } = usePWAUpdate();

  if ((variant === 'home' || variant === 'hud') && !updateAvailable) {
    return null;
  }

  const handleClick = async () => {
    if (updateAvailable) {
      await applyUpdate(onBeforeUpdate);
      return;
    }
    const res = await checkForUpdate();
    if (res === 'update') {
      onStatusMessage?.('🔄 พบเวอร์ชั่นใหม่แล้ว! กดปุ่มอัปเดตอีกครั้งเพื่อรีโหลดเกม');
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
        <span className="goIc" aria-hidden="true">🔄</span>
        <span>{isUpdating ? 'กำลังอัปเดตเวอร์ชั่นใหม่...' : 'มีเวอร์ชั่นใหม่! แตะเพื่ออัปเดต'}</span>
      </button>
    );
  }

  if (variant === 'hud') {
    return (
      <button
        type="button"
        data-pwa-install="1"
        className="pan topUpdateBtn"
        disabled={isUpdating}
        title="มีเวอร์ชั่นใหม่พร้อมใช้งาน · แตะเพื่อบันทึกและอัปเดตเกม"
        aria-label="อัปเดตเวอร์ชั่นใหม่"
        onClick={handleClick}
      >
        <span>{isUpdating ? '⏳' : '🔄'}</span>
        <span>{isUpdating ? 'กำลังอัปเดต' : 'อัปเดต'}</span>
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
          ? '🔄 มีเวอร์ชั่นใหม่! แตะเพื่ออัปเดตเลย'
          : isChecking
            ? '🔍 กำลังตรวจหาเวอร์ชั่นใหม่...'
            : '🔍 ตรวจหาเวอร์ชั่นใหม่'}
    </button>
  );
}

interface PWAUpdateBannerProps {
  topPx?: number;
  onBeforeUpdate?: () => void;
}

export function PWAUpdateBanner({ topPx = 56, onBeforeUpdate }: PWAUpdateBannerProps) {
  const { updateAvailable, isUpdating, applyUpdate } = usePWAUpdate();
  const [dismissed, setDismissed] = useState(false);

  if (!updateAvailable || dismissed) return null;

  return (
    <div
      className="pwaUpdateBanner"
      role="status"
      aria-live="polite"
      data-pwa-install="1"
      style={{ top: `${topPx}px` }}
    >
      <div className="pwaUpdateBannerText">
        <span className="pwaUpdateBannerIc" aria-hidden="true">🔄</span>
        <div className="pwaUpdateBannerCopy">
          <b>มีอัปเดตเวอร์ชั่นใหม่!</b>
          <span>บันทึกเซฟให้อัตโนมัติก่อนรีโหลด</span>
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
          aria-label="ซ่อนแจ้งเตือนอัปเดต"
          disabled={isUpdating}
          onClick={() => setDismissed(true)}
        >
          ✕
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pwaOfflineBanner" role="status" aria-live="polite">
      ออฟไลน์ · กำลังเล่นจากข้อมูลที่บันทึกไว้ในเครื่อง
    </div>
  );
}
