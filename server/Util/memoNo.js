// utils/memoNo.js
const VALID_COMPANY = ['CHASE', 'CFAM', 'RWAY', 'COURT'];
const pad = (n, w = 3) => String(n).padStart(w, '0');

function normalizeCompany(input) {
  const v = String(input || '')
    .toUpperCase()
    .trim();
  if (!VALID_COMPANY.includes(v)) {
    throw new Error("Invalid companyCode. Use: 'CHASE' | 'CFAM' | 'RWAY' | 'COURT'");
  }
  return v;
}

// reset รายเดือน (YYYYMM) หรือรายปี (YYYY)
// ✅ หมายเหตุ: key ใน DB เก็บเป็น ค.ศ. (202601) เพื่อความเป็นสากลในการเรียงลำดับ
function counterKey(date, scope = 'month') {
  const y = date.getFullYear();
  if (scope === 'year') return `${y}`;
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}${m}`;
}

// ✅ แก้ไข: แปลงเป็น พ.ศ. (บวก 543)
// Output ตัวอย่าง: CHASE/2569/01/001
function formatMemoNo(company, seq, date = new Date()) {
  const y = date.getFullYear() + 543; // <--- บวก 543 ตรงนี้
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${company}/${y}/${m}/${pad(seq, 3)}`;
}

/**
 * รันเลขใหม่จาก "เวลาปัจจุบันของเซิร์ฟเวอร์" เสมอ (ไม่ใช้ memoDate)
 * @param {Prisma.TransactionClient} tx
 * @param {'CHASE'|'CFAM'|'RWAY'} companyText
 * @param {{ scope?: 'month'|'year' }} options
 * @returns {Promise<string>}
 */
async function generateMemoNoNow(tx, companyText, options = {}) {
  const company = normalizeCompany(companyText);
  const scope = options.scope === 'year' ? 'year' : 'month';
  const now = new Date(); // << ใช้ server now เสมอ
  const key = counterKey(now, scope);

  const row = await tx.memoSeq.upsert({
    where: { companyCode_yyyymm: { companyCode: company, yyyymm: key } },
    update: { seq: { increment: 1 } },
    create: { companyCode: company, yyyymm: key, seq: 1 },
    select: { seq: true },
  });

  return formatMemoNo(company, row.seq, now);
}

/**
 * ถ้ายังไม่มี memoNo → กำหนดเลขใหม่ (อิงเวลาปัจจุบันของเซิร์ฟเวอร์) พร้อมกันชน unique
 */
async function assignMemoNoNowIfNeeded(tx, memo, companyText, options = {}) {
  if (memo.memoNo) return memo.memoNo;
  const scope = options.scope === 'year' ? 'year' : 'month';
  const maxRetries = Number.isInteger(options.maxRetries)
    ? options.maxRetries
    : 2;

  for (let i = 0; i <= maxRetries; i++) {
    const newNo = await generateMemoNoNow(tx, companyText, { scope });
    try {
      const updated = await tx.memo.update({
        where: { id: memo.id },
        data: { memoNo: newNo },
        select: { memoNo: true },
      });
      return updated.memoNo;
    } catch (err) {
      if (err?.code === 'P2002') continue; // unique ชน — ลองใหม่
      throw err;
    }
  }
  throw new Error('Failed to assign unique memoNo after retries');
}

module.exports = {
  generateMemoNoNow,
  assignMemoNoNowIfNeeded,
  normalizeCompany,
  formatMemoNo,
  counterKey,
  pad,
};
