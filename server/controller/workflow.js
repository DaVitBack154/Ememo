const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { getUserFromToken } = require('../Util/tokenRead');

module.exports.getDataFlowUserID = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;
    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    const rows = await prisma.workFlowUser.findMany({
      where: { userID },
      include: { flows: true }, // ✅ จะ join ด้วย userID (string) อัตโนมัติ
      orderBy: { id: 'desc' },
    });

    // ✅ Filter unique flows (User requested to remove duplicates)
    if (rows.length > 0) {
      rows.forEach((r) => {
        if (Array.isArray(r.flows)) {
          const uniqueFlows = [];
          const seen = new Set();
          r.flows.forEach((f) => {
            const key = `${f.role}-${f.email || f.name_en}`; // Key for uniqueness
            if (!seen.has(key)) {
              seen.add(key);
              uniqueFlows.push(f);
            }
          });
          r.flows = uniqueFlows;
        }
      });
    }

    return res.json({ status: true, data: rows });
  } catch (err) {
    const isAuthErr = /token|jwt|signature|expired/i.test(err.message);
    return res
      .status(isAuthErr ? 401 : 500)
      .json({ status: false, msg: err.message });
  }
};

module.exports.createUserinflow = async (req, res) => {
  try {
    const decoded = getUserFromToken(req);
    const userID = decoded?.userID;

    // รับค่าที่ส่งมาจาก Frontend เพิ่มเติม
    const { TUserName, EUserName, EmailName, Position } = req.body;

    if (!userID)
      return res.status(400).json({ status: false, msg: 'Missing userID' });

    // 1. เช็คว่ามี User นี้หรือยัง
    const existingUser = await prisma.workFlowUser.findFirst({
      where: { userID: userID },
    });

    // 2. ถ้ายังไม่มี ให้สร้างใหม่ พร้อมข้อมูลครบถ้วน
    if (!existingUser) {
      await prisma.workFlowUser.create({
        data: {
          userID: userID,
          TUserName: TUserName || null, // ถ้าไม่มีค่าส่งมา ให้เป็น null
          EUserName: EUserName || null,
          EmailName: EmailName || null,
          Position: Position || null,
          // createdAt, updatedAt จะทำงานอัตโนมัติถ้าตั้งไว้ใน schema หรือเพิ่มเองตรงนี้
        },
      });
      console.log(`✅ Inserted new user: ${userID} (${TUserName})`);
    } else {
      console.log(`ℹ️ User ${userID} exists.`);
    }

    return res.json({ status: true, msg: 'Process completed' });
  } catch (err) {
    console.error('Error createUserinflow:', err);
    const isAuthErr = /token|jwt|signature|expired/i.test(err.message);
    return res
      .status(isAuthErr ? 401 : 500)
      .json({ status: false, msg: err.message });
  }
};
