const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getUserFromToken } = require('../Util/tokenRead');
const { assignMemoNoNowIfNeeded } = require('../Util/memoNo');
const path = require('path');
const fs = require('fs/promises');
const { sendMemoUpdateEmail } = require('../Util/Mailer');
const { SLA_CONFIG, addWorkingDays } = require('../Util/sla');
const { notifyMemoParticipants } = require('../Util/notificationUtils');

// =========================================================
// Helper Functions
// =========================================================

async function safeUnlink(absPath) {
  try {
    await fs.unlink(absPath);
  } catch (e) {
    /* ignore */
  }
}

const genShortId = (len = 8) =>
  Array.from({ length: len }, () =>
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.charAt(
      Math.floor(Math.random() * 36)
    )
  ).join('');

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

const safeJsonParse = (data, defaultValue) => {
  try {
    return typeof data === 'string' ? JSON.parse(data) : data;
  } catch (e) {
    return defaultValue;
  }
};

// Helper parse toText (Approver): "name,position,email,userID,shortName"
const parseToText = (str) => {
  if (!str) return null;
  const parts = str.split(',').map((s) => s.trim());
  if (parts.length < 3) return null;
  return {
    name: parts[0] || '',
    position: parts[1] || '',
    email: parts[2] || '',
    userId: parts[3] || '',
    shortName: parts[4] || '',
  };
};

// Helper parse fromText (Requestor): "userID,name,email,position,shortName"
const parseFromText = (str) => {
  if (!str) return null;
  const parts = str.split(',').map((s) => s.trim());
  if (parts.length < 2) return null;
  return {
    userId: parts[0] || '',
    name: parts[1] || '',
    email: parts[2] || '',
    position: parts[3] || '',
    shortName: parts[4] || '',
  };
};

const getEmailFromToText = (str) => {
  if (!str) return null;
  const parts = str.split(',').map((s) => s.trim());
  const potentialEmail = parts[2];
  return potentialEmail && potentialEmail.includes('@') ? potentialEmail : null;
};

// Helper ดึง Email สำหรับระบบใหม่ (ดึงจาก Participants array)
const getEmailsFromParticipants = (participants) => {
  if (!Array.isArray(participants)) return [];
  return participants
    .map((p) => p.email)
    .filter((email) => email && email.includes('@'));
};

// =========================================================
// 1. Create Memo
// =========================================================
module.exports.CreateEmemo = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const {
      typeId,
      memoDate,
      title,
      sla,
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

    if (!typeId)
      return res.status(400).json({ status: false, msg: 'typeId is required' });

    let fileTypes = req.body.fileTypes || [];
    if (!Array.isArray(fileTypes)) fileTypes = [fileTypes];

    // Prepare Data
    const extraJson = safeJsonParse(extraData, {});
    const reviewJson = safeJsonParse(reviewText, []);
    const ccJson = safeJsonParse(ccText, []);

    const memoId = genShortId(8);
    const reffileId = genShortId(8);
    const logId = genShortId(8);

    // ✅ Map Data ลง Table MemoParticipant
    const participantsData = [];
    if (Array.isArray(reviewJson)) {
      reviewJson.forEach((p, index) => {
        participantsData.push({
          userId: p.userID_Flow || null,
          name: p.name || p.name_en || '',
          shortName: p.shortName || '',
          email: p.email || '',
          position: p.position || '',
          role: 'Reviewer',
          seq: index + 1,
          status: 'Pending',
          notify: 0,
        });
      });
    }
    if (Array.isArray(ccJson)) {
      ccJson.forEach((p, index) => {
        participantsData.push({
          userId: p.userID_Flow || null,
          name: p.name || p.name_en || '',
          shortName: p.shortName || '',
          email: p.email || '',
          position: p.position || '',
          role: 'CC',
          seq: 1,
          status: 'Pending',
          notify: 0,
        });
      });
    }

    // ✅ เพิ่ม Approver (toText)
    const approverData = parseToText(toText);
    if (approverData) {
      participantsData.push({
        userId: approverData.userId || null,
        name: approverData.name || '',
        shortName: approverData.shortName || '',
        email: approverData.email || '',
        position: approverData.position || '',
        role: 'Approver',
        seq: 1,
        status: 'Pending',
        notify: 0,
      });
    }

    // ✅ เพิ่ม Requestor (fromText)
    const requestorData = parseFromText(fromText);
    if (requestorData) {
      participantsData.push({
        userId: requestorData.userId || null,
        name: requestorData.name || '',
        shortName: requestorData.shortName || '',
        email: requestorData.email || '',
        position: requestorData.position || '',
        role: 'Requestor',
        seq: 1,
        status: 'Pending',
        notify: 0,
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1) Create Memo + Participants
      const memo = await tx.memo.create({
        data: {
          id: memoId,
          typeId: Number(typeId),
          memoDate: safeDate(memoDate),
          reffileId,
          title,
          sla: sla || 'Normal',
          companyName: companyName || null,
          toText: normCsv(toText),
          fromText: fromText || null,

          // ✅ Relation create
          participants: { create: participantsData },

          relation_userID: normCsv(relation_userID),
          reText: reText || null,
          id_card: id_card || null,
          refDocument: refDocument || null,
          extraData: JSON.stringify(extraJson),
          flash_type: flash_type || null,
          createdBy: userID,
          status_Ememo: 'Draft',
          typesent: 'draft',
        },
      });

      // 2) Create Log (snapshot)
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
          status_Ememo: 'Draft',
          typesent: 'draft',
        },
      });

      // 3) Upload Files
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

      // 4) Upload Log Files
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
      global.io.emit('server:new_memo', result);
    }

    return res.json({ status: true, msg: 'Create Memo success', data: result });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 2. Get Memo By ID
