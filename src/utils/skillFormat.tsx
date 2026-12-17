import type { ReactNode } from 'react';

export type SkillNumKind = 'isDmg' | 'isHeal' | 'isDef' | 'isBuff' | 'isTime' | 'isTarget';

const SKILL_NUM_RE = /(Lv\.\d+|[~×<>+-]?\d[\d,]*(?:\.\d+)?(?:[kKmM%])?)/g;

export function classifySkillNumber(
  text: string,
  start: number,
  token: string,
  end: number
): SkillNumKind {
  if (token.startsWith('Lv.')) return 'isTime';
  const beforeFull = text.slice(0, start);
  const lastSepIdx = Math.max(
    beforeFull.lastIndexOf('·'),
    beforeFull.lastIndexOf('|'),
    beforeFull.lastIndexOf('+')
  );
  const clauseBefore = beforeFull.slice(lastSepIdx + 1);
  const afterRaw = text.slice(end, end + 24);
  const sepAfter = afterRaw.search(/[·|+]/);
  const clauseAfter = sepAfter >= 0 ? afterRaw.slice(0, sepAfter) : afterRaw;

  if (
    /^\s*(?:วิ|วินาที|รอบ)/.test(clauseAfter) ||
    /(?:^|[^a-zA-Z])(?:CD|คูลดาวน์|ลด\s*CD)\s*$/i.test(clauseBefore) ||
    /มึนงง/.test(clauseBefore)
  ) {
    return 'isTime';
  }
  if (/^\s*(?:เป้า(?:หมาย)?|ตัว|ครั้ง|ฮิต|ขั้น)/.test(clauseAfter)) {
    return 'isTarget';
  }
  if (
    /(?:ฮีล|ฟื้น(?:ฟู)?|ดูดเลือด|ซ่อม\s*HP|ฟื้น\s*HP)/.test(clauseBefore) ||
    /^\s*(?:❤️|ชีวิต|ฮีล|ฟื้น)/.test(clauseAfter)
  ) {
    return 'isHeal';
  }
  if (
    /(?:ลดดาเมจ|กันดาเมจ|รับดาเมจเบาลง|รับเบา|เกราะ|ป้องกัน|หลบ|คุ้มกาย|สะท้อน|เร้นเงา|อมตะ|อ่อนแรง|ไม่ตาย)/.test(
      clauseBefore
    ) ||
    /^\s*(?:🛡️|ป้องกัน|เกราะ)/.test(clauseAfter)
  ) {
    return 'isDef';
  }
  if (
    /(?:คริ|โอกาสคริ|บัฟ|ปราณ|ว่องไว|SPD|เร็ว|ไว|โจมตีเร็ว|ตีไว|ตีเร็ว|ป้อม|ประทับตรา|สแต็ก|แปลงร่าง|ตัวโต|ขนาดตัว|โทสะ|ยักษ์มรกต)/.test(
      clauseBefore
    ) ||
    /^\s*(?:⚡|💫|ว่องไว|ปราณ)/.test(clauseAfter)
  ) {
    return 'isBuff';
  }
  if (
    token.startsWith('~') ||
    token.startsWith('×') ||
    token.endsWith('%') ||
    /^\s*(?:⚔️|โจมตี|ดาเมจ)/.test(clauseAfter) ||
    /(?:บอส|เอลีท|แรงขึ้น|ดาเมจ|ความเสียหาย|ตี|ยิง|ฟาด|แทง|ซัด|ทุบ|เหวี่ยง|ควง|ชก|เผา|ฟัน|ถล่ม|ปลิดชีพ|ทลาย|เจาะเกราะ|เกราะแตก|เปราะบาง|เลือดไหล|พิษ|ปิดฉาก|คลั่ง|ระเบิด)/.test(
      clauseBefore
    )
  ) {
    return 'isDmg';
  }
  return 'isTime';
}

export function renderSkillNumbers(text: string): ReactNode {
  if (!text) return text;
  const parts: ReactNode[] = [];
  let lastIdx = 0;
  SKILL_NUM_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = SKILL_NUM_RE.exec(text)) !== null) {
    const token = match[0];
    const start = match.index;
    const end = start + token.length;
    if (start > lastIdx) parts.push(text.slice(lastIdx, start));
    const kind = classifySkillNumber(text, start, token, end);
    parts.push(
      <span key={key++} className={`skNum ${kind}`}>
        {token}
      </span>
    );
    lastIdx = end;
  }
  if (lastIdx === 0) return text;
  if (lastIdx < text.length) parts.push(text.slice(lastIdx));
  return parts;
}
