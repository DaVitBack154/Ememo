const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getUserFromToken } = require('../Util/tokenRead');
const { assignMemoNoNowIfNeeded } = require('../Util/memoNo');
const path = require('path');
const fs = require('fs/promises');
const { sendMemoUpdateEmail } = require('../Util/Mailer');
const { SLA_CONFIG, addWorkingDays } = require('../Util/sla');
const { notifyMemoParticipants } = require('../Util/notificationUtils');

async function safeUnlink(absPath) {
  try {
    await fs.unlink(absPath);
  } catch (e) {
    /* log แล้วปล่อยผ่าน */
  }
}

const genShortId = (len = 8) =>
  Array.from({ length: len }, () =>
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.charAt(
      Math.floor(Math.random() * 36)
    )
  ).join('');

// ✅ ฟังก์ชันแปลงชื่อไฟล์ให้เป็น UTF8 (กันภาษาไทยเพี้ยน)
const toUTF8 = (s) => {
  try {
    return Buffer.from(s || '', 'latin1').toString('utf8');
  } catch {
    return s || '';
  }
};

const normCsv = (v = '') =>
  (Array.isArray(v) ? v : String(v || ''))
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .join(',');

const safeDate = (v, fallbackNow = true) => {
  if (!v) return fallbackNow ? new Date() : null;
  const d = new Date(v);
  return isNaN(d) ? (fallbackNow ? new Date() : null) : d;
};

// =========================================================
// Helper Functions: สำหรับดึงอีเมลจาก String/JSON ของ Memo
// =========================================================

// 1. ดึงอีเมลจากช่อง To (Format: "Name,Position,Email,ID")
const getEmailFromToText = (str) => {
  if (!str) return null;
  const parts = str.split(',').map((s) => s.trim());
  // Email มักจะอยู่ลำดับที่ 3 (Index 2)
  // เช็คว่ามีเครื่องหมาย @ เพื่อความชัวร์
  const potentialEmail = parts[2];
  return potentialEmail && potentialEmail.includes('@') ? potentialEmail : null;
};

// 2. ดึงอีเมลจาก JSON String (สำหรับ CC และ Review)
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

// module.exports.CreateEmemo = async (req, res) => {
//   try {
//     const decoded = getUserFromToken(req);
//     const userID = decoded?.userID;
//     if (!userID) {
//       return res.status(400).json({ status: false, msg: 'Missing userID' });
//     }

//     const {
//       typeId,
//       memoDate,
//       title,
//       sla, // รับค่า sla มา เช่น "Normal"
//       companyName,
//       toText,
//       fromText,
//       reviewText, // ข้อมูลนี้จะถูกเปลี่ยนวิธีเก็บ
//       ccText, // ข้อมูลนี้จะถูกเปลี่ยนวิธีเก็บ
//       relation_userID,
//       reText,
//       id_card,
//       refDocument,
//       extraData,
//       flash_type,
//     } = req.body;

//     if (!typeId) {
//       return res.status(400).json({ status: false, msg: 'typeId is required' });
//     }

//     // --- 🚀 เริ่ม Logic คำนวณ SLA (เรียกใช้จาก Util ได้เลย) ---
//     const startDate = new Date();
//     // ดึง Config จากไฟล์ Util
//     const selectedSLA = SLA_CONFIG[sla] || SLA_CONFIG['Normal'];
//     // เรียกฟังก์ชันคำนวณจากไฟล์ Util
//     const finalDueDate = addWorkingDays(startDate, selectedSLA.total);
//     let currentStepDueDate;
//     let initialStatus = 'Pending_Approve';
//     // ... Logic เดิม ...
//     if (reviewJson && reviewJson.length > 0) {
//       initialStatus = 'Pending_Review';
//       // เรียกฟังก์ชันคำนวณ
//       currentStepDueDate = addWorkingDays(startDate, selectedSLA.review);
//     } else {
//       initialStatus = 'Pending_Approve';
//       currentStepDueDate = finalDueDate;
//     }
//     // --- จบ Logic คำนวณ SLA ---

//     // ⭐ รับ fileTypes จาก frontend
//     let fileTypes = req.body.fileTypes || [];
//     if (!Array.isArray(fileTypes)) {
//       fileTypes = [fileTypes];
//     }

//     // --- ⭐ 1. สร้าง Helper function เล็กๆ เพื่อแปลง String เป็น JSON (จะได้ไม่ต้องเขียน try-catch ซ้ำๆ) ---
//     const safeJsonParse = (data, defaultValue) => {
//       try {
//         // ถ้าเป็น string ให้ parse, ถ้าเป็น object อยู่แล้วก็ใช้เลย
//         return typeof data === 'string' ? JSON.parse(data) : data;
//       } catch (e) {
//         return defaultValue;
//       }
//     };

//     // --- ⭐ 2. แปลงข้อมูล JSON เตรียมไว้ ---
//     // extraData เป็น Object {}
//     const extraJson = safeJsonParse(extraData, {});
//     // ccText และ reviewText เป็น Array [] (ตามที่เราคุยกัน)
//     const reviewJson = safeJsonParse(reviewText, []);
//     const ccJson = safeJsonParse(ccText, []);

//     const memoId = genShortId(8);
//     const reffileId = genShortId(8);
//     const logId = genShortId(8);

//     const result = await prisma.$transaction(async (tx) => {
//       // 3) สร้าง Memo จริง
//       const memo = await tx.memo.create({
//         data: {
//           id: memoId,
//           typeId: Number(typeId),
//           memoDate: safeDate(memoDate),
//           reffileId,
//           title,
//           sla,
//           companyName: companyName || null,
//           toText: normCsv(toText), // toText ถ้ายังใช้แบบเดิม ก็คง normCsv ไว้
//           fromText: fromText || null,

//           // ⭐ แก้ไข: เปลี่ยนจาก normCsv เป็น JSON.stringify
//           reviewText: JSON.stringify(reviewJson),
//           ccText: JSON.stringify(ccJson),

//           relation_userID: normCsv(relation_userID),
//           reText: reText || null,
//           id_card: id_card || null,
//           refDocument: refDocument || null,

//           // extraData เดิม
//           extraData: JSON.stringify(extraJson),

//           flash_type: flash_type || null,
//           createdBy: userID,
//         },
//       });

//       // 4) Log snapshot แรก
//       const memoLog = await tx.memoLog.create({
//         data: {
//           id: logId,
//           memoId: memo.id,
//           reffileId,
//           typeId: Number(typeId),
//           memoNo: memo.memoNo || null,
//           memoDate: memo.memoDate,
//           title,
//           sla,
//           companyName: companyName || null,
//           toText: normCsv(toText),
//           fromText: fromText || null,

//           // ⭐ แก้ไขใน Log ด้วย: เปลี่ยนเป็น JSON.stringify
//           reviewText: JSON.stringify(reviewJson),
//           ccText: JSON.stringify(ccJson),

//           relation_userID: normCsv(relation_userID),
//           reText: reText || null,
//           id_card: id_card || null,
//           refDocument: refDocument || null,
//           extraData: JSON.stringify(extraJson),
//           flash_type: flash_type || null,
//           createdBy: userID,
//         },
//       });

//       // 5) แนบไฟล์ฝั่ง Memo (เหมือนเดิม)
//       let memoFiles = [];
//       if (Array.isArray(req.files) && req.files.length > 0) {
//         memoFiles = await Promise.all(
//           req.files.map((file, idx) =>
//             tx.memoAttachment.create({
//               data: {
//                 reffileId,
//                 isLog: false,
//                 type: fileTypes[idx] || null,
//                 filename: toUTF8(file.originalname),
//                 path: `/files/${file.filename}`,
//                 sizeBytes: file.size,
//                 uploadedBy: userID,
//               },
//             })
//           )
//         );
//       }

//       // 6) แนบไฟล์ snapshot ฝั่ง Log (เหมือนเดิม)
//       let logFiles = [];
//       if (Array.isArray(req.files) && req.files.length > 0) {
//         logFiles = await Promise.all(
//           req.files.map((file, idx) =>
//             tx.memoAttachment.create({
//               data: {
//                 reffileId,
//                 isLog: true,
//                 memoLogId: memoLog.id,
//                 type: fileTypes[idx] || null,
//                 filename: toUTF8(file.originalname),
//                 path: `/files/${file.filename}`,
//                 sizeBytes: file.size,
//                 uploadedBy: userID,
//               },
//             })
//           )
//         );
//       }

//       return { memo, memoLog, memoFiles, logFiles };
//     });

