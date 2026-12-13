import { useState } from 'react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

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

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pwaOfflineBanner" role="status" aria-live="polite">
      ออฟไลน์ · กำลังเล่นจากข้อมูลที่บันทึกไว้ในเครื่อง
    </div>
  );
}
