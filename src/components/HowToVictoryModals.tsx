interface SimpleModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: SimpleModalProps) {
  return (
    <div className="ov" onClick={onClose}>
      <div className="smCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <h2 className="smTitle">วิธีเล่น</h2>
            <button type="button" className="smClose" aria-label="ปิด" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>
        <div className="smBody">
          <div className="smList">
            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTitle">1. กล้องและเกาะ</div>
                <div className="smListWrap">
                  ลากเพื่อเลื่อนหรือหมุนกล้อง แตะตัวละครเพื่อติดตาม และกดปุ่มด้านล่างสลับดู สำนัก / อสูร / ลานสู้
                </div>
              </div>
            </div>
            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTitle">2. ศิษย์และสายอาชีพ</div>
                <div className="smListWrap">
                  กด “ศิษย์” เพื่อดูรายชื่อ เลือกสายอาชีพเมื่อถึง Lv.5 เปลี่ยนสกิน สุ่มอาวุธ และตีบวกทั้งสำนัก
                </div>
              </div>
            </div>
            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTitle">3. ตึกและหมู่เกาะอสูร</div>
                <div className="smListWrap">
                  กด “ตึก” เพื่อสร้าง อัปเกรด และขยายเกาะ กด “อสูร” เพื่อดูสถานะบอสและจุติโลกอสูรเมื่อปราบครบ
                </div>
              </div>
            </div>
            <div className="smListItem">
              <div className="smListMain">
                <div className="smListTitle">4. สำนัก</div>
                <div className="smListWrap">
                  กด “สำนัก” เพื่อรับภารกิจ รับรางวัลเลเวล จัดการคลังแปรรูป ตั้งนโยบาย และอ่านตำนาน
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="smFoot">
          <button type="button" className="smBtn isPri" onClick={onClose}>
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
      <div className="smCard" onClick={(e) => e.stopPropagation()}>
        <div className="smHead">
          <div className="smHeadRow">
            <h2 className="smTitle">นครลอยฟ้าเกรียงไกร</h2>
            <button type="button" className="smClose" aria-label="ปิด" onClick={onClose}>
              ✕
            </button>
          </div>
        </div>
        <div className="smBody">
          <p className="smListWrap" style={{ margin: 0, fontSize: '12.5px', lineHeight: 1.55 }}>
            ท่านและศิษย์เอกได้พิชิตภารกิจหลักทั้งหมด และสร้างสำนักเซียนลอยฟ้าให้รุ่งเรืองเหนือหมู่เมฆแล้ว
            สามารถเล่นต่อ จุติโลกอสูร และสะสมสกินอาวุธระดับเซียนต่อได้ตามต้องการ
          </p>
        </div>
        <div className="smFoot">
          <button type="button" className="smBtn isPri" onClick={onClose}>
            เล่นต่อ
          </button>
        </div>
      </div>
    </div>
  );
}