// =========================================================
module.exports.GetIDEmemo = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    if (!decoded?.userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const key = String(req.params.id || '').trim();
    if (!key)
      return res.status(400).json({ status: false, msg: 'id is required' });

    const memo = await prisma.memo.findFirst({
      where: { OR: [{ id: key }, { reffileId: key }] },
      include: {
        type: { select: { id: true, code: true, name: true } },
        participants: { orderBy: { seq: 'asc' } }, // ✅ ดึง Participants
      },
    });

    if (!memo)
      return res.status(404).json({ status: false, msg: 'Memo not found' });

    const currentFiles = await prisma.memoAttachment.findMany({
      where: { reffileId: memo.reffileId, isLog: false },
      orderBy: { uploadedAt: 'asc' },
    });

    return res.json({
      status: true,
      data: {
        ...memo,
        attachments: currentFiles,
        currentFiles,
      },
    });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 3. Get All Memos
// =========================================================
module.exports.GetAllEmemo = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = String(decoded?.userID || '').trim();
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const memos = await prisma.memo.findMany({
      where: {
        OR: [
          { createdBy: userID },
          { relation_userID: userID },
          { relation_userID: { startsWith: userID + ',' } },
          { relation_userID: { endsWith: ',' + userID } },
          { relation_userID: { contains: ',' + userID + ',' } },
        ],
      },
      include: {
        type: { select: { id: true, code: true, name: true } },
        // participants: true // ถ้าต้องการโชว์ใน list ด้วยให้เปิดคอมเมนต์
      },
      orderBy: { createdAt: 'desc' },
    });

    if (memos.length === 0)
      return res.json({ status: true, total: 0, data: [] });

    const reffileIds = memos.map((m) => m.reffileId).filter(Boolean);
    const files = await prisma.memoAttachment.findMany({
      where: { reffileId: { in: reffileIds }, isLog: false },
      orderBy: { uploadedAt: 'asc' },
    });

    const filesByRef = files.reduce((acc, f) => {
      (acc[f.reffileId] ||= []).push(f);
      return acc;
    }, {});

    const data = memos.map((m) => ({
      ...m,
      currentFiles: filesByRef[m.reffileId] || [],
    }));

    return res.json({ status: true, total: data.length, data });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 3.1 Get Memos By Role (กรอง memo ตาม role ใน MemoParticipant)
// =========================================================
module.exports.GetMemoByRole = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = String(decoded?.userID || '').trim();
    const userEmail = String(decoded?.email || '').trim();
    const { role } = req.query; // 'Reviewer', 'CC', 'Approver', 'Requestor'

    if (!userID && !userEmail) {
      return res.status(400).json({ status: false, msg: 'Missing userID or email' });
    }

    if (!role) {
      return res.status(400).json({ status: false, msg: 'Missing role parameter' });
    }

    // หา memo ที่ user มี role ที่ระบุใน participants
    const memos = await prisma.memo.findMany({
      where: {
        participants: {
          some: {
            role: role,
            OR: [
              { userId: userID || undefined },
              { email: userEmail || undefined },
            ],
          },
        },
      },
      include: {
        type: { select: { id: true, code: true, name: true } },
        participants: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (memos.length === 0) {
      return res.json({ status: true, total: 0, data: [] });
    }

    const reffileIds = memos.map((m) => m.reffileId).filter(Boolean);
    const files = await prisma.memoAttachment.findMany({
      where: { reffileId: { in: reffileIds }, isLog: false },
      orderBy: { uploadedAt: 'asc' },
    });

    const filesByRef = files.reduce((acc, f) => {
      (acc[f.reffileId] ||= []).push(f);
      return acc;
    }, {});

    const data = memos.map((m) => ({
      ...m,
      currentFiles: filesByRef[m.reffileId] || [],
    }));

    return res.json({ status: true, total: data.length, data });
  } catch (err) {
    console.error('GetMemoByRole Error:', err);
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 4. Update Ememo (Approve/Reject/Edit)
// =========================================================
module.exports.UpdateEmemoID = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const { id } = req.params;
    if (!id)
      return res.status(400).json({ status: false, msg: 'id is required' });

    // ✅ ดึง Participants
    const existing = await prisma.memo.findUnique({
      where: { id },
      include: { participants: true },
    });

    if (!existing)
      return res.status(404).json({ status: false, msg: 'Memo not found' });

    const {
      typeId,
      memoDate,
      title,
      sla,
      companyName,
      toText,
      fromText,
      reText,
      id_card,
      status_Ememo,
      refDocument,
      flash_type,
      extraData,
      removeAttachmentIds,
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
      userID_Flow,
      email, // Identifiers
      ccText,       // ✅ เพิ่มเพื่อรับข้อมูล CC ใหม่
      reviewText,   // ✅ เพิ่มเพื่อรับข้อมูล Review ใหม่
    } = req.body;

    let fileTypes = req.body.fileTypes || [];
    if (!Array.isArray(fileTypes)) fileTypes = [fileTypes];

    const extraJson = safeJsonParse(extraData, {});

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

    // Update Action Columns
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

    // --- FLOW LOGIC ---
    const findParticipant = (role, inputName) => {
      return existing.participants.find(
        (p) =>
          p.role === role &&
          ((p.userId && userID_Flow && p.userId === userID_Flow) ||
            (p.email && email && p.email === email) ||
            p.name === inputName)
      );
    };

    // 1️⃣ REVIEWER
    if (status_review === 'Accept' || status_review === 'Approved') {
      const targetReviewer = findParticipant('Reviewer', name_review);
      const pendingReviewersCount = existing.participants.filter(
        (p) =>
          p.role === 'Reviewer' &&
          p.status !== 'Accept' &&
          p.status !== 'Approved' &&
          p.id !== targetReviewer?.id
      ).length;

      if (pendingReviewersCount === 0) {
        dataToUpdate.status_review = 'Accept';
        const hasCC = existing.participants.some((p) => p.role === 'CC');
        if (hasCC) {
          dataToUpdate.status_Ememo = 'Pending_cc';
          dataToUpdate.status_cc = 'InProgress';
        } else {
          dataToUpdate.status_Ememo = 'Pending_approve';
        }
      } else {
        dataToUpdate.status_Ememo = 'Pending_review';
        dataToUpdate.status_review = 'InProgress';
      }
    }

    // 2️⃣ CC
    if (status_cc === 'Accept' || status_cc === 'Approved') {
      const targetCC = findParticipant('CC', name_cc);
      const pendingCCCount = existing.participants.filter(
        (p) =>
          p.role === 'CC' &&
          p.status !== 'Accept' &&
          p.status !== 'Approved' &&
          p.id !== targetCC?.id
      ).length;

      if (pendingCCCount === 0) {
        dataToUpdate.status_Ememo = 'Pending_approve';
        dataToUpdate.status_cc = 'Accept';
      } else {
        dataToUpdate.status_Ememo = 'Pending_cc';
        dataToUpdate.status_cc = 'InProgress';
      }
    }

    // 3️⃣ APPROVER
    if (status_approve === 'Approve' || status_approve === 'Approved') {
      dataToUpdate.status_Ememo = 'Completed';
    }

    // Approver Revert - ต้อง reset status ทุกคน
    if (status_approve === 'Revert') {
      dataToUpdate.status_review = 'Pending';
      dataToUpdate.status_cc = 'Pending';
    }

    // REVERT
    const isAnyRevert =
      status_review === 'Revert' ||
      status_cc === 'Revert' ||
      status_approve === 'Revert';
    if (isAnyRevert) {
      const startDate = new Date();
      const currentSlaType = sla || existing.sla || 'Normal';
      const selectedSLA = SLA_CONFIG[currentSlaType] || SLA_CONFIG['Normal'];
      const finalDueDate = addWorkingDays(startDate, selectedSLA.total);
      dataToUpdate.due_date = finalDueDate;
      dataToUpdate.current_step_due_date = finalDueDate;
      dataToUpdate.sla_days = selectedSLA.total;
      if (!dataToUpdate.sla) dataToUpdate.sla = currentSlaType;
    }

    let removeIds = [];
    if (Array.isArray(removeAttachmentIds)) {
      removeIds = removeAttachmentIds.filter(Boolean).map(String);
    } else if (typeof removeAttachmentIds === 'string') {
      removeIds = removeAttachmentIds.split(',').map((s) => s.trim());
    }

    const result = await prisma.$transaction(async (tx) => {
      // 1. Update Participant Status
      // ✅ ถ้า Reviewer คนใดคนหนึ่งกด Revert -> Reset ทุกคนใน Role Reviewer ให้เป็น Pending
      if (status_review === 'Revert' && name_review) {
        // Reset ALL Reviewers to Pending first
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Reviewer' },
          data: { status: 'Pending', notify: 1, remark: null, actionDate: null },
        });
        // Then mark the person who clicked Revert
        await tx.memoParticipant.updateMany({
          where: {
            memoId: id,
            role: 'Reviewer',
            OR: [{ userId: userID_Flow || undefined }, { name: name_review }],
          },
          data: {
            status: 'Revert',
            notify: 0,
            remark: remark_review,
            actionDate: new Date(),
          },
        });
        // ✅ Reset Requestor notify = 1 (ต้องแก้ไขเอกสาร)
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Requestor' },
          data: { notify: 1 },
        });
      } else if (status_review === 'Accept' && name_review) {
        // Accept: Update only the specific Reviewer, notify = 0
        await tx.memoParticipant.updateMany({
          where: {
            memoId: id,
            role: 'Reviewer',
            OR: [{ userId: userID_Flow || undefined }, { name: name_review }],
          },
          data: {
            status: status_review,
            notify: 0,
            remark: remark_review,
            actionDate: new Date(),
          },
        });
      }

      // ✅ ถ้า CC คนใดคนหนึ่งกด Revert -> Reset ทุกคนใน Role CC ให้เป็น Pending
      if (status_cc === 'Revert' && name_cc) {
        // Reset ALL CCs to Pending first
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'CC' },
          data: { status: 'Pending', notify: 1, remark: null, actionDate: null },
        });
        // Reset ALL Reviewers to Pending (ต้องเริ่มใหม่)
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Reviewer' },
          data: { status: 'Pending', notify: 1, remark: null, actionDate: null },
        });
        // Then mark the person who clicked Revert
        await tx.memoParticipant.updateMany({
          where: {
            memoId: id,
            role: 'CC',
            OR: [{ userId: userID_Flow || undefined }, { name: name_cc }],
          },
          data: {
            status: 'Revert',
            notify: 0,
            remark: remark_cc,
            actionDate: new Date(),
          },
        });
        // ✅ Reset Requestor notify = 1 (ต้องแก้ไขเอกสาร)
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Requestor' },
          data: { notify: 1 },
        });
      } else if (status_cc === 'Accept' && name_cc) {
        // Accept: Update only the specific CC, notify = 0
        await tx.memoParticipant.updateMany({
          where: {
            memoId: id,
            role: 'CC',
            OR: [{ userId: userID_Flow || undefined }, { name: name_cc }],
          },
          data: {
            status: status_cc,
            notify: 0,
            remark: remark_cc,
            actionDate: new Date(),
          },
        });
      }

      // ✅ APPROVER Accept/Approve → notify = 0
      if ((status_approve === 'Approve' || status_approve === 'Approved') && name_approve) {
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Approver' },
          data: {
            status: status_approve,
            notify: 0,
            remark: remark_approve,
            actionDate: new Date(),
          },
        });
      }

      // ✅ APPROVER Revert → reset notify ทุกคน
      if (status_approve === 'Revert' && name_approve) {
        // Reset ทุกคนให้เป็น Pending และ notify = 1
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: { in: ['Reviewer', 'CC', 'Approver'] } },
          data: { status: 'Pending', notify: 1, remark: null, actionDate: null },
        });
        // Mark Approver ที่กด Revert
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Approver' },
          data: {
            status: 'Revert',
            notify: 0,
            remark: remark_approve,
            actionDate: new Date(),
          },
        });
        // Reset Requestor notify = 1
        await tx.memoParticipant.updateMany({
          where: { memoId: id, role: 'Requestor' },
          data: { notify: 1 },
        });
      }

      // =========================================================
      // ✅ SYNC PARTICIPANTS (CC/REVIEW) เมื่อ Edit Form
      // ⚠️ ข้ามการ SYNC ถ้าเป็น Revert action (เพราะ Revert ต้องคง notify = 1)
      // =========================================================
      const isRevertAction =
        status_review === 'Revert' ||
        status_cc === 'Revert' ||
        status_approve === 'Revert';

      const parsedCcList = isRevertAction ? null : safeJsonParse(ccText, null);
      const parsedReviewList = isRevertAction ? null : safeJsonParse(reviewText, null);

      // ✅ Sync CC List
      if (parsedCcList !== null && Array.isArray(parsedCcList)) {
        // ลบ CC เดิมทั้งหมด
        await tx.memoParticipant.deleteMany({
          where: { memoId: id, role: 'CC' },
        });
        // เพิ่ม CC ใหม่
        if (parsedCcList.length > 0) {
          await tx.memoParticipant.createMany({
            data: parsedCcList.map((p, idx) => ({
              memoId: id,
              role: 'CC',
              name: p.name || p.name_en || '',
              email: p.email || '',
              position: p.position || '',
              userId: p.userID_Flow || p.userId || '',
              shortName: p.shortName || '', // ✅ เพิ่ม shortName
              seq: idx + 1,
              status: 'Pending',
              notify: 0, // ✅ Default 0
            })),
          });
        }
      }

      // ✅ Sync Review List
      if (parsedReviewList !== null && Array.isArray(parsedReviewList)) {
        // ลบ Reviewer เดิมทั้งหมด
        await tx.memoParticipant.deleteMany({
          where: { memoId: id, role: 'Reviewer' },
        });
        // เพิ่ม Reviewer ใหม่
        if (parsedReviewList.length > 0) {
          await tx.memoParticipant.createMany({
            data: parsedReviewList.map((p, idx) => ({
              memoId: id,
              role: 'Reviewer',
              name: p.name || p.name_en || '',
              email: p.email || '',
              position: p.position || '',
              userId: p.userID_Flow || p.userId || '',
              shortName: p.shortName || '', // ✅ เพิ่ม shortName
              seq: idx + 1,
              status: 'Pending',
              notify: 0, // ✅ Default 0
            })),
          });
        }
      }

      // ✅ Sync Approver (toText) - ข้ามถ้าเป็น Revert
      if (toText !== undefined && !isRevertAction) {
        // ลบ Approver เดิมทั้งหมด
        await tx.memoParticipant.deleteMany({
          where: { memoId: id, role: 'Approver' },
        });
        // เพิ่ม Approver ใหม่
        const approverData = parseToText(toText);
        if (approverData) {
          await tx.memoParticipant.create({
            data: {
              memoId: id,
              role: 'Approver',
              name: approverData.name || '',
              email: approverData.email || '',
              position: approverData.position || '',
              userId: approverData.userId || '',
              shortName: approverData.shortName || '', // ✅ เพิ่ม shortName
              seq: 1,
              status: 'Pending',
              notify: 0, // ✅ Default 0
            },
          });
        }
      }

      // ✅ Sync Requestor (fromText) - ข้ามถ้าเป็น Revert
      if (fromText !== undefined && !isRevertAction) {
        // ลบ Requestor เดิมทั้งหมด
        await tx.memoParticipant.deleteMany({
          where: { memoId: id, role: 'Requestor' },
        });
        // เพิ่ม Requestor ใหม่
        const requestorData = parseFromText(fromText);
        if (requestorData) {
          await tx.memoParticipant.create({
            data: {
              memoId: id,
              role: 'Requestor',
              name: requestorData.name || '',
              email: requestorData.email || '',
              position: requestorData.position || '',
              userId: requestorData.userId || '',
              shortName: requestorData.shortName || '', // ✅ เพิ่ม shortName
              seq: 1,
              status: 'Pending',
              notify: 0, // ✅ Default 0
            },
          });
        }
      }

      // 2. Update Memo
      const updatedMemo = await tx.memo.update({
        where: { id },
        data: dataToUpdate,
        include: { participants: true },
      });


      // 3. Files
      if (removeIds.length) {
        await tx.memoAttachment.deleteMany({
          where: {
            id: { in: removeIds },
            reffileId: existing.reffileId,
            isLog: false,
          },
        });
      }
      if (Array.isArray(req.files) && req.files.length > 0) {
        await Promise.all(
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

      // 4. Create Log (Convert participants back to JSON for snapshot)
      const logReviewJson = updatedMemo.participants.filter(
        (p) => p.role === 'Reviewer'
      );
      const logCCJson = updatedMemo.participants.filter((p) => p.role === 'CC');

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

          reviewText: JSON.stringify(logReviewJson),
          ccText: JSON.stringify(logCCJson),

          reText: updatedMemo.reText,
          id_card: updatedMemo.id_card,
          flash_type: updatedMemo.flash_type,
          refDocument: updatedMemo.refDocument,
          extraData: updatedMemo.extraData,
          status_Ememo: updatedMemo.status_Ememo,
          relation_userID: updatedMemo.relation_userID,

          status_review: updatedMemo.status_review,
          name_review: name_review || updatedMemo.name_review,
          status_cc: updatedMemo.status_cc,
          name_cc: name_cc || updatedMemo.name_cc,
          status_approve: status_approve || updatedMemo.status_approve,
          name_approve: name_approve || updatedMemo.name_approve,

          typesent: updatedMemo.typesent,
          remark_user: remark_user || updatedMemo.remark_user,
          remark_approve: remark_approve || updatedMemo.remark_approve,
          remark_cc: remark_cc || updatedMemo.remark_cc,
          remark_review: remark_review || updatedMemo.remark_review,
          createdBy: userID,
        },
      });

      // Log Files
      const currentMemoFiles = await tx.memoAttachment.findMany({
        where: { reffileId: existing.reffileId, isLog: false },
      });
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

      return { memo: updatedMemo, log: memoLog };
    });

    notifyMemoParticipants(result.memo, req.body);
    if (global.io) {
      global.io.emit('server-update-memo', {
        action: 'update',
        memoId: id,
        msg: 'Data updated',
        status: result.memo.status_Ememo,
      });
    }

    res.json({ status: true, msg: 'Update Memo success', data: result });
  } catch (err) {
    console.error('UpdateEmemoID Error:', err);
    res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 5. Update Type Sent (Send Draft)
// =========================================================
module.exports.UpdateTypeMemoId = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const { id } = req.params;
    const { typesent, companyCode } = req.body;

    if (!id)
      return res.status(400).json({ status: false, msg: 'id is required' });
    if (!typesent)
      return res
        .status(400)
        .json({ status: false, msg: 'typesent is required' });

    const resultData = await prisma.$transaction(async (tx) => {
      const memo0 = await tx.memo.findUnique({
        where: { id },
        include: { participants: true },
      });

      if (!memo0) throw new Error('Memo not found');

      if (typesent === 'draft') {
        await tx.memo.update({
          where: { id },
          data: { typesent: 'draft', status_Ememo: 'Draft' },
        });
      } else if (typesent === 'sent') {
        if (!companyCode)
          throw new Error("companyCode is required when 'typesent' = 'sent'");

        await assignMemoNoNowIfNeeded(tx, memo0, companyCode, {
          scope: 'month',
          maxRetries: 2,
        });

        const startDate = new Date();
        const slaKey = memo0.sla || 'Normal';
        const selectedSLA = SLA_CONFIG[slaKey] || SLA_CONFIG['Normal'];
        const finalDueDate = addWorkingDays(startDate, selectedSLA.total);

        // ✅ Check Flow from Participants Table
        const hasReviewers = memo0.participants.some(
          (p) => p.role === 'Reviewer'
        );
        const hasCC = memo0.participants.some((p) => p.role === 'CC');

        let nextStatus;
        let currentStepDueDate;
        let updateData = { typesent: 'sent' };

        if (hasReviewers) {
          nextStatus = 'Pending_review';
          currentStepDueDate = addWorkingDays(startDate, selectedSLA.review);
          updateData.status_review = 'InProgress';
        } else if (hasCC) {
          nextStatus = 'Pending_cc';
          currentStepDueDate = addWorkingDays(startDate, selectedSLA.review);
          updateData.status_cc = 'InProgress';
        } else {
          nextStatus = 'Pending_approve';
          currentStepDueDate = finalDueDate;
        }

        updateData.status_Ememo = nextStatus;
        updateData.sla_days = selectedSLA.total;
        updateData.due_date = finalDueDate;
        updateData.current_step_due_date = currentStepDueDate;

        await tx.memo.update({ where: { id }, data: updateData });

        // ✅ Update notify = 1 เมื่อส่ง memo แล้ว
        await tx.memoParticipant.updateMany({
          where: { memoId: id },
          data: { notify: 1 },
        });
      }

      // Log Logic
      const memoAfter = await tx.memo.findUnique({
        where: { id },
        include: { participants: true },
      });
      const logReview = memoAfter.participants.filter(
        (p) => p.role === 'Reviewer'
      );
      const logCC = memoAfter.participants.filter((p) => p.role === 'CC');

      const log = await tx.memoLog.create({
        data: {
          memoId: memoAfter.id,
          reffileId: memoAfter.reffileId,
          typeId: memoAfter.typeId,
          memoNo: memoAfter.memoNo,
          memoDate: memoAfter.memoDate,
          title: memoAfter.title,
          sla: memoAfter.sla,
          companyName: memoAfter.companyName,
          toText: memoAfter.toText,
          fromText: memoAfter.fromText,

          reviewText: JSON.stringify(logReview),
          ccText: JSON.stringify(logCC),

          reText: memoAfter.reText,
          id_card: memoAfter.id_card,
          refDocument: memoAfter.refDocument,
          extraData: memoAfter.extraData,
          status_Ememo: memoAfter.status_Ememo,
          typesent: memoAfter.typesent,
          relation_userID: memoAfter.relation_userID,
          createdBy: userID,
        },
      });

      return { memo: memoAfter, logId: log.id };
    });

    if (typesent === 'sent') {
      try {
        const memo = resultData.memo;
        const toEmail = getEmailFromToText(memo.toText);
        const participantEmails = getEmailsFromParticipants(memo.participants);

        const allRecipients = [toEmail, ...participantEmails].filter(Boolean);
        const uniqueRecipients = [...new Set(allRecipients)];

        if (uniqueRecipients.length > 0) {
          await sendMemoUpdateEmail(uniqueRecipients, memo);
        }
      } catch (e) {
        console.error(e);
      }
    }

    if (global.io) {
      global.io.emit('server-update-memo', {
        action: 'sent',
        memoId: id,
        msg: 'Memo sent successfully',
      });
    }

    return res.json({
      status: true,
      msg: 'Update Memo success',
      data: resultData,
    });
  } catch (err) {
    console.error('UpdateTypeMemoId Error:', err);
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 6. Delete Attachment
// =========================================================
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
        .json({ status: false, msg: 'Attachment not found' });

    await prisma.memoAttachment.delete({ where: { id: att.id } });
    if (att.path && att.path.startsWith('/files/')) {
      await safeUnlink(
        path.join(__dirname, '..', 'public', 'files', path.basename(att.path))
      );
    }

    res.json({ status: true, msg: 'Deleted', data: { id: att.id } });
  } catch (err) {
    res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 7. Get Logs
// =========================================================
module.exports.GetMemoLogs = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    if (!decoded?.userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const key = String(req.params.id || '').trim();
    if (!key)
      return res.status(400).json({ status: false, msg: 'id is required' });

    let logs = await prisma.memoLog.findMany({
      where: { reffileId: key },
      orderBy: { createdAt: 'desc' },
      include: { attachments: true },
    });
    if (logs.length) return res.json({ status: true, data: logs });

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

// =========================================================
// 8. Get Memo By User ID
// =========================================================
module.exports.GetMemoByUserIDOnly = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const memos = await prisma.memo.findMany({
      where: { createdBy: userID },
      include: { type: { select: { id: true, code: true, name: true } } },
      orderBy: { createdAt: 'desc' },
    });

    if (memos.length === 0)
      return res.json({ status: true, total: 0, data: [] });

    const reffileIds = memos.map((m) => m.reffileId);
    const files = await prisma.memoAttachment.findMany({
      where: { reffileId: { in: reffileIds }, isLog: false },
      orderBy: { uploadedAt: 'asc' },
    });
    const filesByRef = files.reduce((acc, f) => {
      (acc[f.reffileId] ||= []).push(f);
      return acc;
    }, {});

    const data = memos.map((m) => ({
      ...m,
      currentFiles: filesByRef[m.reffileId] || [],
    }));
    return res.json({ status: true, total: data.length, data });
  } catch (err) {
    return res.status(500).json({ status: false, msg: err.message });
  }
};

