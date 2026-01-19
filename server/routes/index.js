const express = require('express');
const router = express.Router();
const {
  getDataFlowUserID,
  createUserinflow,
} = require('../controller/workflow');
const {
  CreateEmemo,
  GetIDEmemo,
  UpdateEmemoID,
  UpdateTypeMemoId,
  GetAllEmemo,
  GetMemoByRole,
  deleteAttachmentNow,
  GetMemoLogs,
  GetMemoByUserIDOnly,
  deleteMemoStatus,
  GetNotifyCount,
} = require('../controller/index');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ✅ ฟังก์ชันแปลงชื่อไฟล์ให้รองรับภาษาไทย
const toUTF8 = (s) => {
  try {
    return Buffer.from(s || '', 'latin1').toString('utf8');
  } catch {
    return s || '';
  }
};

// ✅ ตั้งค่า multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../public/files');
    // สร้างโฟลเดอร์ถ้ายังไม่มี
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const originalName = toUTF8(file.originalname);
    const timestamp = String(Date.now()).slice(-6); // ใช้ 6 หลักท้าย
    const ext = path.extname(originalName); // .pdf / .jpg ...
    const base = path.basename(originalName, ext); // ตัดนามสกุลออก
    const safeBase = base.replace(/[^a-zA-Z0-9ก-ฮะ-๙เแโใไ\s_-]/g, ''); // กันอักขระพิเศษ

    const finalName = `${safeBase}_${timestamp}${ext}`;
    cb(null, finalName);
  },
});
// ✅ export ตัว upload
const upload = multer({ storage });

//conctract//
router.get('/getworkflow_userid', getDataFlowUserID);

// ✅ route สร้าง memo
router.post('/create-memo', upload.array('files', 10), CreateEmemo);
router.get('/getmemo_id/:id', GetIDEmemo);
router.get('/getmemo_all', GetAllEmemo);
router.get('/getmemo_by_role', GetMemoByRole);
router.get('/getmemo_useronly', GetMemoByUserIDOnly);
router.put('/updatememo/:id', upload.array('files', 10), UpdateEmemoID);
router.put('/update_typeMemo/:id', UpdateTypeMemoId);
router.delete('/memo/:memoId/attachments/:attId', deleteAttachmentNow);

router.post('/create-user-inflow', createUserinflow);
router.put('/delete-status/:id', deleteMemoStatus);

router.get('/getlogmemo/:id', GetMemoLogs);
router.get('/getnotify_count', GetNotifyCount);

module.exports = router;
