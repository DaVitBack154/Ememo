const jwt = require('jsonwebtoken');

// 🔑 ใส่ secret key เดียวกับ Auth Service (port 5100)
// เช่น Auth ใช้ jwt.sign(payload, 'cfam-secret', {...})

function getUserFromToken(req) {
  try {
    const authHeader = req.headers['authorization'];
    if (!authHeader) {
      throw new Error('Missing Authorization header');
    }

    // แยก Bearer ออก เหลือแต่ token
    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new Error('No token provided');
    }

    // ✅ ถอดรหัส token ด้วย secret key
    // const decoded = jwt.decode(token);
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // ✅ ดึง userID จาก payload (ส่วนใหญ่จะอยู่ใน "sub")
    const userID = decoded.sub || decoded.userID || decoded.uid;
    if (!userID) {
      throw new Error('Missing userID in token payload');
    }

    // ส่งคืน payload ทั้งก้อน เช่น { sub: 'N796', exp: 1762227487 }
    return decoded;
  } catch (err) {
    console.error('Token verify failed:', err.message);
    throw new Error('Invalid or expired token');
  }
}

module.exports = { getUserFromToken };
