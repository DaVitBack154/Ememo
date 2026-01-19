const express = require('express');
const cors = require('cors');
const http = require('http'); // ✅ 1. เพิ่ม http (Native Node.js)
const { Server } = require('socket.io'); // ✅ 2. เพิ่ม Socket.io Server
require('dotenv').config();

const app = express();
const router = require('./routes/index');
const path = require('path');

app.use(cors());
app.use('/public', express.static(path.join(__dirname, 'public')));
app.use(express.json());

// ✅ 3. สร้าง HTTP Server ครอบ Express App ไว้
const server = http.createServer(app);

// ✅ 4. ตั้งค่า Socket.io และ CORS
const io = new Server(server, {
  cors: {
    origin: '*', // หรือใส่ URL ของ Frontend เช่น
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// ✅ 5. ทำให้ io เรียกใช้ได้ทุกที่ (Global)
// เพื่อให้ Controller (Update/Insert) เรียกใช้ global.io.emit() ได้เลย
global.io = io;

// (Optional) เช็คว่ามีคน Connect เข้ามาไหม
io.on('connection', (socket) => {
  // console.log('⚡ User Connected:', socket.id);

  socket.on('disconnect', () => {
    // console.log('User Disconnected:', socket.id);
  });
});

app.use(router);

const port = 2170;

// ✅ 6. เปลี่ยนจาก app.listen เป็น server.listen
server.listen(port, async () => {
  console.log('server run ...', { port });
  console.log('Socket.io is ready 🚀');
});