// =========================================================
// 9. Soft Delete Memo
// =========================================================
module.exports.deleteMemoStatus = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(401).json({ status: false, msg: 'Missing userID' });

    const { id } = req.params;
    if (!id) return res.status(400).json({ status: false, msg: 'Missing ID' });

    const result = await prisma.$transaction(async (tx) => {
      // Include participants to save state to log
      const updatedMemo = await tx.memo.update({
        where: { id: id },
        data: { status_Ememo: 'Delete' },
        include: { participants: true },
      });

      // ✅ Update notify = 0 สำหรับ participants ทั้งหมดเมื่อ delete memo
      await tx.memoParticipant.updateMany({
        where: { memoId: id },
        data: { notify: 0 },
      });

      const logReview = updatedMemo.participants.filter(
        (p) => p.role === 'Reviewer'
      );
      const logCC = updatedMemo.participants.filter((p) => p.role === 'CC');

      await tx.memoLog.create({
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

          reviewText: JSON.stringify(logReview),
          ccText: JSON.stringify(logCC),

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

    if (global.io) {
      global.io.emit('server-update-memo', {
        action: 'delete',
        memoId: id,
        msg: 'Memo deleted successfully',
      });
    }

    return res.json({
      status: true,
      message: 'ลบรายการเรียบร้อยแล้ว',
      data: result,
    });
  } catch (error) {
    return res
      .status(500)
      .json({ status: false, message: 'Server Error', error: error.message });
  }
};

// =========================================================
// Get Notify Count สำหรับ User ที่ Login
// =========================================================
module.exports.GetNotifyCount = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    const email = decoded?.email;

    if (!userID && !email) {
      return res.status(400).json({ status: false, msg: 'Missing userID or email' });
    }

    // นับจำนวน notify = 1 แยกตาม Role (CC, Reviewer, Approver)
    const baseWhere = {
      notify: 1,
      OR: [
        { userId: userID || undefined },
        { email: email || undefined },
      ],
    };

    const [ccCount, reviewerCount, approverCount] = await Promise.all([
      prisma.memoParticipant.count({
        where: { ...baseWhere, role: 'CC' },
      }),
      prisma.memoParticipant.count({
        where: { ...baseWhere, role: 'Reviewer' },
      }),
      prisma.memoParticipant.count({
        where: { ...baseWhere, role: 'Approver' },
      }),
    ]);

    return res.json({
      status: true,
      cc_count: ccCount,
      reviewer_count: reviewerCount,
      approver_count: approverCount,
      total_count: ccCount + reviewerCount + approverCount, // For backward compatibility if needed
    });
  } catch (err) {
    console.error('GetNotifyCount Error:', err);
    return res.status(500).json({ status: false, msg: err.message });
  }
};