//     return res.json({
//       status: true,
//       msg: 'Create Memo success',
//       data: result,
//     });
//   } catch (err) {
//     const isAuthErr = /token|jwt|signature|expired/i.test(
//       String(err?.message || '')
//     );
//     return res
//       .status(isAuthErr ? 401 : 500)
//       .json({ status: false, msg: err.message });
//   }
// };
module.exports.CreateEmemo = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID) {
      return res.status(400).json({ status: false, msg: 'Missing userID' });
    }

    const {
      typeId,
      memoDate,
      title,
      sla, // รับค่า Text มาเฉยๆ (เช่น "Normal") แต่ไม่เอาไปคำนวณ
      companyName,
      toText,
      fromText,
      reviewText,
      ccText,
      relation_userID,
      reText,
      id_card,
      refDocument,
      extraData,
      flash_type,
    } = req.body;

    if (!typeId) {
      return res.status(400).json({ status: false, msg: 'typeId is required' });
    }

    // ⭐ รับ fileTypes จาก frontend
    let fileTypes = req.body.fileTypes || [];
    if (!Array.isArray(fileTypes)) {
      fileTypes = [fileTypes];
    }

    // --- ⭐ 1. สร้าง Helper function แปลง JSON ---
    const safeJsonParse = (data, defaultValue) => {
      try {
        return typeof data === 'string' ? JSON.parse(data) : data;
      } catch (e) {
        return defaultValue;
      }
    };

    // --- ⭐ 2. แปลงข้อมูล JSON เตรียมไว้ ---
    const extraJson = safeJsonParse(extraData, {});
    const reviewJson = safeJsonParse(reviewText, []);
    const ccJson = safeJsonParse(ccText, []);

    const memoId = genShortId(8);
    const reffileId = genShortId(8);
    const logId = genShortId(8);

    const result = await prisma.$transaction(async (tx) => {
      // 3) สร้าง Memo จริง
      const memo = await tx.memo.create({
        data: {
          id: memoId,
          typeId: Number(typeId),
          memoDate: safeDate(memoDate),
          reffileId,
          title,
          sla: sla || 'Normal',
          // status_Ememo: status_Ememo,
          companyName: companyName || null,
          toText: normCsv(toText),
          fromText: fromText || null,
          reviewText: JSON.stringify(reviewJson),
          ccText: JSON.stringify(ccJson),
          relation_userID: normCsv(relation_userID),
          reText: reText || null,
          id_card: id_card || null,
          refDocument: refDocument || null,
          extraData: JSON.stringify(extraJson),
          flash_type: flash_type || null,
          createdBy: userID,
        },
      });

      // 4) Log snapshot แรก
      const memoLog = await tx.memoLog.create({
        data: {
          id: logId,
          memoId: memo.id,
          reffileId,
          typeId: Number(typeId),
          memoNo: memo.memoNo || null,
          memoDate: memo.memoDate,
          title,
          sla: sla || 'Normal',
          // status_Ememo: status_Ememo,
          companyName: companyName || null,
          toText: normCsv(toText),
          fromText: fromText || null,
          reviewText: JSON.stringify(reviewJson),
          ccText: JSON.stringify(ccJson),
          relation_userID: normCsv(relation_userID),
          reText: reText || null,
          id_card: id_card || null,
          refDocument: refDocument || null,
          extraData: JSON.stringify(extraJson),
          flash_type: flash_type || null,
          createdBy: userID,
        },
      });

      // 5) แนบไฟล์ฝั่ง Memo
      let memoFiles = [];
      if (Array.isArray(req.files) && req.files.length > 0) {
        memoFiles = await Promise.all(
          req.files.map((file, idx) =>
            tx.memoAttachment.create({
              data: {
                reffileId,
                isLog: false,
                type: fileTypes[idx] || null,
                filename: toUTF8(file.originalname),
                path: `/files/${file.filename}`,
                sizeBytes: file.size,
                uploadedBy: userID,
              },
            })
          )
        );
      }

      // 6) แนบไฟล์ snapshot ฝั่ง Log
      let logFiles = [];
      if (Array.isArray(req.files) && req.files.length > 0) {
        logFiles = await Promise.all(
          req.files.map((file, idx) =>
            tx.memoAttachment.create({
              data: {
                reffileId,
                isLog: true,
                memoLogId: memoLog.id,
                type: fileTypes[idx] || null,
                filename: toUTF8(file.originalname),
                path: `/files/${file.filename}`,
                sizeBytes: file.size,
                uploadedBy: userID,
              },
            })
          )
        );
      }

      return { memo, memoLog, memoFiles, logFiles };
    });

    if (global.io) {
      // 'server:new_memo' คือชื่อ Event ที่ตั้งเอง (ฝั่ง Frontend ต้องใช้ชื่อนี้รับ)
      // result คือข้อมูล Memo ใหม่ที่เราเพิ่งสร้างเสร็จ
      global.io.emit('server:new_memo', result);

      console.log('📢 Socket Emitted: server:new_memo', result.memo.id);
    }

    return res.json({
      status: true,
      msg: 'Create Memo success',
      data: result,
    });
  } catch (err) {
    const isAuthErr = /token|jwt|signature|expired/i.test(
      String(err?.message || '')
    );
    return res
      .status(isAuthErr ? 401 : 500)
      .json({ status: false, msg: err.message });
  }
};

