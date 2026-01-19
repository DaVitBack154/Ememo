// file: utils/notificationUtils.js

// 1. นำเข้า Mailer
const { sendMemoUpdateEmail } = require('./Mailer');

// 2. Helper ดึงอีเมล (ใช้ของเดิมได้)
const getEmailFromToText = (str) => {
  if (!str) return null;
  const parts = str.split(',').map((s) => s.trim());
  const potentialEmail = parts[2]; // สมมติว่าเมลอยู่ช่องที่ 3
  return potentialEmail && potentialEmail.includes('@') ? potentialEmail : null;
};

const getEmailsFromJson = (jsonStr) => {
  try {
    const arr = JSON.parse(jsonStr || '[]');
    if (Array.isArray(arr)) {
      return arr
        .map((item) => (item.email ? String(item.email).trim() : null))
        .filter((email) => email && email.includes('@'));
    }
    return [];
  } catch (e) {
    return [];
  }
};

// ==========================================
// 🔴 จุดที่แก้ไขหลักอยู่ตรงนี้ (Logic ใหม่)
// ==========================================
const notifyMemoParticipants = async (memo, actionData) => {
  try {
    const {
      status_review,
      remark_review,
      status_cc,
      remark_cc,
      status_approve,
      remark_approve,
      status_Ememo,
      remark_user,
    } = actionData;

    // เตรียมรายชื่อกลุ่มต่างๆ ไว้รอ (แต่ยังไม่ส่ง)
    // ✅ creatorEmail = คนสร้าง memo (fromText)
    const creatorEmail = getEmailFromToText(memo.fromText);
    // ✅ approverToEmail = ผู้อนุมัติ (toText)
    const approverToEmail = getEmailFromToText(memo.toText);

    // ✅ ดึง email จาก participants table (ระบบใหม่)
    const getEmailsFromParticipants = (participants, role) => {
      if (!Array.isArray(participants)) return [];
      return participants
        .filter((p) => p.role === role)
        .map((p) => p.email)
        .filter((email) => email && email.includes('@'));
    };

    // รองรับทั้งระบบใหม่ (participants) และระบบเก่า (reviewText/ccText)
    const allReviewers = memo.participants
      ? getEmailsFromParticipants(memo.participants, 'Reviewer')
      : getEmailsFromJson(memo.reviewText);
    const allCCs = memo.participants
      ? getEmailsFromParticipants(memo.participants, 'CC')
      : getEmailsFromJson(memo.ccText);

    // ดึง Approver email ด้วย (ถ้ามี)
    // ✅ แก้ไข: Approver อาจอยู่ใน participants (role='Approver') หรือ toText
    const approverFromParticipants = memo.participants
      ? getEmailsFromParticipants(memo.participants, 'Approver')
      : [];
    const approverFromToText = getEmailFromToText(memo.toText);
    
    // รวม Approver จากทั้งสองแหล่ง
    const approverEmail = [
      ...approverFromParticipants,
      approverFromToText,
    ].filter(Boolean);

    // ✅ สร้างตัวแปรว่างๆ ไว้รอใส่ชื่อคนที่จะส่งหาจริงๆ
    let targetRecipients = [];
    let subject = '';
    let content = '';

    // เช็คว่ามี Action อะไรเกิดขึ้นไหม
    const isReviewAction = !!status_review;
    const isCCAction = !!status_cc;
    const isApproveAction = !!status_approve;
    const isUserResubmit =
      status_Ememo &&
      ['Pending_review', 'Pending_cc', 'Pending_approve'].includes(
        status_Ememo
      );

    if (!isReviewAction && !isCCAction && !isApproveAction && !isUserResubmit)
      return;

    // --- กรณี 1: Reviewer กด ---
    if (isReviewAction) {
      if (status_review === 'Revert' || status_review === 'Reject') {
        // ❌ ถ้าตีกลับ -> ส่งให้ทุกคนที่เกี่ยวข้อง (รวม Approver)
        targetRecipients = [creatorEmail, ...allReviewers, ...allCCs, ...approverEmail];
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
        content = `เหตุผล: ${remark_review || '-'}`;
      } else if (status_review === 'Accept') {
        // ✅ ถ้าผ่าน -> ส่งให้ทุกคนที่เกี่ยวข้อง (รวม Approver)
        targetRecipients = [creatorEmail, ...allReviewers, ...allCCs, ...approverEmail];
        if (memo.status_Ememo === 'Pending_cc') {
          subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
          content = `กรุณาเข้าระบบเพื่อรับทราบเอกสาร`;
        } else if (memo.status_Ememo === 'Pending_approve') {
          subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
          content = `เอกสารของท่านอยู่ระหว่างรอการอนุมัติ`;
        } else {
          subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
          content = `เอกสารผ่านการตรวจสอบเรียบร้อย`;
        }
      }
    }

    // --- กรณี 2: CC กด ---
    else if (isCCAction) {
      if (status_cc === 'Revert' || status_cc === 'Reject') {
        // ❌ ตีกลับ -> ส่งให้ทุกคน (รวม Approver)
        targetRecipients = [creatorEmail, ...allReviewers, ...allCCs, ...approverEmail];
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
        content = `เหตุผล: ${remark_cc || '-'}`;
      } else if (status_cc === 'Accept') {
        // ✅ รับทราบแล้ว -> ส่งให้ทุกคน (รวม Approver)
        targetRecipients = [creatorEmail, ...allReviewers, ...allCCs, ...approverEmail];
        if (memo.status_Ememo === 'Pending_approve') {
          subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
          content = `เอกสารกำลังรอการอนุมัติ`;
        } else {
          subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
          content = `CC ได้รับทราบเอกสารเรียบร้อยแล้ว`;
        }
      }
    }

    // --- กรณี 3: ผู้อนุมัติ (Approver) กด ---
    else if (isApproveAction) {
      // ส่งให้ทุกคนที่เกี่ยวข้อง (รวม Approver ด้วยในกรณีมีหลายคน)
      targetRecipients = [creatorEmail, ...allReviewers, ...allCCs, ...approverEmail];

      if (status_approve === 'Approve' || status_approve === 'Approved') {
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
        content = `E-Memo เรื่อง "${memo.title}" ได้รับการอนุมัติแล้ว`;
      } else if (status_approve === 'Revert') {
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
        content = `เหตุผล: ${remark_approve || '-'}`;
      } else if (status_approve === 'Reject') {
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
        content = `เหตุผล: ${remark_approve || '-'}`;
      }
    }

    // --- กรณี 4: คนขอ (User) แก้งานส่งมาใหม่ ---
    else if (isUserResubmit) {
      // ✅ แก้ไข: ส่งหาทุกคนที่เกี่ยวข้อง (Creator + Reviewer + CC + Approver)
      targetRecipients = [
        creatorEmail,
        ...allReviewers,
        ...allCCs,
        ...approverEmail,
      ];

      // Subject จะบอกว่าตอนนี้สถานะไปตกที่ใคร
      if (status_Ememo === 'Pending_review') {
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
      } else if (status_Ememo === 'Pending_cc') {
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
      } else if (status_Ememo === 'Pending_approve') {
        subject = `E-Memo : ${memo.memoNo} - Status ${memo.status_Ememo} - subject ${memo.reText}`;
      }
      content = `ผู้จัดทำได้แก้ไขเอกสารและส่งกลับมาใหม่ <br/>หมายเหตุ: ${
        remark_user || '-'
      }`;
    }

    // 5. กรองรายชื่อซ้ำ และส่งเมล
    const uniqueRecipients = [...new Set(targetRecipients)].filter(
      (email) => email && email.includes('@')
    );

    if (uniqueRecipients.length > 0 && subject) {
      console.log(`📧 กำลังส่งเมลหา: ${uniqueRecipients.join(', ')}`);
      await sendMemoUpdateEmail(uniqueRecipients, memo, subject, content);
    } else {
      console.log('⚠️ ไม่มีการส่งเมล (ไม่มีผู้รับเป้าหมายในเคสนี้)');
    }
  } catch (err) {
    console.error('❌ Notification Error:', err.message);
  }
};

module.exports = { notifyMemoParticipants };
