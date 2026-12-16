interface SimpleModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: SimpleModalProps) {
  return (
    <div className="ov" onClick={onClose}>
      <div className="card cardSteady cardHowTo" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead hasCloseBtn">
          <div className="cardHeadMain">
            <h2>คู่มือเล่นด่วน</h2>
            <div className="cardSubMeta">เข้าใจระบบหลักของสำนักเซียนภายใน 1 นาที</div>
          </div>
          <button type="button" className="modalCloseX" aria-label="ปิด" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="cardBody">
          <div className="howToGrid">
            <div className="howToItem">
              <div className="howToTitle">1. กล้อง &amp; สลับ 3 เกาะ</div>
              <p className="howToText">
                ลากนิ้วเพื่อย้าย/หมุนกล้อง แตะตัวละครเพื่อติดตาม และใช้ปุ่ม ⛩️ สำนัก | 🐉 อสูร | 🏟️ ลานสู้ ด้านล่างเพื่อสลับมุมมองทันที
              </p>
            </div>
            <div className="howToItem">
              <div className="howToTitle">2. ศิษย์ · สายอาชีพ · สกิน · ตีบวก</div>
              <p className="howToText">
                เปิด 👥 ศิษย์ เพื่อดู 📚 สายอาชีพ และทักษะทั้ง 12 สาย เลือก/เปลี่ยนสายใช้งานได้ทันทีที่ Lv.5 สวมใส่อุปกรณ์แกร่งสุดอัตโนมัติ สุ่มสกิน และ 🔨 ตีบวกทั้งสำนัก
              </p>
            </div>
            <div className="howToItem">
              <div className="howToTitle">3. ตึก &amp; หมู่เกาะอสูร</div>
              <p className="howToText">
                เปิด 🏗 ตึก เพื่อสร้าง/ต่อคิว/ขยายเกาะ และเปิด 🐉 อสูร เพื่อล่าบอสประจำเกาะและจุติโลกอสูรระดับสูงขึ้น
              </p>
            </div>
            <div className="howToItem">
              <div className="howToTitle">4. ศูนย์รวมสำนัก</div>
              <p className="howToText">
                เปิด 🏯 สำนัก เพื่อรับภารกิจรายวัน/สัปดาห์/เดือน ปลดล็อคเลเวลสำนัก จัดการนโยบาย คลังทรัพยากร และอ่านเรื่องราว
              </p>
            </div>
          </div>
        </div>
        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onClose}>
            เข้าใจแล้ว
          </button>
        </div>
      </div>
    </div>
  );
}

export function VictoryModal({ onClose }: SimpleModalProps) {
  return (
    <div className="ov">
      <div className="card cardSteady cardVictory" onClick={(e) => e.stopPropagation()}>
        <div className="cardHead hasCloseBtn">
          <div className="cardHeadMain">
            <h1>นครลอยฟ้าเกรียงไกร</h1>
          </div>
          <button type="button" className="modalCloseX" aria-label="ปิด" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="cardBody">
          <div className="storyScrollPanel">
            <div className="storyProse">
              <p>
                ท่านและศิษย์เอกได้พิชิตภารกิจหลักทั้งหมด และสร้างสำนักเซียนลอยฟ้าให้รุ่งเรืองเหนือหมู่เมฆแล้ว
                สามารถเล่นต่อ จุติโลกอสูร และสะสมยุทธภัณฑ์ระดับเซียนต่อได้
              </p>
            </div>
          </div>
        </div>
        <div className="cardFoot">
          <button type="button" className="btn sm" onClick={onClose}>
            เล่นต่ออย่างอิสระ
          </button>
        </div>
      </div>
    </div>
  );
}
