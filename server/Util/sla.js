// file: utils/slaUtils.js

// --- Config SLA ---
const SLA_CONFIG = {
  // ปรับตัวเลขตามที่ขอ (Total 3.0 และ 1.0)
  // หมายเหตุ: แม้จะมี key 'review' อยู่ แต่ใน Controller เราจะเปลี่ยนไปใช้ 'total' คำนวณแทน
  Normal: { total: 3.0, review: 3.0, approve: 3.0 },
  Urgent: { total: 1.0, review: 1.0, approve: 1.0 },
};

// --- Helper Function คำนวณวันทำการ (ข้ามเสาร์-อาทิตย์) ---
const addWorkingDays = (startDate, daysToAdd) => {
  // copy date เพื่อไม่ให้กระทบตัวแปรต้นทาง
  let currentDate = new Date(startDate);
  let fullDays = Math.floor(daysToAdd);
  let partialDay = daysToAdd - fullDays; // เช่น 0.5 วัน

  // 1. บวกวันเต็ม (ข้าม ส-อา)
  let addedDays = 0;
  while (addedDays < fullDays) {
    currentDate.setDate(currentDate.getDate() + 1);
    let dayOfWeek = currentDate.getDay(); // 0 = Sun, 6 = Sat
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }

  // 2. บวกเศษวัน (เช่น 0.5 วัน = 12 ชม.)
  if (partialDay > 0) {
    let hoursToAdd = partialDay * 24;
    currentDate.setHours(currentDate.getHours() + hoursToAdd);

    // เช็คอีกทีเผื่อข้ามไปชนเสาร์อาทิตย์ (แบบง่าย: ถ้าชนเสาร์อาทิตย์ให้ปัดไปจันทร์)
    let dayOfWeek = currentDate.getDay();
    if (dayOfWeek === 6) {
      currentDate.setDate(currentDate.getDate() + 2); // เสาร์ -> จันทร์
    } else if (dayOfWeek === 0) {
      currentDate.setDate(currentDate.getDate() + 1); // อาทิตย์ -> จันทร์
    }
  }

  return currentDate;
};

module.exports = {
  SLA_CONFIG,
  addWorkingDays,
};