module.exports.GetIDEmemo = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    if (!decoded?.userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const key = String(req.params.id || '').trim();
    if (!key)
      return res.status(400).json({ status: false, msg: 'id is required' });

    // หาได้ทั้ง id และ reffileId
    const memo = await prisma.memo.findFirst({
      where: { OR: [{ id: key }, { reffileId: key }] },
      include: {
        type: { select: { id: true, code: true, name: true } },
      },
    });

    if (!memo)
      return res.status(404).json({ status: false, msg: 'Memo not found' });

    // ดึงไฟล์ปัจจุบันเท่านั้น (ไม่รวม log)
    const currentFiles = await prisma.memoAttachment.findMany({
      where: { reffileId: memo.reffileId, isLog: false },
      orderBy: { uploadedAt: 'asc' },
      // ⭐ ไม่มี select เพื่อให้ดึง type มาด้วยตาม schema เดิม
    });

    return res.json({
      status: true,
      data: {
        ...memo,
        attachments: currentFiles, // ⭐ หน้า update ใช้อันนี้
        currentFiles,
      },
    });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

module.exports.GetAllEmemo = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = String(decoded?.userID || '').trim();

    if (!userID) {
      return res.status(400).json({ status: false, msg: 'Missing userID' });
    }

    // 1) ดึง memo ที่ผู้ใช้เห็นได้: owner หรืออยู่ใน relation_userID (CSV)
    const memos = await prisma.memo.findMany({
      where: {
        OR: [
          { createdBy: userID },

          // ===== แมตช์แบบ CSV คั่นด้วย "," อย่างปลอดภัย =====
          // ช่องเดียวตรง ๆ
          { relation_userID: userID },
          // อยู่ต้นสตริง: "0007,0006,0009"
          { relation_userID: { startsWith: userID + ',' } },
          // อยู่ท้ายสตริง: "0006,0009,0007"
          { relation_userID: { endsWith: ',' + userID } },
          // อยู่กลางสตริง: "... ,0007, ..."
          { relation_userID: { contains: ',' + userID + ',' } },
        ],
      },
      include: {
        type: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (memos.length === 0) {
      return res.json({ status: true, total: 0, data: [] });
    }

    // 2) ดึงไฟล์ของ memo ปัจจุบันทั้งหมด (เฉพาะ isLog=false)
    const reffileIds = memos.map((m) => m.reffileId).filter(Boolean);

    const files = await prisma.memoAttachment.findMany({
      where: {
        reffileId: { in: reffileIds },
        isLog: false, // ✅ ไม่เอาไฟล์ของ Log
      },
      orderBy: { uploadedAt: 'asc' },
    });

    // 3) จัดไฟล์ตาม reffileId
    const filesByRef = files.reduce((acc, f) => {
      (acc[f.reffileId] ||= []).push(f);
      return acc;
    }, {});

    // 4) แม็พไฟล์ปัจจุบันเข้าแต่ละ memo
    const data = memos.map((m) => ({
      ...m,
      currentFiles: filesByRef[m.reffileId] || [],
      // attachments: filesByRef[m.reffileId] || [], // ถ้า FE ใช้ชื่อนี้
    }));

    return res.json({
      status: true,
      total: data.length,
      data,
    });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// module.exports.UpdateEmemoID = async (req, res) => {
//   try {
//     // ---------------------------------------------------------
//     // 1. ตรวจสอบสิทธิ์และรับค่า Input
//     // ---------------------------------------------------------
//     const decoded = getUserFromToken(req);
//     const userID = decoded?.userID;
//     if (!userID)
//       return res.status(400).json({ status: false, msg: 'Missing userID' });

//     const { id } = req.params;
//     if (!id)
//       return res.status(400).json({ status: false, msg: 'id is required' });

//     // ✅ ดึงค่า SLA เดิมมาด้วย
//     const existing = await prisma.memo.findUnique({
//       where: { id },
//       select: {
//         id: true,
//         reffileId: true,
//         sla: true, // <--- จำเป็นต้องใช้
//         ccText: true, // ✅ ดึง ccText เดิมมาด้วย เพื่อมาเช็คว่าใครกดแล้วบ้าง
//         reviewText: true,
//       },
//     });

//     if (!existing)
//       return res.status(404).json({ status: false, msg: 'Memo not found' });

//     // รับค่าจาก Body
//     const {
//       typeId,
//       memoDate,
//       title,
//       sla,
//       companyName,
//       toText,
//       fromText,
//       ccText,
//       reviewText,
//       reText,
//       id_card,
//       status_Ememo,
//       refDocument,
//       flash_type,
//       extraData,
//       removeAttachmentIds,
//       // Action Fields
//       status_approve,
//       name_approve,
//       remark_approve,
//       status_cc,
//       name_cc,
//       remark_cc,
//       status_review,
//       name_review,
//       remark_review,
//       remark_user,
//       relation_userID,
//     } = req.body;

//     // Helper: Parse JSON
//     const safeJsonParse = (data, defaultValue) => {
//       try {
//         return typeof data === 'string' ? JSON.parse(data) : data;
//       } catch (e) {
//         return defaultValue;
//       }
//     };

//     // จัดการ fileTypes และ extraData
//     let fileTypes = req.body.fileTypes || [];
//     if (!Array.isArray(fileTypes)) fileTypes = [fileTypes];

//     let extraJson = undefined;
//     // if (extraData !== undefined) {
//     //   try {
//     //     extraJson =
//     //       typeof extraData === 'string' ? JSON.parse(extraData) : extraData;
//     //   } catch (_) {
//     //     extraJson = {};
//     //   }
//     // }
//     if (extraData !== undefined) {
//       extraJson = safeJsonParse(extraData, {});
//     }

//     // ---------------------------------------------------------
//     // 2. เตรียมข้อมูลสำหรับ Update
//     // ---------------------------------------------------------
//     const dataToUpdate = {};
//     if (typeId !== undefined)
//       dataToUpdate.type = { connect: { id: Number(typeId) } };
//     if (memoDate !== undefined) dataToUpdate.memoDate = safeDate(memoDate);
//     if (title !== undefined) dataToUpdate.title = title;
//     if (sla !== undefined) dataToUpdate.sla = sla;
//     if (companyName !== undefined)
//       dataToUpdate.companyName = companyName || null;
//     if (toText !== undefined) dataToUpdate.toText = toText;
//     if (reviewText !== undefined) dataToUpdate.reviewText = reviewText;
//     if (ccText !== undefined) dataToUpdate.ccText = ccText;
//     if (relation_userID !== undefined)
//       dataToUpdate.relation_userID = relation_userID;
//     if (fromText !== undefined) dataToUpdate.fromText = fromText || null;
//     if (remark_user !== undefined) dataToUpdate.remark_user = remark_user;
//     if (reText !== undefined) dataToUpdate.reText = reText || null;
//     if (id_card !== undefined) dataToUpdate.id_card = id_card || null;
//     if (flash_type !== undefined) dataToUpdate.flash_type = flash_type || null;
//     if (status_Ememo !== undefined) dataToUpdate.status_Ememo = status_Ememo;
//     if (refDocument !== undefined)
//       dataToUpdate.refDocument = refDocument || null;
//     if (extraJson !== undefined)
//       dataToUpdate.extraData = JSON.stringify(extraJson);

//     // Update Action Fields
//     if (status_cc !== undefined) dataToUpdate.status_cc = status_cc;
//     if (name_cc !== undefined) dataToUpdate.name_cc = name_cc;
//     if (remark_cc !== undefined) dataToUpdate.remark_cc = remark_cc;
//     if (status_review !== undefined) dataToUpdate.status_review = status_review;
//     if (name_review !== undefined) dataToUpdate.name_review = name_review;
//     if (remark_review !== undefined) dataToUpdate.remark_review = remark_review;
//     if (status_approve !== undefined)
//       dataToUpdate.status_approve = status_approve;
//     if (name_approve !== undefined) dataToUpdate.name_approve = name_approve;
//     if (remark_approve !== undefined)
//       dataToUpdate.remark_approve = remark_approve;

//     // =====================================================================
//     // 🧠 FLOW LOGIC (State Transition) - ส่วนสำคัญที่เพิ่มเข้ามา
//     // =====================================================================
//     // 1️⃣ ตรวจสอบ REVIEWER ACTION
//     // ถ้า Reviewer กดอนุมัติ (สมมติส่ง status_review = 'Completed' หรือ 'Approved')
//     if (status_review === 'Accept') {
//       // เช็คว่ามี CC ต่อไหม
//       const ccList = safeJsonParse(existing.ccText, []);
//       if (Array.isArray(ccList) && ccList.length > 0) {
//         dataToUpdate.status_Ememo = 'Pending_cc'; // ไปหา CC
//       } else {
//         dataToUpdate.status_Ememo = 'Pending_approve'; // ข้ามไป Approve
//       }
//     }

//     // 2️⃣ ตรวจสอบ CC ACTION (Check All Accepted)
//     // ถ้า CC กดรับทราบ (status_cc = 'Completed')
//     if (status_cc === 'Accept') {
//       let currentCCList = safeJsonParse(existing.ccText, []);

//       if (Array.isArray(currentCCList) && currentCCList.length > 0) {
//         // A. อัปเดตสถานะของ "คนนี้" ใน JSON ให้เป็น Completed
//         // เราใช้ name_cc หรือ userID_Flow ในการระบุตัวตน (ต้องดูว่า Frontend ส่งอะไรมาคู่กับ status_cc)
//         // สมมติว่า Frontend ส่ง `name_cc` มาตรงกับชื่อใน JSON
//         let isUpdated = false;
//         currentCCList = currentCCList.map((person) => {
//           // เช็คจากชื่อ หรือ email หรือ userID_Flow
//           if (
//             person.name === name_cc ||
//             person.email === req.body.email ||
//             (person.userID_Flow && person.userID_Flow === req.body.userID_Flow)
//           ) {
//             isUpdated = true;
//             return { ...person, status: 'Accept', actionDate: new Date() };
//           }
//           return person;
//         });

//         // บันทึก JSON ที่อัปเดตแล้วกลับลง DB
//         dataToUpdate.ccText = JSON.stringify(currentCCList);

//         // B. เช็คว่า "ทุกคน" Completed หรือยัง?
//         // (คนไหนยังไม่มี field status หรือ status != Completed ถือว่ายังไม่เสร็จ)
//         const allDone = currentCCList.every((p) => p.status === 'Completed');

//         if (allDone) {
//           // ครบทุกคนแล้ว -> ไป Approve
//           console.log('✅ All CC accepted. Moving to Pending_approve');
//           dataToUpdate.status_Ememo = 'Pending_approve';
//         } else {
//           // ยังไม่ครบ -> สถานะเดิม
//           console.log('⏳ Some CC pending. Staying at Pending_cc');
//           dataToUpdate.status_Ememo = 'Pending_cc';
//         }
//       } else {
//         // ถ้าไม่มี list cc เลย (Error case) ให้ข้ามไป approve
//         dataToUpdate.status_Ememo = 'Pending_approve';
//       }
//     }

//     // 3️⃣ ตรวจสอบ APPROVER ACTION
//     if (status_approve === 'Approve') {
//       dataToUpdate.status_Ememo = 'Completed';
//     }

//     // =====================================================================
//     // ✅ SLA Reset Logic (Updated: Check ALL Revert conditions)
//     // =====================================================================
//     // เช็คว่ามีการส่งสถานะ Revert มาจากขั้นตอนใดขั้นตอนหนึ่งหรือไม่
//     const isAnyRevert =
//       status_review === 'Revert' ||
//       status_cc === 'Revert' ||
//       status_approve === 'Revert';

//     if (isAnyRevert) {
//       console.log('🔄 Revert Action Detected: Recalculating SLA...');

//       // 1. วันที่เริ่มนับใหม่ = วันนี้ (Now)
//       const startDate = new Date();

//       // 2. เช็คประเภท SLA (Normal/Urgent) โดยดูจาก req หรือ DB
//       const currentSlaType = sla || existing.sla || 'Normal';

//       // 3. ดึง Config
//       const selectedSLA = SLA_CONFIG[currentSlaType] || SLA_CONFIG['Normal'];

//       // 4. คำนวณวัน Deadline
//       const finalDueDate = addWorkingDays(startDate, selectedSLA.total);
//       // const currentStepDueDate = addWorkingDays(startDate, selectedSLA.review);
//       // ✅ Logic: Revert กลับมา ก็ให้เวลาเต็ม (Total) เหมือนกัน ไม่แบ่งครึ่ง
//       const currentStepDueDate = finalDueDate;

//       // 5. ยัดค่าลง dataToUpdate
//       dataToUpdate.due_date = finalDueDate;
//       dataToUpdate.current_step_due_date = currentStepDueDate;

//       // (Optional) บันทึก SLA ที่ใช้คำนวณล่าสุด
//       dataToUpdate.sla_days = selectedSLA.total;
//       if (!dataToUpdate.sla) {
//         dataToUpdate.sla = currentSlaType;
//       }

//       console.log(
//         `   -> New DueDate: ${finalDueDate} (Type: ${currentSlaType})`
//       );
//     }
//     // =====================================================================

//     // จัดการ removeAttachmentIds
//     let removeIds = [];
//     if (Array.isArray(removeAttachmentIds)) {
//       removeIds = removeAttachmentIds.filter(Boolean).map(String);
//     } else if (typeof removeAttachmentIds === 'string') {
//       removeIds = removeAttachmentIds.split(',').map((s) => s.trim());
//     }

//     // ---------------------------------------------------------
//     // 3. เริ่ม Transaction
//     // ---------------------------------------------------------
//     const result = await prisma.$transaction(async (tx) => {
//       // ✅ 3.1) Update Memo
//       const updatedMemo = await tx.memo.update({
//         where: { id },
//         data: dataToUpdate,
//       });

//       // ✅ 3.2) ลบไฟล์
//       let removed = { count: 0 };
//       if (removeIds.length) {
//         removed = await tx.memoAttachment.deleteMany({
//           where: {
//             id: { in: removeIds },
//             reffileId: existing.reffileId,
//             isLog: false,
//           },
//         });
//       }

//       // ✅ 3.3) เพิ่มไฟล์ใหม่
//       let addedAttachments = [];
//       if (Array.isArray(req.files) && req.files.length > 0) {
//         addedAttachments = await Promise.all(
//           req.files.map((file, idx) =>
//             tx.memoAttachment.create({
//               data: {
//                 reffileId: existing.reffileId,
//                 isLog: false,
//                 type: fileTypes[idx] || null,
//                 filename: toUTF8(file.originalname),
//                 path: `/files/${file.filename}`,
//                 sizeBytes: file.size,
//                 uploadedBy: userID,
//               },
//             })
//           )
//         );
//       }

//       // ✅ 3.4) Snapshot ไฟล์ปัจจุบัน
//       const currentMemoFiles = await tx.memoAttachment.findMany({
//         where: { reffileId: existing.reffileId, isLog: false },
//         orderBy: { uploadedAt: 'asc' },
//       });

//       // ✅ 3.5) เตรียม Log Data
//       const remarkLogData = {
//         ...(remark_user !== undefined ? { remark_user } : {}),
//         ...(remark_approve !== undefined ? { remark_approve } : {}),
//         ...(remark_cc !== undefined ? { remark_cc } : {}),
//         ...(remark_review !== undefined ? { remark_review } : {}),
//       };

//       // กำหนดค่า Status สำหรับ Log
//       let log_status_review =
//         status_review !== undefined ? status_review : null;
//       let log_name_review =
//         status_review !== undefined
//           ? name_review || updatedMemo.name_review
//           : null;

//       let log_status_cc = status_cc !== undefined ? status_cc : null;
//       let log_name_cc =
//         status_cc !== undefined ? name_cc || updatedMemo.name_cc : null;

//       let log_status_approve =
//         status_approve !== undefined ? status_approve : null;
//       let log_name_approve =
//         status_approve !== undefined
//           ? name_approve || updatedMemo.name_approve
//           : null;

//       // ✅ 3.6) Insert Log
//       const memoLog = await tx.memoLog.create({
//         data: {
//           memoId: updatedMemo.id,
//           reffileId: updatedMemo.reffileId,
//           typeId: updatedMemo.typeId,
//           memoNo: updatedMemo.memoNo,
//           memoDate: updatedMemo.memoDate,
//           title: updatedMemo.title,
//           sla: updatedMemo.sla,
//           companyName: updatedMemo.companyName,
//           toText: updatedMemo.toText,
//           fromText: updatedMemo.fromText,
//           reviewText: updatedMemo.reviewText,
//           ccText: updatedMemo.ccText,
//           reText: updatedMemo.reText,
//           id_card: updatedMemo.id_card,
//           flash_type: updatedMemo.flash_type,
//           refDocument: updatedMemo.refDocument,
//           extraData: updatedMemo.extraData,
//           status_Ememo: updatedMemo.status_Ememo,
//           relation_userID: updatedMemo.relation_userID,
//           // Action Log Fields
//           status_review: log_status_review,
//           name_review: log_name_review,
//           status_cc: log_status_cc,
//           name_cc: log_name_cc,
//           status_approve: log_status_approve,
//           name_approve: log_name_approve,
//           typesent: updatedMemo.typesent,
//           ...remarkLogData,
//           createdBy: userID,
//         },
//       });

//       // ✅ 3.7) Snapshot ไฟล์ลง Log
//       let logFiles = [];
//       if (currentMemoFiles.length > 0) {
//         logFiles = await Promise.all(
//           currentMemoFiles.map((file) =>
//             tx.memoAttachment.create({
//               data: {
//                 reffileId: file.reffileId,
//                 isLog: true,
//                 memoLogId: memoLog.id,
//                 type: file.type || null,
//                 filename: file.filename,
//                 path: file.path,
//                 sizeBytes: file.sizeBytes,
//                 uploadedBy: file.uploadedBy || userID,
//               },
//             })
//           )
//         );
//       }

//       return {
//         memo: updatedMemo,
//         removedAttachmentsCount: removed.count,
//         addedAttachmentsCount: addedAttachments.length,
//         log: memoLog,
//         logFilesCount: logFiles.length,
//       };
//     }); // --- End Transaction ---

//     // ---------------------------------------------------------
//     // 4. Email Logic
//     // ---------------------------------------------------------
//     notifyMemoParticipants(result.memo, req.body);

//     // ---------------------------------------------------------
//     // 5. Socket.IO
//     // ---------------------------------------------------------
//     if (global.io) {
//       global.io.emit('server-update-memo', {
//         action: 'update',
//         memoId: id,
//         msg: 'Data updated',
//       });
//     }

//     res.json({ status: true, msg: 'Update Memo success', data: result });
//   } catch (err) {
//     console.error('UpdateEmemoID Error:', err);
//     const isAuthErr = /token|jwt|signature|expired/i.test(err?.message || '');
//     res.status(isAuthErr ? 401 : 500).json({ status: false, msg: err.message });
//   }
// };

// module.exports.UpdateTypeMemoId = async (req, res) => {
//   try {
//     // 1. ตรวจสอบ User
//     const decoded = getUserFromToken(req);
//     const userID = decoded?.userID;
//     if (!userID)
//       return res.status(400).json({ status: false, msg: 'Missing userID' });

//     // 2. รับค่าจาก Request
//     const { id } = req.params;
//     const { typesent, companyCode } = req.body;

//     if (!id)
//       return res.status(400).json({ status: false, msg: 'id is required' });
//     if (!typesent)
//       return res
//         .status(400)
//         .json({ status: false, msg: 'typesent is required' });

//     // 3. เริ่ม Transaction (Database Operation)
//     const resultData = await prisma.$transaction(async (tx) => {
//       // 3.1) ดึง Memo ปัจจุบัน
//       const memo0 = await tx.memo.findUnique({
//         where: { id },
//         select: {
//           id: true,
//           reffileId: true,
//           typeId: true,
//           memoNo: true,
//           memoDate: true,
//           title: true,
//           sla: true,
//           companyName: true,
//           toText: true,
//           fromText: true,
//           ccText: true,
//           reviewText: true,
//           reText: true,
//           id_card: true,
//           refDocument: true,
//           extraData: true,
//           status_Ememo: true,
//           typesent: true,
//           relation_userID: true, // ดึงมาเผื่อ Log
//         },
//       });

//       if (!memo0) throw new Error('Memo not found');

//       // 3.2) Logic เปลี่ยนสถานะ
//       if (typesent === 'draft') {
//         // กรณี Save Draft
//         await tx.memo.update({
//           where: { id },
//           data: { typesent: 'draft', status_Ememo: 'Draft' },
//         });
//       } else if (typesent === 'sent') {
//         // กรณี Send (ส่งงาน)
//         if (!companyCode)
//           throw new Error("companyCode is required when 'typesent' = 'sent'");

//         // สร้าง Memo No (ถ้ายังไม่มี)
//         await assignMemoNoNowIfNeeded(tx, memo0, companyCode, {
//           scope: 'month',
//           maxRetries: 2,
//         });

//         // เช็คว่าต้องส่ง Review หรือข้ามไป CC เลย
//         let nextStatus = 'Pending_cc'; // Default
//         if (memo0.reviewText) {
//           try {
//             const reviews = JSON.parse(memo0.reviewText);
//             // ถ้ามีคนในรายชื่อ Review ให้ไปสถานะ Pending_review
//             if (Array.isArray(reviews) && reviews.length > 0) {
//               nextStatus = 'Pending_review';
//             }
//           } catch (e) {
//             // เผื่อข้อมูลเก่าที่ไม่ใช่ JSON
//             if (memo0.reviewText.trim().length > 0) {
//               nextStatus = 'Pending_review';
//             }
//           }
//         }

//         await tx.memo.update({
//           where: { id },
//           data: {
//             typesent: 'sent',
//             status_Ememo: nextStatus,
//           },
//         });
//       } else {
//         throw new Error("typesent must be 'draft' or 'sent'");
//       }

//       // 3.3) อ่าน Memo หลังอัปเดต (เพื่อเอาข้อมูลล่าสุดไปทำ Log และส่งเมล)
//       const memoAfter = await tx.memo.findUnique({ where: { id } });

//       // 3.4) Insert Log Snapshot
//       const log = await tx.memoLog.create({
//         data: {
//           memoId: memoAfter.id,
//           reffileId: memoAfter.reffileId,
//           typeId: memoAfter.typeId,
//           memoNo: memoAfter.memoNo || null,
//           memoDate: memoAfter.memoDate,
//           title: memoAfter.title,
//           sla: memoAfter.sla,
//           companyName: memoAfter.companyName,
//           toText: memoAfter.toText,
//           fromText: memoAfter.fromText,
//           reviewText: memoAfter.reviewText,
//           ccText: memoAfter.ccText,
//           reText: memoAfter.reText,
//           id_card: memoAfter.id_card,
//           refDocument: memoAfter.refDocument,
//           extraData: memoAfter.extraData,
//           status_Ememo: memoAfter.status_Ememo,
//           typesent: memoAfter.typesent,
//           relation_userID: memoAfter.relation_userID,
//           createdBy: userID,
//         },
//       });

//       return {
//         memo: memoAfter,
//         logId: log.id,
//       };
//     }); // --- จบ Transaction ---

//     // =========================================================
//     // 4. ⭐ LOGIC ส่ง Email (ทำหลังจาก DB Update สำเร็จแล้ว)
//     // =========================================================
//     if (typesent === 'sent') {
//       try {
//         const memo = resultData.memo;

//         // 4.1 ดึงอีเมลจากทุกส่วน (To, CC, Review)
//         const toEmail = getEmailFromToText(memo.toText);
//         const ccEmails = getEmailsFromJson(memo.ccText);
//         const reviewEmails = getEmailsFromJson(memo.reviewText);

//         // 4.2 รวมและตัดตัวซ้ำ
//         const allRecipients = [toEmail, ...ccEmails, ...reviewEmails].filter(
//           Boolean
//         );
//         const uniqueRecipients = [...new Set(allRecipients)];

//         console.log('📧 Preparing to send email to:', uniqueRecipients);

//         // 4.3 สั่งส่งเมล (เรียกใช้ Mailer.js)
//         if (uniqueRecipients.length > 0) {
//           await sendMemoUpdateEmail(uniqueRecipients, memo);
//         } else {
//           console.log('⚠️ No email recipients found.');
//         }
//       } catch (mailErr) {
//         // ⚠️ แจ้งเตือนใน Console แต่ไม่ return Error 500 กลับไป
//         // เพราะถือว่าการบันทึกข้อมูลหลัก (DB) สำเร็จแล้ว
//         console.error('❌ Failed to send email:', mailErr.message);
//       }
//     }

//     // -----------------------------------------------------------------------
//     // ✅ ⭐ SOCKET.IO: ตะโกนบอก Frontend ว่า "มีการสร้าง/ส่ง Memo แล้วนะ!"
//     // -----------------------------------------------------------------------
//     if (global.io) {
//       global.io.emit('server-update-memo', {
//         action: 'sent',
//         memoId: id,
//         msg: 'Memo sent successfully',
//       });
//       console.log('📡 Socket emitted: server-update-memo');
//     }
//     // -----------------------------------------------------------------------

//     // 5. ส่ง Response กลับ Frontend
//     return res.json({
//       status: true,
//       msg: 'Update Memo success (with log)',
//       data: resultData,
//     });
//   } catch (err) {
//     console.error('UpdateTypeMemoId Error:', err);
//     return res.status(500).json({ status: false, msg: err.message });
//   }
// };
module.exports.UpdateEmemoID = async (req, res) => {
  try {
    // ---------------------------------------------------------
    // 1. ตรวจสอบสิทธิ์และรับค่า Input
    // ---------------------------------------------------------
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const { id } = req.params;
    if (!id)
      return res.status(400).json({ status: false, msg: 'id is required' });

    // ✅ ดึงค่าเดิมมาเช็ค (จำเป็นสำหรับ Logic CC และ SLA)
    const existing = await prisma.memo.findUnique({
      where: { id },
      select: {
        id: true,
        reffileId: true,
        sla: true,
        ccText: true, // ✅ ดึง ccText เดิมมาด้วย เพื่อมาเช็คว่าใครกดแล้วบ้าง
        reviewText: true,
      },
    });

    if (!existing)
      return res.status(404).json({ status: false, msg: 'Memo not found' });

    // รับค่าจาก Body
    const {
      typeId,
      memoDate,
      title,
      sla,
      companyName,
      toText,
      fromText,
      ccText, // กรณีแก้ List CC ใหม่ (Edit Form)
      reviewText, // กรณีแก้ List Review ใหม่ (Edit Form)
      reText,
      id_card,
      status_Ememo, // สถานะหลัก (อาจจะถูก Override ด้วย Logic ข้างล่าง)
      refDocument,
      flash_type,
      extraData,
      removeAttachmentIds,
      // Action Fields (ค่าที่ส่งมาเมื่อกดปุ่ม)
      status_approve,
      name_approve,
      remark_approve,
      status_cc,
      name_cc,
      remark_cc,
      status_review,
      name_review,
      remark_review,
      remark_user,
      relation_userID,
    } = req.body;

    // Helper: Parse JSON
    const safeJsonParse = (data, defaultValue) => {
      try {
        return typeof data === 'string' ? JSON.parse(data) : data;
      } catch (e) {
        return defaultValue;
      }
    };

    // จัดการ fileTypes และ extraData
    let fileTypes = req.body.fileTypes || [];
    if (!Array.isArray(fileTypes)) fileTypes = [fileTypes];

    let extraJson = undefined;
    if (extraData !== undefined) {
      extraJson = safeJsonParse(extraData, {});
    }

    // ---------------------------------------------------------
    // 2. เตรียมข้อมูลสำหรับ Update
    // ---------------------------------------------------------
    const dataToUpdate = {};
    if (typeId !== undefined)
      dataToUpdate.type = { connect: { id: Number(typeId) } };
    if (memoDate !== undefined) dataToUpdate.memoDate = safeDate(memoDate);
    if (title !== undefined) dataToUpdate.title = title;
    if (sla !== undefined) dataToUpdate.sla = sla;
    if (companyName !== undefined)
      dataToUpdate.companyName = companyName || null;
    if (toText !== undefined) dataToUpdate.toText = toText;
    if (relation_userID !== undefined)
      dataToUpdate.relation_userID = relation_userID;
    if (fromText !== undefined) dataToUpdate.fromText = fromText || null;
    if (remark_user !== undefined) dataToUpdate.remark_user = remark_user;
    if (reText !== undefined) dataToUpdate.reText = reText || null;
    if (id_card !== undefined) dataToUpdate.id_card = id_card || null;
    if (flash_type !== undefined) dataToUpdate.flash_type = flash_type || null;
    if (status_Ememo !== undefined) dataToUpdate.status_Ememo = status_Ememo;
    if (refDocument !== undefined)
      dataToUpdate.refDocument = refDocument || null;
    if (extraJson !== undefined)
      dataToUpdate.extraData = JSON.stringify(extraJson);

    // กรณีมีการแก้ไข List คนอนุมัติใหม่ (Edit Form)
    if (reviewText !== undefined) dataToUpdate.reviewText = reviewText;
    if (ccText !== undefined) dataToUpdate.ccText = ccText;

    // Update Action Fields (Log ล่าสุด)
    if (status_cc !== undefined) dataToUpdate.status_cc = status_cc;
    if (name_cc !== undefined) dataToUpdate.name_cc = name_cc;
    if (remark_cc !== undefined) dataToUpdate.remark_cc = remark_cc;
    if (status_review !== undefined) dataToUpdate.status_review = status_review;
    if (name_review !== undefined) dataToUpdate.name_review = name_review;
    if (remark_review !== undefined) dataToUpdate.remark_review = remark_review;
    if (status_approve !== undefined)
      dataToUpdate.status_approve = status_approve;
    if (name_approve !== undefined) dataToUpdate.name_approve = name_approve;
    if (remark_approve !== undefined)
      dataToUpdate.remark_approve = remark_approve;

    // =====================================================================
    // 🧠 FLOW LOGIC (State Transition) - ส่วนสำคัญที่เพิ่มเข้ามา
    // =====================================================================

    // 1️⃣ ตรวจสอบ REVIEWER ACTION
    // ถ้า Reviewer กดอนุมัติ (สมมติส่ง status_review = 'Completed' หรือ 'Approved')
    if (status_review === 'Accept') {
      // เช็คว่ามี CC ต่อไหม
      const ccList = safeJsonParse(existing.ccText, []);
      if (Array.isArray(ccList) && ccList.length > 0) {
        dataToUpdate.status_Ememo = 'Pending_cc'; // ไปหา CC
      } else {
        dataToUpdate.status_Ememo = 'Pending_approve'; // ข้ามไป Approve
      }
    }

    // 2️⃣ ตรวจสอบ CC ACTION (Check All Accepted)
    // ถ้า CC กดรับทราบ (status_cc = 'Completed')
    if (status_cc === 'Accept') {
      let currentCCList = safeJsonParse(existing.ccText, []);

      if (Array.isArray(currentCCList) && currentCCList.length > 0) {
        // A. อัปเดตสถานะของ "คนนี้" ใน JSON ให้เป็น Completed
        // เราใช้ name_cc หรือ userID_Flow ในการระบุตัวตน (ต้องดูว่า Frontend ส่งอะไรมาคู่กับ status_cc)
        // สมมติว่า Frontend ส่ง `name_cc` มาตรงกับชื่อใน JSON
        let isUpdated = false;
        currentCCList = currentCCList.map((person) => {
          // เช็คจากชื่อ หรือ email หรือ userID_Flow
          if (
            person.name === name_cc ||
            person.email === req.body.email ||
            (person.userID_Flow && person.userID_Flow === req.body.userID_Flow)
          ) {
            isUpdated = true;
            return { ...person, status: 'Accept', actionDate: new Date() };
          }
          return person;
        });

        // บันทึก JSON ที่อัปเดตแล้วกลับลง DB
        dataToUpdate.ccText = JSON.stringify(currentCCList);

        // B. เช็คว่า "ทุกคน" Completed หรือยัง?
        // (คนไหนยังไม่มี field status หรือ status != Completed ถือว่ายังไม่เสร็จ)
        const allDone = currentCCList.every((p) => p.status === 'Accept');

        if (allDone) {
          // ครบทุกคนแล้ว -> ไป Approve
          console.log('✅ All CC accepted. Moving to Pending_approve');
          dataToUpdate.status_Ememo = 'Pending_approve';
        } else {
          // ยังไม่ครบ -> สถานะเดิม
          console.log('⏳ Some CC pending. Staying at Pending_cc');
          dataToUpdate.status_Ememo = 'Pending_cc';
        }
      } else {
        // ถ้าไม่มี list cc เลย (Error case) ให้ข้ามไป approve
        dataToUpdate.status_Ememo = 'Pending_approve';
      }
    }

    // 3️⃣ ตรวจสอบ APPROVER ACTION
    if (status_approve === 'Approve') {
      dataToUpdate.status_Ememo = 'Completed';
    }

    // =====================================================================
    // ✅ SLA Reset Logic (Revert)
    // =====================================================================
    const isAnyRevert =
      status_review === 'Revert' ||
      status_cc === 'Revert' ||
      status_approve === 'Revert';

    if (isAnyRevert) {
      console.log('🔄 Revert Action Detected: Recalculating SLA...');
      // ถ้า Revert สถานะหลักควรกลับไปเป็น Draft หรือ Pending_review (แล้วแต่ Business)
      // ตัวอย่าง: ถ้า Approve Revert -> กลับไปแก้ (Draft) หรือกลับไป Review ใหม่
      // dataToUpdate.status_Ememo = 'Draft'; // <--- ถ้าต้องการบังคับเปลี่ยนสถานะเมื่อ Revert ใส่ตรงนี้

      const startDate = new Date();
      const currentSlaType = sla || existing.sla || 'Normal';
      const selectedSLA = SLA_CONFIG[currentSlaType] || SLA_CONFIG['Normal'];
      const finalDueDate = addWorkingDays(startDate, selectedSLA.total);

      dataToUpdate.due_date = finalDueDate;
      dataToUpdate.current_step_due_date = finalDueDate;
      dataToUpdate.sla_days = selectedSLA.total;

      if (!dataToUpdate.sla) dataToUpdate.sla = currentSlaType;
    }

    // =====================================================================

    // จัดการ removeAttachmentIds
    let removeIds = [];
    if (Array.isArray(removeAttachmentIds)) {
      removeIds = removeAttachmentIds.filter(Boolean).map(String);
    } else if (typeof removeAttachmentIds === 'string') {
      removeIds = removeAttachmentIds.split(',').map((s) => s.trim());
    }

    // ---------------------------------------------------------
    // 3. เริ่ม Transaction
    // ---------------------------------------------------------
    const result = await prisma.$transaction(async (tx) => {
      // ✅ 3.1) Update Memo
      const updatedMemo = await tx.memo.update({
        where: { id },
        data: dataToUpdate,
      });

      // ✅ 3.2) ลบไฟล์
      let removed = { count: 0 };
      if (removeIds.length) {
        removed = await tx.memoAttachment.deleteMany({
          where: {
            id: { in: removeIds },
            reffileId: existing.reffileId,
            isLog: false,
          },
        });
      }

      // ✅ 3.3) เพิ่มไฟล์ใหม่
      let addedAttachments = [];
      if (Array.isArray(req.files) && req.files.length > 0) {
        addedAttachments = await Promise.all(
          req.files.map((file, idx) =>
            tx.memoAttachment.create({
              data: {
                reffileId: existing.reffileId,
                isLog: false,
                type: fileTypes[idx] || null,
                filename: toUTF8(file.originalname),
                path: `/files/${file.filename}`,
                sizeBytes: file.size,
                uploadedBy: userID,
              },
            })
          )
        );
      }

      // ✅ 3.4) Snapshot ไฟล์ปัจจุบัน
      const currentMemoFiles = await tx.memoAttachment.findMany({
        where: { reffileId: existing.reffileId, isLog: false },
        orderBy: { uploadedAt: 'asc' },
      });

      // ✅ 3.5) เตรียม Log Data
      const remarkLogData = {
        ...(remark_user !== undefined ? { remark_user } : {}),
        ...(remark_approve !== undefined ? { remark_approve } : {}),
        ...(remark_cc !== undefined ? { remark_cc } : {}),
        ...(remark_review !== undefined ? { remark_review } : {}),
      };

      // กำหนดค่า Status สำหรับ Log (ใช้ค่าที่ส่งมา หรือค่าล่าสุดใน DB)
      let log_status_review =
        status_review !== undefined ? status_review : updatedMemo.status_review;
      let log_name_review = name_review || updatedMemo.name_review;

      let log_status_cc =
        status_cc !== undefined ? status_cc : updatedMemo.status_cc;
      let log_name_cc = name_cc || updatedMemo.name_cc;

      let log_status_approve =
        status_approve !== undefined
          ? status_approve
          : updatedMemo.status_approve;
      let log_name_approve = name_approve || updatedMemo.name_approve;

      // ✅ 3.6) Insert Log
      const memoLog = await tx.memoLog.create({
        data: {
          memoId: updatedMemo.id,
          reffileId: updatedMemo.reffileId,
          typeId: updatedMemo.typeId,
          memoNo: updatedMemo.memoNo,
          memoDate: updatedMemo.memoDate,
          title: updatedMemo.title,
          sla: updatedMemo.sla,
          companyName: updatedMemo.companyName,
          toText: updatedMemo.toText,
          fromText: updatedMemo.fromText,
          reviewText: updatedMemo.reviewText,
          ccText: updatedMemo.ccText, // บันทึก ccText ล่าสุดที่มี status คนกดแล้วลง Log
          reText: updatedMemo.reText,
          id_card: updatedMemo.id_card,
          flash_type: updatedMemo.flash_type,
          refDocument: updatedMemo.refDocument,
          extraData: updatedMemo.extraData,
          status_Ememo: updatedMemo.status_Ememo, // สถานะหลักที่เปลี่ยนไป
          relation_userID: updatedMemo.relation_userID,
          // Action Log Fields
          status_review: log_status_review,
          name_review: log_name_review,
          status_cc: log_status_cc,
          name_cc: log_name_cc,
          status_approve: log_status_approve,
          name_approve: log_name_approve,
          typesent: updatedMemo.typesent,
          ...remarkLogData,
          createdBy: userID,
        },
      });

      // ✅ 3.7) Snapshot ไฟล์ลง Log
      if (currentMemoFiles.length > 0) {
        await Promise.all(
          currentMemoFiles.map((file) =>
            tx.memoAttachment.create({
              data: {
                reffileId: file.reffileId,
                isLog: true,
                memoLogId: memoLog.id,
                type: file.type || null,
                filename: file.filename,
                path: file.path,
                sizeBytes: file.sizeBytes,
                uploadedBy: file.uploadedBy || userID,
              },
            })
          )
        );
      }

      return {
        memo: updatedMemo,
        log: memoLog,
      };
    }); // --- End Transaction ---

    // ---------------------------------------------------------
    // 4. Email Logic
    // ---------------------------------------------------------
    // ส่ง notify หาคนที่เกี่ยวข้อง (เช่น ถ้า status เปลี่ยนเป็น Pending_cc ก็ส่งเมลหา CC ทุกคน)
    notifyMemoParticipants(result.memo, req.body);

    // ---------------------------------------------------------
    // 5. Socket.IO
    // ---------------------------------------------------------
    if (global.io) {
      global.io.emit('server-update-memo', {
        action: 'update',
        memoId: id,
        msg: 'Data updated',
        status: result.memo.status_Ememo, // ส่งสถานะใหม่กลับไปด้วย
      });
    }

    res.json({ status: true, msg: 'Update Memo success', data: result });
  } catch (err) {
    console.error('UpdateEmemoID Error:', err);
    const isAuthErr = /token|jwt|signature|expired/i.test(err?.message || '');
    res.status(isAuthErr ? 401 : 500).json({ status: false, msg: err.message });
  }
};

module.exports.UpdateTypeMemoId = async (req, res) => {
  try {
    // 1. ตรวจสอบ User
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    // 2. รับค่าจาก Request
    const { id } = req.params;
    const { typesent, companyCode } = req.body;

    if (!id)
      return res.status(400).json({ status: false, msg: 'id is required' });
    if (!typesent)
      return res
        .status(400)
        .json({ status: false, msg: 'typesent is required' });

    // --- Helper สำหรับ Parse JSON (ใส่ไว้ในนี้หรือข้างนอกก็ได้) ---
    const safeJsonParse = (data, defaultValue) => {
      try {
        return typeof data === 'string' ? JSON.parse(data) : data;
      } catch (e) {
        return defaultValue;
      }
    };

    // 3. เริ่ม Transaction (Database Operation)
    const resultData = await prisma.$transaction(async (tx) => {
      // 3.1) ดึง Memo ปัจจุบัน
      const memo0 = await tx.memo.findUnique({
        where: { id },
        select: {
          id: true,
          reffileId: true,
          typeId: true,
          memoNo: true,
          memoDate: true,
          title: true,
          sla: true,
          companyName: true,
          toText: true,
          fromText: true,
          ccText: true,
          reviewText: true,
          reText: true,
          id_card: true,
          refDocument: true,
          extraData: true,
          status_Ememo: true,
          typesent: true,
          relation_userID: true,
        },
      });

      if (!memo0) throw new Error('Memo not found');

      // 3.2) Logic เปลี่ยนสถานะ
      if (typesent === 'draft') {
        // กรณี Save Draft: แค่อัปเดตสถานะเป็น Draft และเคลียร์ค่าวันเวลา (ถ้าต้องการ)
        await tx.memo.update({
          where: { id },
          data: {
            typesent: 'draft',
            status_Ememo: 'Draft',
            // อาจจะเคลียร์ SLA ทิ้งด้วยถ้าต้องการ หรือเก็บไว้ก็ได้
            // due_date: null,
            // current_step_due_date: null
          },
        });
      } else if (typesent === 'sent') {
        // =========================================================
        // ✅ กรณี Send: เริ่มคำนวณ SLA และ Flow (Logic จาก CreateEmemo)
        // =========================================================
        if (!companyCode)
          throw new Error("companyCode is required when 'typesent' = 'sent'");

        // 1. สร้าง Memo No (ถ้ายังไม่มี)
        await assignMemoNoNowIfNeeded(tx, memo0, companyCode, {
          scope: 'month',
          maxRetries: 2,
        });

        // 2. เตรียมข้อมูลสำหรับคำนวณ
        // const startDate = memo0.memoDate
        //   ? new Date(memo0.memoDate)
        //   : new Date();
        // ✅ ของใหม่: ใช้วันปัจจุบัน (วันที่กดปุ่ม) เป็นวันเริ่มนับเสมอ
        const startDate = new Date();

        // ดึง Config SLA (Normal, Urgent)
        const slaKey = memo0.sla || 'Normal';
        const selectedSLA = SLA_CONFIG[slaKey] || SLA_CONFIG['Normal'];

        // 3. คำนวณ Deadline ใหญ่ (Total Due Date)
        const finalDueDate = addWorkingDays(startDate, selectedSLA.total);

        // 4. คำนวณ Flow และ Status เริ่มต้น
        const reviewJson = safeJsonParse(memo0.reviewText, []);
        const ccJson = safeJsonParse(memo0.ccText, []);

        let currentStepDueDate;
        let nextStatus;

        // --- 🟢 FLOW LOGIC ---
        if (Array.isArray(reviewJson) && reviewJson.length > 0) {
          // Case 1: มี Review -> ไป Pending_review
          nextStatus = 'Pending_review';
          // ให้เวลาตาม config review
          currentStepDueDate = addWorkingDays(startDate, selectedSLA.review);
        } else if (Array.isArray(ccJson) && ccJson.length > 0) {
          // Case 2: ไม่มี Review แต่มี CC -> ไป Pending_cc
          nextStatus = 'Pending_cc';
          // ให้เวลาสำหรับการ CC (สมมติใช้เวลาเท่า review หรือตามตกลง)
          currentStepDueDate = addWorkingDays(startDate, selectedSLA.review);
        } else {
          // Case 3: ไม่มีทั้ง Review และ CC -> ไป Pending_approve
          nextStatus = 'Pending_approve';
          currentStepDueDate = finalDueDate;
        }

        // 5. อัปเดตลง Database
        await tx.memo.update({
          where: { id },
          data: {
            typesent: 'sent',
            status_Ememo: nextStatus,

            // ✅ บันทึกค่า SLA ที่คำนวณได้
            sla_days: selectedSLA.total,
            due_date: finalDueDate,
            current_step_due_date: currentStepDueDate,
          },
        });
      } else {
        throw new Error("typesent must be 'draft' or 'sent'");
      }

      // 3.3) อ่าน Memo หลังอัปเดต (เพื่อเอาข้อมูลล่าสุดไปทำ Log และส่งเมล)
      const memoAfter = await tx.memo.findUnique({ where: { id } });

      // 3.4) Insert Log Snapshot
      const log = await tx.memoLog.create({
        data: {
          memoId: memoAfter.id,
          reffileId: memoAfter.reffileId,
          typeId: memoAfter.typeId,
          memoNo: memoAfter.memoNo || null,
          memoDate: memoAfter.memoDate,
          title: memoAfter.title,
          sla: memoAfter.sla,
          companyName: memoAfter.companyName,
          toText: memoAfter.toText,
          fromText: memoAfter.fromText,
          reviewText: memoAfter.reviewText,
          ccText: memoAfter.ccText,
          reText: memoAfter.reText,
          id_card: memoAfter.id_card,
          refDocument: memoAfter.refDocument,
          extraData: memoAfter.extraData,

          // บันทึกสถานะล่าสุดที่เปลี่ยน
          status_Ememo: memoAfter.status_Ememo,
          typesent: memoAfter.typesent,

          relation_userID: memoAfter.relation_userID,
          createdBy: userID,
        },
      });

      return {
        memo: memoAfter,
        logId: log.id,
      };
    }); // --- จบ Transaction ---

    // =========================================================
    // 4. ⭐ LOGIC ส่ง Email (เหมือนเดิม)
    // =========================================================
    if (typesent === 'sent') {
      try {
        const memo = resultData.memo;

        const toEmail = getEmailFromToText(memo.toText);
        const ccEmails = getEmailsFromJson(memo.ccText);
        const reviewEmails = getEmailsFromJson(memo.reviewText);

        const allRecipients = [toEmail, ...ccEmails, ...reviewEmails].filter(
          Boolean
        );
        const uniqueRecipients = [...new Set(allRecipients)];

        console.log('📧 Preparing to send email to:', uniqueRecipients);

        if (uniqueRecipients.length > 0) {
          await sendMemoUpdateEmail(uniqueRecipients, memo);
        } else {
          console.log('⚠️ No email recipients found.');
        }
      } catch (mailErr) {
        console.error('❌ Failed to send email:', mailErr.message);
      }
    }

    // -----------------------------------------------------------------------
    // ✅ ⭐ SOCKET.IO
    // -----------------------------------------------------------------------
    if (global.io) {
      global.io.emit('server-update-memo', {
        action: 'sent',
        memoId: id,
        msg: 'Memo sent successfully',
      });
      console.log('📡 Socket emitted: server-update-memo');
    }

    // 5. ส่ง Response กลับ Frontend
    return res.json({
      status: true,
      msg: 'Update Memo success (with log)',
      data: resultData,
    });
  } catch (err) {
    console.error('UpdateTypeMemoId Error:', err);
    return res.status(500).json({ status: false, msg: err.message });
  }
};

module.exports.deleteAttachmentNow = async (req, res) => {
  try {
    const { memoId, attId } = req.params;

    const memo = await prisma.memo.findUnique({
      where: { id: memoId },
      select: { reffileId: true },
    });
    if (!memo)
      return res.status(404).json({ status: false, msg: 'Memo not found' });

    const att = await prisma.memoAttachment.findFirst({
      where: { id: attId, reffileId: memo.reffileId, isLog: false },
      select: { id: true, path: true },
    });
    if (!att)
      return res
        .status(404)
        .json({ status: false, msg: 'Attachment not found or not deletable' });

    await prisma.memoAttachment.delete({ where: { id: att.id } });

    if (att.path && att.path.startsWith('/files/')) {
      const uploadDir = path.join(__dirname, '..', 'public', 'files');
      const filename = path.basename(att.path);
      const absPath = path.join(uploadDir, filename);
      await safeUnlink(absPath);
    }

    res.json({ status: true, msg: 'Deleted', data: { id: att.id } });
  } catch (err) {
    res.status(500).json({ status: false, msg: err.message });
  }
};

// ===============ข้อมูล Log ทั้งหมด===============
module.exports.GetMemoLogs = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    if (!decoded?.userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const key = String(req.params.id || '').trim();
    if (!key)
      return res.status(400).json({ status: false, msg: 'id is required' });

    // 1) ลองมองว่า key = reffileId ก่อน
    let logs = await prisma.memoLog.findMany({
      where: { reffileId: key },
      orderBy: { createdAt: 'desc' },
      include: { attachments: true },
    });
    if (logs.length) return res.json({ status: true, data: logs });

    // 2) ถ้าไม่เจอ log ด้วย reffileId → ลองตีความว่า key = memo.id
    const memo = await prisma.memo.findUnique({
      where: { id: key },
      select: { reffileId: true },
    });
    if (!memo)
      return res.status(404).json({ status: false, msg: 'Memo not found' });

    logs = await prisma.memoLog.findMany({
      where: { reffileId: memo.reffileId },
      orderBy: { createdAt: 'desc' },
      include: { attachments: true },
    });

    return res.json({ status: true, data: logs });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

module.exports.GetMemoByUserIDOnly = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;

    if (!userID) {
      return res.status(400).json({ status: false, msg: 'Missing userID' });
    }

    // 1) ดึง memo หลักของ user
    const memos = await prisma.memo.findMany({
      where: { createdBy: userID },
      include: {
        type: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (memos.length === 0) {
      return res.json({ status: true, total: 0, data: [] });
    }

    // 2) ดึงไฟล์ของ memo ปัจจุบันทั้งหมด (เฉพาะ isLog=false)
    const reffileIds = memos.map((m) => m.reffileId);

    const files = await prisma.memoAttachment.findMany({
      where: {
        reffileId: { in: reffileIds },
        isLog: false, // ✅ ไม่เอาไฟล์ของ Log
      },
      orderBy: { uploadedAt: 'asc' },
    });

    // 3) จัดไฟล์ตาม reffileId
    const filesByRef = files.reduce((acc, f) => {
      (acc[f.reffileId] ||= []).push(f);
      return acc;
    }, {});

    // 4) แม็พไฟล์ปัจจุบันเข้าแต่ละ memo
    const data = memos.map((m) => ({
      ...m,
      currentFiles: filesByRef[m.reffileId] || [],

      // ถ้า FE เดิมใช้ชื่อ attachments:
      // attachments: filesByRef[m.reffileId] || [],
    }));

    return res.json({
      status: true,
      total: data.length,
      data,
    });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

module.exports.deleteMemoStatus = async (req, res) => {
  try {
    // 1. ตรวจสอบ User
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID) {
      return res.status(401).json({ status: false, msg: 'Missing userID' });
    }

    // 2. รับค่า id
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ status: false, msg: 'Missing ID' });
    }

    // 3. เริ่ม Transaction
    const result = await prisma.$transaction(async (tx) => {
      const updatedMemo = await tx.memo.update({
        where: {
          id: id, // ✅ แก้เป็น id เฉยๆ (ตามที่คุยกันรอบที่แล้วว่า DB เป็น String)
        },
        data: {
          status_Ememo: 'Delete',
        },
      });

      await tx.memoLog.create({
        data: {
          memoId: updatedMemo.id,
          reffileId: updatedMemo.reffileId,
          typeId: updatedMemo.typeId,
          memoNo: updatedMemo.memoNo || null,
          memoDate: updatedMemo.memoDate,
          title: updatedMemo.title,
          sla: updatedMemo.sla,
          companyName: updatedMemo.companyName,
          toText: updatedMemo.toText,
          fromText: updatedMemo.fromText,
          reviewText: updatedMemo.reviewText,
          ccText: updatedMemo.ccText,
          reText: updatedMemo.reText,
          id_card: updatedMemo.id_card,
          refDocument: updatedMemo.refDocument,
          extraData: updatedMemo.extraData,
          status_Ememo: updatedMemo.status_Ememo,
          typesent: updatedMemo.typesent,
          relation_userID: updatedMemo.relation_userID,
          createdBy: userID,
        },
      });

      return updatedMemo;
    });

    // -----------------------------------------------------------------------
    // ✅ ⭐ SOCKET.IO: ตะโกนบอก Frontend ว่า "ลบรายการแล้วนะ!"
    // -----------------------------------------------------------------------
    if (global.io) {
      global.io.emit('server-update-memo', {
        action: 'delete', // ผมเปลี่ยนเป็น delete ให้สื่อความหมายนะครับ
        memoId: id,
        msg: 'Memo deleted successfully',
      });
      console.log('📡 Socket emitted: server-update-memo (action: delete)');
    }
    // -----------------------------------------------------------------------

    // 4. ส่งค่าตอบกลับ
    return res.json({
      status: true,
      message: 'ลบรายการเรียบร้อยแล้ว',
      data: result,
    });
  } catch (error) {
    if (error.code === 'P2025') {
      return res.status(404).json({
        status: false,
        message: 'ไม่พบรหัสที่ต้องการอัปเดต',
      });
    }
    console.error('❌ Prisma Delete Error:', error);
    return res.status(500).json({
      status: false,
      message: 'Server Error',
      error: error.message,
    });
  }
};
