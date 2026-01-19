/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams, NavLink } from 'react-router-dom';
import {
  ChakraProvider,
  Box,
  VStack,
  HStack,
  Text,
  Spinner,
  Flex,
  Button,
} from '@chakra-ui/react';
// import { keyframes } from '@emotion/react';
import Swal from 'sweetalert2';
import { Drawer, Form, Input, Checkbox } from 'antd';
import axiosConfig from '../../utils/axiosConfig';
import { useSelector } from 'react-redux';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import 'dayjs/locale/th';
import SendButton from '../../Components/SendButton';
import { RiHome5Fill } from 'react-icons/ri';
import { MdEditSquare } from 'react-icons/md';
import { FaFile } from 'react-icons/fa6';
import { IoIosApps } from 'react-icons/io';
import { MdModeEdit } from 'react-icons/md';
import { IoIosSend } from 'react-icons/io';
import Table_History from '../Table/table_history';
import FileDocument from '../../Components/filedocument';
import { IoDocumentAttach } from 'react-icons/io5';
import { FaCircleCheck } from 'react-icons/fa6';
import { MdCancel } from 'react-icons/md';
import { FaHistory } from 'react-icons/fa';
import { FaCheck } from 'react-icons/fa';
const { TextArea } = Input;
import SLAStatusBadge from '../../Components/SLAStatusBadge'; // เช็ค path ให้ถูกนะครับ
import { IoTimeSharp } from 'react-icons/io5'; // ไอคอนนาฬิกา
dayjs.extend(utc);
dayjs.locale('th'); // เรียกใช้ภาษาไทย

// =====================================================================
// 1. Config (ต้องเท่ากับ Editor Onlineword.js เป๊ะๆ)
// =====================================================================
const mmToPx = (mm) => (mm * 96) / 25.4;
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

const PAGE_W_PX = mmToPx(A4_WIDTH_MM);
const PAGE_H_PX = mmToPx(A4_HEIGHT_MM);

// ✅ ปรับระยะขอบเป็น 25mm (ต้องเท่ากับ Editor)
const MARGIN_MM = 20;
const HEADER_MM = 56;
const FOOTER_MM = 46;

// CSS Style ที่จะบังคับให้เหมือน Editor 100%
const EDITOR_CONTENT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,700&display=swap');

  .editor-content-root {
    background-color: #fff;
    font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.4;
    width: ${PAGE_W_PX}px;
    
    /* Padding Config แบบเดียวกับ Editor */
    padding-top: calc(${mmToPx(MARGIN_MM + HEADER_MM)}px - 12px);
    padding-bottom: calc(${mmToPx(MARGIN_MM + FOOTER_MM)}px);
    padding-left: ${mmToPx(MARGIN_MM)}px;
    padding-right: ${mmToPx(MARGIN_MM)}px;

    box-sizing: border-box;
    text-align: left;
    text-justify: inter-cluster;
    word-break: break-word;
    overflow-wrap: break-word;
  }
  
  /* Reset Styles inside content */
  .editor-content-root p { margin: 0; padding: 0; margin-bottom: 0px; }
  .editor-content-root table { border-collapse: collapse; width: 100%; }
  .editor-content-root td, .editor-content-root th { border: 1px solid #000; padding: 6px; vertical-align: top; }
  .editor-content-root img { max-width: 100%; height: auto; }
`;

// ===== Responsive scaler (ตัวย่อหน้าจอ) =====
function ScaledA4({ children, pageWidth = PAGE_W_PX, sidePadding = 16 }) {
  const wrapRef = useRef(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const update = () => {
      const viewportW =
        document.documentElement?.clientWidth || window.innerWidth || pageWidth;
      let containerW = pageWidth;
      if (wrapRef.current)
        containerW = wrapRef.current.getBoundingClientRect().width || viewportW;
      const available = Math.max(
        0,
        Math.min(containerW, viewportW) - sidePadding * 2
      );
      const next = Math.min(1, available / pageWidth);
      if (Math.abs(next - scale) > 0.001) setScale(next);
    };
    update();
    const ro = new ResizeObserver(update);
    if (wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, [pageWidth, sidePadding]);
  return (
    <Box
      ref={wrapRef}
      w="100%"
      maxW="100vw"
      overflow="hidden"
      display="flex"
      justifyContent="center"
      className="scaled-wrapper-outer"
    >
      <Box
        as="span"
        className="scaled-wrapper-inner"
        display="inline-block"
        style={{
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
          width: `${pageWidth}px`,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

// ===== Watermark Component =====
const Watermark = () => {
  return (
    <Box
      position="absolute"
      top="50%"
      left="50%"
      transform="translate(-50%, -50%) rotate(-45deg)"
      fontSize="80px" // ปรับขนาดตัวหนังสือ
      fontWeight="bold"
      color="rgba(200, 200, 200, 0.35)" // สีเทาจางๆ (Opacity 0.35)
      border="8px solid rgba(200, 200, 200, 0.35)" // กรอบสีเดียวกับตัวหนังสือ
      borderRadius="20px"
      p={4}
      zIndex={2} // ให้ลอยอยู่เหนือ Content แต่น้อยกว่า Header
      pointerEvents="none" // เพื่อให้คลิกทะลุได้ ไม่บังการเลือกข้อความ
      userSelect="none" // ห้ามลากคลุมดำที่ลายน้ำ
      whiteSpace="nowrap"
    >
      DRAFT
    </Box>
  );
};

// ===== Header Component =====
// const Header = ({ memo, extra, enName }) => {
//   if (!memo) return null;
//   return (
//     <Box
//       position="absolute"
//       // top={`${mmToPx(MARGIN_MM)}px`}
//       top={`${mmToPx(10)}px`}
//       left={`${mmToPx(MARGIN_MM)}px`}
//       right={`${mmToPx(MARGIN_MM)}px`}
//       height={`${mmToPx(HEADER_MM)}px`}
//       bg="#FFFF"
//       // bg={'red'}
//       zIndex={10}
//       overflow="hidden"
//       fontFamily='"Sarabun", sans-serif'
//     >
//       <VStack
//         align="start"
//         spacing={1}
//         w="full"
//         fontFamily='"Sarabun", sans-serif'
//       >
//         <HStack
//           justify="space-between"
//           mb={2}
//           w="full"
//           fontFamily='"Sarabun", sans-serif'
//         >
//           <Text fontWeight="bold" fontSize={'20px'}>
//             INTERNAL MEMORANDUM
//           </Text>
//           {extra?.wrongCompanyID === 'CFAA' ||
//           extra?.wrongCompanyID === 'CFAM' ? (
//             <img src="/cfam.png" alt="CFAM Logo" width="100" />
//           ) : extra?.wrongCompanyID === 'RWAY' ? (
//             <img src="/rway.png" alt="" width={'120px'} />
//           ) : (
//             <img src="/chase.png" alt="" width={'120px'} />
//           )}
//         </HStack>
//         <VStack
//           align="start"
//           spacing={1}
//           fontSize={'14px'}
//           w="full"
//           lineHeight="1.3"
//           fontFamily='"Sarabun", sans-serif'
//         >
//           <Box display={'flex'} w={'100%'}>
//             <Box w={'7%'} fontFamily='"Sarabun", sans-serif'>
//               Date
//             </Box>
//             <Box w={'93%'}>
//               :&nbsp;&nbsp;
//               {memo.memoDate
//                 ? dayjs(memo.memoDate).locale('th').format('DD MMMM YYYY')
//                 : '-'}
//             </Box>
//           </Box>
//           <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
//             <Box w={'7%'}>Ref</Box>
//             <Box w={'93%'}>:&nbsp;&nbsp;{memo?.memoNo}</Box>
//           </Box>
//           {/* ส่วนแสดงผล To */}
//           <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
//             <Box w={'7%'}>To</Box>
//             <Box w={'93%'}>
//               :&nbsp;&nbsp;
//               {(() => {
//                 if (!memo.toText) return '';
//                 // 1. แยกข้อความด้วย comma (จากรูปแบบ Name,Position,Email)
//                 const parts = memo.toText.split(',');
//                 const name = parts[0] || '';
//                 const position = parts[1] || '';
//                 // 2. จัดรูปแบบเป็น: Name, (Position)
//                 return position ? `${name} (${position})` : name;
//               })()}
//             </Box>
//           </Box>
//           <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
//             <Box w={'7%'}>From</Box>
//             <Box w={'93%'}>:&nbsp;&nbsp;{enName}</Box>
//           </Box>
//           {/* ส่วนแสดงผล CC */}
//           <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
//             <Box w={'7%'}>CC</Box>
//             <Box w={'93%'}>
//               :&nbsp;&nbsp;
//               {(() => {
//                 if (!memo.ccText) return '-';
//                 try {
//                   // 1. แปลง JSON String กลับเป็น Array Object
//                   const list = JSON.parse(memo.ccText);
//                   // 2. วนลูปดึงเฉพาะ Name และ Position มาแสดง
//                   return list
//                     .map((item) => `${item.name} (${item.position})`)
//                     .join(', '); // คั่นแต่ละคนด้วย comma
//                 } catch (e) {
//                   console.log(e);
//                   return memo.ccText; // กรณี Error ให้แสดงค่าเดิม
//                 }
//               })()}
//             </Box>
//           </Box>
//           {/* ส่วนแสดงผล RE */}
//           <Box
//             display={'flex'}
//             mb={1}
//             w={'100%'}
//             fontFamily='"Sarabun", sans-serif'
//           >
//             <Box w={'7%'}>RE</Box>

//             {/* ปรับแก้: ใช้ display flex ซ้อนข้างใน เพื่อแยกเครื่องหมาย : กับเนื้อหา */}
//             <Box w={'93%'} display={'flex'}>
//               <Box minW={'10px'}>:</Box>{' '}
//               {/* แยก Colon ออกมา และกำหนดความกว้างให้เท่ากับวรรคตอนเดิม */}
//               <Box sx={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
//                 {memo?.reText || ''}
//               </Box>
//             </Box>
//           </Box>
//         </VStack>
//         <Box borderBottom="1px solid #e4e3e3" w="100%" mt={1} />
//       </VStack>
//     </Box>
//   );
// };
// ===== Header Component =====
const Header = ({ memo, extra, enName }) => {
  if (!memo) return null;

  // ✅ Helper: ฟังก์ชันดึงชื่อจาก Participants (ระบบใหม่)
  // ใช้สำหรับดึงชื่อคนตาม Role (CC, Approver) มาแสดง
  const getNamesByRole = (role) => {
    if (memo.participants && Array.isArray(memo.participants)) {
      const list = memo.participants.filter((p) => p.role === role);
      if (list.length > 0) {
        return list
          .map((item) => {
            const pos = item.position ? ` (${item.position})` : '';
            return `${item.name}${pos}`;
          })
          .join(', ');
      }
    }
    return null;
  };

  return (
    <Box
      position="absolute"
      top={`${mmToPx(10)}px`}
      left={`${mmToPx(MARGIN_MM)}px`}
      right={`${mmToPx(MARGIN_MM)}px`}
      height={`${mmToPx(HEADER_MM)}px`}
      bg="#FFFF"
      zIndex={10}
      overflow="hidden"
      fontFamily='"Sarabun", sans-serif'
    >
      <VStack
        align="start"
        spacing={1}
        w="full"
        fontFamily='"Sarabun", sans-serif'
      >
        <HStack
          justify="space-between"
          mb={2}
          w="full"
          fontFamily='"Sarabun", sans-serif'
        >
          <Text fontWeight="bold" fontSize={'20px'}>
            INTERNAL MEMORANDUM
          </Text>
          {/* Logo Logic */}
          {extra?.wrongCompanyID === 'CFAA' ||
          extra?.wrongCompanyID === 'CFAM' ? (
            <img src="/cfam.png" alt="CFAM Logo" width="100" />
          ) : extra?.wrongCompanyID === 'RWAY' ? (
            <img src="/rway.png" alt="" width={'120px'} />
          ) : (
            <img src="/chase.png" alt="" width={'120px'} />
          )}
        </HStack>

        <VStack
          align="start"
          spacing={1}
          fontSize={'14px'}
          w="full"
          lineHeight="1.3"
          fontFamily='"Sarabun", sans-serif'
        >
          <Box display={'flex'} w={'100%'}>
            <Box w={'7%'} fontFamily='"Sarabun", sans-serif'>
              Date
            </Box>
            <Box w={'93%'}>
              :&nbsp;&nbsp;
              {memo.memoDate
                ? dayjs(memo.memoDate).locale('th').format('DD MMMM YYYY')
                : '-'}
            </Box>
          </Box>
          <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
            <Box w={'7%'}>Ref</Box>
            <Box w={'93%'}>:&nbsp;&nbsp;{memo?.memoNo}</Box>
          </Box>

          {/* ===== ส่วนแสดงผล To ===== */}
          <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
            <Box w={'7%'}>To</Box>
            <Box w={'93%'}>
              :&nbsp;&nbsp;
              {(() => {
                // 1. ลองดึงจากระบบใหม่ (Approver ใน table participants)
                // (ถ้าอยากให้ To คือคนเซ็นอนุมัติใช้บรรทัดนี้)
                // const newTo = getNamesByRole('Approver');
                // if (newTo) return newTo;

                // 2. ใช้ Logic เดิม (Legacy String "Name,Position,Email") เป็นหลัก
                if (!memo.toText) return '';
                const parts = memo.toText.split(',');
                const name = parts[0] || '';
                const position = parts[1] || '';
                return position ? `${name} (${position})` : name;
              })()}
            </Box>
          </Box>

          <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
            <Box w={'7%'}>From</Box>
            <Box w={'93%'}>:&nbsp;&nbsp;{enName}</Box>
          </Box>

          {/* ===== ส่วนแสดงผล CC ===== */}
          <Box display={'flex'} w={'100%'} fontFamily='"Sarabun", sans-serif'>
            <Box w={'7%'}>CC</Box>
            <Box w={'93%'}>
              :&nbsp;&nbsp;
              {(() => {
                // 1. ✅ ลองดึงจากระบบใหม่ก่อน (Table MemoParticipant)
                const newCC = getNamesByRole('CC');
                if (newCC) return newCC;

                // 2. ถ้าไม่มีในระบบใหม่ ให้ลอง Fallback ไปใช้ระบบเก่า (JSON String)
                if (!memo.ccText) return '-';
                try {
                  const list = JSON.parse(memo.ccText);
                  if (Array.isArray(list) && list.length > 0) {
                    return list
                      .map((item) => `${item.name} (${item.position})`)
                      .join(', ');
                  }
                  return '-';
                } catch (e) {
                  console.log(e);
                  return memo.ccText; // กรณีเป็น text ธรรมดา
                }
              })()}
            </Box>
          </Box>

          {/* ===== ส่วนแสดงผล RE ===== */}
          <Box
            display={'flex'}
            mb={1}
            w={'100%'}
            fontFamily='"Sarabun", sans-serif'
          >
            <Box w={'7%'}>RE</Box>
            <Box w={'93%'} display={'flex'}>
              <Box minW={'10px'}>:</Box>{' '}
              <Box sx={{ wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                {memo?.reText || ''}
              </Box>
            </Box>
          </Box>
        </VStack>
        <Box borderBottom="1px solid #e4e3e3" w="100%" mt={1} />
      </VStack>
    </Box>
  );
};

// ===== Footer Component =====
// const Footer = ({ page, count, memo, enName }) => {
//   return (
//     <Box
//       position="absolute"
//       // bottom={`${mmToPx(MARGIN_MM)}px`}
//       bottom={`${mmToPx(10)}px`}
//       left={`${mmToPx(MARGIN_MM)}px`}
//       right={`${mmToPx(MARGIN_MM)}px`}
//       height={`${mmToPx(FOOTER_MM)}px`}
//       bg="#FFF"
//       // bg={'green'}
//       zIndex={10}
//       display="flex"
//       flexDirection="column"
//       justifyContent="flex-end"
//       overflow="hidden"
//       fontFamily='"Sarabun", sans-serif'
//     >
//       <VStack
//         align="stretch"
//         spacing={3}
//         w="full"
//         fontFamily='"Sarabun", sans-serif'
//       >
//         <Box w="full" fontFamily="THSarabunNew, sans-serif" fontSize={'14px'}>
//           <Box>
//             &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;จึงเรียนมาเพื่อพิจารณาอนุมัติ
//           </Box>
//           <br />
//           <HStack
//             align="start"
//             justify="space-between"
//             w="full"
//             px={4}
//             mt={2}
//             fontFamily='"Sarabun", sans-serif'
//           >
//             <VStack w="45%" align="center">
//               {/* ✅ ส่วนที่เป็นลายเซ็น (ปรับแก้ตรงนี้) */}
//               <Box
//                 lineHeight="0.8"
//                 mb="2px"
//                 fontFamily="'Freestyle Script', cursive"
//                 fontSize="30px"
//                 fontWeight="normal"
//               >
//                 {enName}
//               </Box>
//               <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
//               <Box lineHeight="1.1" mt="2px" fontFamily='"Sarabun", sans-serif'>
//                 ({enName})
//               </Box>
//               <Box lineHeight="1.1" fontFamily='"Sarabun", sans-serif'>
//                 ผู้เตรียมและนำเสนอ
//               </Box>
//             </VStack>
//             <VStack w="45%" align="center" fontFamily='"Sarabun", sans-serif'>
//               {/* <Text lineHeight="1" mb="1px" fontFamily='"Sarabun", sans-serif'>
//                 {memo?.status_approve == 'Approve' ? (
//                   <Box>(review)</Box>
//                 ) : (
//                   <Box>&nbsp;</Box>
//                 )}
//               </Text> */}
//               {/* ✅ ส่วนที่เป็นลายเซ็น (ปรับแก้ตรงนี้) */}
//               <Box
//                 lineHeight="0.8"
//                 mb="2px"
//                 fontFamily="'Freestyle Script', cursive"
//                 fontSize="30px"
//                 fontWeight="normal"
//               >
//                 {memo?.status_approve == 'Approve' ? (
//                   <Box>review</Box>
//                 ) : (
//                   <Box>&nbsp;</Box>
//                 )}
//               </Box>
//               <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
//               <Text
//                 lineHeight="1.1"
//                 mt="2px"
//                 fontFamily='"Sarabun", sans-serif'
//               >
//                 <Box>(review)</Box>
//               </Text>
//               <Text lineHeight="1.1" fontFamily='"Sarabun", sans-serif'>
//                 ผู้ตรวจทาน
//               </Text>
//             </VStack>
//             <VStack w="45%" align="center" fontFamily='"Sarabun", sans-serif'>
//               {/* <Text lineHeight="1" mb="1px">
//                 {memo?.status_approve == 'Approve' ? (
//                   <Box>(approver)</Box>
//                 ) : (
//                   <Box>&nbsp;</Box>
//                 )}
//               </Text> */}
//               {/* ✅ ส่วนที่เป็นลายเซ็น (ปรับแก้ตรงนี้) */}
//               <Box
//                 lineHeight="0.8"
//                 mb="2px"
//                 fontFamily="'Freestyle Script', cursive"
//                 fontSize="30px"
//                 fontWeight="normal"
//               >
//                 {memo?.status_approve == 'Approve' ? (
//                   <Box>approver</Box>
//                 ) : (
//                   <Box>&nbsp;</Box>
//                 )}
//               </Box>
//               <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
//               <Text lineHeight="1.1" mt="2px">
//                 <Box>(approver)</Box>
//               </Text>
//               <Text lineHeight="1.1" fontFamily='"Sarabun", sans-serif'>
//                 ผู้อนุมัติ
//               </Text>
//             </VStack>
//           </HStack>
//           <Box
//             w="full"
//             textAlign="right"
//             pr={2}
//             pb={1}
//             mt={2}
//             className="no-print"
//           >
//             <Text fontSize="xs" color="gray.500">
//               หน้า {page} / {count}
//             </Text>
//           </Box>
//         </Box>
//       </VStack>
//     </Box>
//   );
// };
// ===== Footer Component (Auto Hide Reviewer) =====
const Footer = ({ page, count, memo, enName }) => {
  // 1. ดึง Reviewers จาก Participants (ระบบใหม่)
  let reviewers = [];
  if (memo?.participants && Array.isArray(memo.participants)) {
    reviewers = memo.participants
      .filter((p) => p.role === 'Reviewer')
      .sort((a, b) => (a.seq || 0) - (b.seq || 0));
  }

  // 2. เช็คว่าเป็นระบบเก่าหรือไม่ (Legacy)
  // คือไม่มี participants แต่มี field name_review หรือ reviewText เดิมอยู่
  const isLegacy = !memo?.participants || memo.participants.length === 0;

  // 3. ✅ สร้างตัวแปรเช็คว่า "ต้องแสดงช่อง Review ไหม"
  const hasReviewer =
    reviewers.length > 0 || // ระบบใหม่: มีคนใน list
    (isLegacy && memo?.name_review); // ระบบเก่า: มีชื่อ Reviewer

  // 4. ดึงข้อมูล Approver
  let approverName = memo?.name_approve;
  let isApproved =
    memo?.status_approve === 'Approve' || memo?.status_Ememo === 'Completed';

  return (
    <Box
      position="absolute"
      bottom={`${mmToPx(10)}px`}
      left={`${mmToPx(MARGIN_MM)}px`}
      right={`${mmToPx(MARGIN_MM)}px`}
      height={`${mmToPx(FOOTER_MM)}px`}
      bg="#FFF"
      zIndex={10}
      display="flex"
      flexDirection="column"
      justifyContent="flex-end"
      overflow="hidden"
      fontFamily='"Sarabun", sans-serif'
    >
      <VStack
        align="stretch"
        spacing={3}
        w="full"
        fontFamily='"Sarabun", sans-serif'
      >
        <Box w="full" fontFamily="THSarabunNew, sans-serif" fontSize={'14px'}>
          <Box>
            &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;จึงเรียนมาเพื่อพิจารณาอนุมัติ
          </Box>
          <br />

          <Flex
            align="start"
            justify="space-between"
            w="full"
            px={2}
            mt={2}
            fontFamily='"Sarabun", sans-serif'
            wrap="wrap"
            gap={4}
          >
            {/* 1. ผู้เตรียม (Preparer) - ซ้ายสุดเสมอ */}
            <VStack w="30%" align="center" minW="150px">
              <Box
                lineHeight="0.8"
                mb="2px"
                fontFamily="'Freestyle Script', cursive"
                fontSize="30px"
                fontWeight="normal"
              >
                {enName}
              </Box>
              <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
              <Box lineHeight="1.1" mt="2px" fontSize="12px">
                ({enName})
              </Box>
              <Box lineHeight="1.1" fontSize="12px">
                ผู้เตรียมและนำเสนอ
              </Box>
            </VStack>

            {/* 2. Reviewers (แสดงเฉพาะเมื่อมี Reviewer เท่านั้น) */}
            {hasReviewer && (
              <>
                {isLegacy ? (
                  // --- Legacy Mode (โชว์คนเดียว) ---
                  <VStack w="30%" align="center" minW="150px">
                    <Box
                      lineHeight="0.8"
                      mb="2px"
                      fontFamily="'Freestyle Script', cursive"
                      fontSize="30px"
                      fontWeight="normal"
                    >
                      {memo?.status_review === 'Completed' ||
                      memo?.status_approve === 'Approve' ||
                      memo?.status_Ememo === 'Completed' ? (
                        memo.name_review || 'Signed'
                      ) : (
                        <Box>&nbsp;</Box>
                      )}
                    </Box>
                    <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
                    <Box lineHeight="1.1" mt="2px" fontSize="12px">
                      ({memo?.name_review || 'Reviewer'})
                    </Box>
                    <Box lineHeight="1.1" fontSize="12px">
                      ผู้ตรวจทาน
                    </Box>
                  </VStack>
                ) : (
                  // --- New Mode (Loop Reviewers) ---
                  reviewers.map((rev, index) => (
                    <VStack key={index} w="30%" align="center" minW="150px">
                      <Box
                        lineHeight="0.8"
                        mb="2px"
                        fontFamily="'Freestyle Script', cursive"
                        fontSize="30px"
                        fontWeight="normal"
                        color={
                          rev.status === 'Accept' || rev.status === 'Approved'
                            ? 'black'
                            : 'transparent'
                        }
                      >
                        {rev.status === 'Accept' || rev.status === 'Approved'
                          ? rev.name || 'Signed'
                          : 'Pending'}
                      </Box>
                      <Box
                        borderTop="1px solid #000"
                        w="80%"
                        mx="auto"
                        mt={1}
                      />
                      <Box lineHeight="1.1" mt="2px" fontSize="12px">
                        ({rev.name})
                      </Box>
                      <Box lineHeight="1.1" fontSize="12px">
                        {rev.position || 'ผู้ตรวจทาน'}
                      </Box>
                    </VStack>
                  ))
                )}
              </>
            )}

            {/* 3. Approver (ขวาสุดเสมอ) */}
            <VStack w="30%" align="center" minW="150px">
              <Box
                lineHeight="0.8"
                mb="2px"
                fontFamily="'Freestyle Script', cursive"
                fontSize="30px"
                fontWeight="normal"
              >
                {isApproved ? approverName || 'Signed' : <Box>&nbsp;</Box>}
              </Box>
              <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
              <Box lineHeight="1.1" mt="2px" fontSize="12px">
                ({memo?.name_approve || 'Approver'})
              </Box>
              <Box lineHeight="1.1" fontSize="12px">
                ผู้อนุมัติ
              </Box>
            </VStack>
          </Flex>

          <Box
            w="full"
            textAlign="right"
            pr={2}
            pb={1}
            mt={2}
            className="no-print"
          >
            <Text fontSize="xs" color="gray.500">
              หน้า {page} / {count}
            </Text>
          </Box>
        </Box>
      </VStack>
    </Box>
  );
};

// ===== WordDoc Logic ใหม่ (Slicing Mode) =====
function WordDoc({ htmlContent, memo, extra, enName, thName }) {
  const measureRef = useRef(null);

  // 1. ดึง totalPages มาจาก extra (ถ้าไม่มีให้เป็น 0 เพื่อรอคำนวณ)
  const dbTotalPages = extra?.totalPages ? parseInt(extra.totalPages, 10) : 0;
  const [totalPages, setTotalPages] = useState(dbTotalPages || 1);

  // คำนวณความสูงกรณีไม่มี totalPages มาจาก DB
  useEffect(() => {
    if (dbTotalPages > 0) {
      setTotalPages(dbTotalPages);
      return;
    }

    if (measureRef.current) {
      const contentHeight = measureRef.current.scrollHeight;
      const adjustedHeight = contentHeight - 5;
      let pages = Math.ceil(adjustedHeight / PAGE_H_PX);
      if (pages < 1) pages = 1;
      setTotalPages(pages);
    }
  }, [htmlContent, dbTotalPages]);

  const HeaderComponent = <Header memo={memo} extra={extra} enName={enName} />;

  // ✅ เพิ่ม Logic เช็คสถานะตรงนี้ครับ
  // เงื่อนไข: status_Ememo เป็น null/undefined หรือ เป็น 'draft' (รวมถึง 'Draft' ตัวใหญ่เผื่อไว้)
  const showWatermark =
    !memo?.status_Ememo ||
    memo?.status_Ememo === 'draft' ||
    memo?.status_Ememo === 'Draft'; // เผื่อ Database เก็บ D ตัวใหญ่

  return (
    <>
      <style>{EDITOR_CONTENT_CSS}</style>

      {/* Container สำหรับ Render หน้าทั้งหมด */}
      <VStack spacing={8} align="stretch" className="print-container">
        {Array.from({ length: totalPages }).map((_, i) => (
          <ScaledA4 key={i} pageWidth={PAGE_W_PX}>
            <Box
              className="page"
              w={`${PAGE_W_PX}px`}
              h={`${PAGE_H_PX}px`}
              bg="white"
              boxShadow="md"
              position="relative"
              overflow="hidden"
            >
              {/* ✅ แปะ Watermark ลงไปในหน้านั้นๆ ถ้าเงื่อนไขเป็นจริง */}
              {showWatermark && <Watermark />}

              {/* 1. Header (Fixed Position) */}
              {HeaderComponent}

              {/* 2. Content Area (Visual Slice) */}
              <Box
                position="absolute"
                top={0}
                left={0}
                width="100%"
                height="100%"
                zIndex={1}
              >
                <Box
                  transform={`translateY(-${i * PAGE_H_PX}px)`}
                  className="editor-content-root"
                  dangerouslySetInnerHTML={{ __html: htmlContent }}
                />
              </Box>

              {/* 3. Footer (Fixed Position) */}
              <Footer
                page={i + 1}
                count={totalPages}
                memo={memo}
                thName={thName}
                enName={enName}
              />
            </Box>
          </ScaledA4>
        ))}
      </VStack>

      {/* Hidden Measure Box: แสดงเฉพาะเมื่อไม่มีค่า totalPages จาก DB */}
      {dbTotalPages === 0 && (
        <Box
          position="fixed"
          visibility="hidden"
          zIndex={-1}
          left={-9999}
          top={-9999}
        >
          <div
            ref={measureRef}
            className="editor-content-root"
            dangerouslySetInnerHTML={{ __html: htmlContent }}
          />
        </Box>
      )}
    </>
  );
}

// ===== Main Component =====
export default function Preview_Freefrom() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { state } = useLocation();
  const [memo, setMemo] = useState(state?.memo || null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const account = useSelector((state) => state.account);
  let role = account?.profile?.Role || '';
  const [form] = Form.useForm();
  const [openhistoryDocument, setOpenhistoryDocument] = useState(false);
  const [openfrom, setOpenfrom] = useState(false);
  const [openfile, setOpenfile] = useState(false);
  const [ccactionbtn, setccactionbtn] = useState('');
  const [reviewactionbtn, setreviewactionbtn] = useState('');
  const [approveactionbtn, setapproveactionbtn] = useState('');
  const [userbtn, setuserbtn] = useState('');

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const { data } = await axiosConfig.get(`/getmemo_id/${id}`);
        if (data?.status) setMemo(data.data);
      } catch (err) {
        console.error('fetch error', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  const fromText = memo?.fromText || '';
  const [enName = '', thName = ''] = fromText.split(',');

  function toExtraObject(extraData) {
    if (!extraData) return {};
    let v = extraData;
    try {
      if (typeof v === 'string') v = JSON.parse(v);
      if (typeof v === 'string') v = JSON.parse(v);
    } catch (e) {
      console.log(e);
      return {};
    }
    return v && typeof v === 'object' ? v : {};
  }

  const extra = useMemo(
    () => toExtraObject(memo?.extraData),
    [memo?.extraData]
  );

  const htmlContent = extra?.detail ?? '-';

  if (loading || !memo) {
    return (
      <Box textAlign="center" py={20}>
        <Spinner size="xl" />
        <Text mt={3}>กำลังโหลดข้อมูล...</Text>
      </Box>
    );
  }

  const printCss = `
    @page { size: A4 portrait; margin: 0; }
    @media print {
      html, body { height: auto !important; overflow: visible !important; margin: 0 !important; padding: 0 !important; }
      body * { visibility: hidden; }
      .print-container, .print-container * { visibility: visible; }
      .print-container { 
        position: absolute !important; 
        left: 0 !important; 
        top: 0 !important; 
        width: 100% !important; 
        margin: 0 !important; 
        padding: 0 !important; 
        display: block !important; 
      }
      .print-container .scaled-wrapper-outer, 
      .print-container .scaled-wrapper-inner { 
        position: relative !important; 
        display: block !important; 
        width: auto !important; 
        height: auto !important; 
        transform: none !important; 
        margin: 0 !important; 
        padding: 0 !important; 
        overflow: hidden !important;
        flex: none !important; 
      }
      .print-container .page { 
        width: 210mm !important; 
        height: 297mm !important; 
        margin: 0 auto !important; 
        box-shadow: none !important; 
        border: none !important; 
        border-radius: 0 !important; 
        background: white !important; 
        page-break-after: always !important; 
        break-after: page !important; 
        overflow: hidden !important; 
        position: relative !important; 
      }
      .print-container > div:last-child .page { 
        page-break-after: auto !important; 
        break-after: auto !important; 
      }
      .no-print { display: none !important; }
    }
  `;

  const showDrawerHistory = () => {
    setOpenhistoryDocument(true);
  };
  const openFromDrawer = () => {
    setOpenfrom(true);
  };

  const openFileDrawer = () => {
    setOpenfile(true);
  };
  const onClose = () => {
    setOpenhistoryDocument(false);
    setOpenfrom(false);
    setOpenfile(false);
  };

  //ถ้าคลิกปุ่ม Draft จะอัพเดท statusเป็น draft ไม่ได้เลข
  const handleDraft = async () => {
    try {
      setSubmitting(true); // 🟡 ปิดปุ่มระหว่างทำงาน

      const result = await Swal.fire({
        title: 'ยืนยันการบันทึกเป็น Draft?',
        text: 'คุณต้องการบันทึกเมโมฉบับนี้เป็นฉบับร่างหรือไม่',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#103533',
        cancelButtonColor: '#dc2626',
        allowOutsideClick: false, // ❌ ห้ามคลิกข้างนอก
        allowEscapeKey: false, // ❌ ห้าม ESC
        allowEnterKey: false, // ❌ ห้าม Enter กดยืนยัน
      });

      // ❌ ถ้าไม่กดยืนยัน ให้เปิดปุ่มกลับ แล้ว return ออก
      if (!result.isConfirmed) {
        setSubmitting(false);
        return;
      }

      const res = await axiosConfig.put(`/update_typeMemo/${id}`, {
        typesent: 'draft',
      });

      if (res.data?.status) {
        await Swal.fire({
          icon: 'success',
          text: 'บันทึกเมโมเป็น Draft เรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false,
        });
        navigate('/homepage');
      } else {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: res.data?.msg || 'ไม่สามารถบันทึก Draft ได้',
        });
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: err.response?.data?.msg || err.message,
      });
    } finally {
      // ✅ เปิดปุ่มกลับไม่ว่าจะสำเร็จหรือ error
      setSubmitting(false);
    }
  };

  //ถ้าคลิกปุ่ม Sent จะอัพเดท statusเป็น Pending_review และได้เลข Run
  const handleSentFlow = async () => {
    // ป้องกันการกดซ้ำตั้งแต่เริ่ม
    if (submitting) return;

    // ✅ 1. เตรียมข้อมูล
    let companyCodeToSend = memo?.companyName;
    if (companyCodeToSend === 'CFAA') {
      companyCodeToSend = 'CFAM';
    }

    if (!companyCodeToSend) {
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาเลือกบริษัท',
        text: 'ไม่พบข้อมูลบริษัท (Company Code)',
      });
      return;
    }

    // ✅ 2. แสดง Popup ยืนยัน
    Swal.fire({
      title: 'ยืนยันการส่งเพื่อขออนุมัติ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันส่ง',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0E4A4F',
      cancelButtonColor: '#dc2626',
    }).then(async (result) => {
      if (!result.isConfirmed) return;

      // ⭐ เริ่มกระบวนการ Loading ⭐
      setSubmitting(true); // ล็อคปุ่มทันที

      // แสดง Popup Loading ค้างไว้ ระหว่างรอ API
      Swal.fire({
        title: 'กำลังดำเนินการ...',
        text: 'กรุณารอสักครู่ ห้ามปิดหน้านี้',
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading(); // สั่งให้ SweetAlert หมุนติ้วๆ
        },
      });

      try {
        const res = await axiosConfig.put(`/update_typeMemo/${id}`, {
          typesent: 'sent',
          companyCode: companyCodeToSend,
        });

        if (res.data?.status) {
          // Success: ทับ Popup Loading ด้วย Success
          Swal.fire({
            icon: 'success',
            text: 'ส่งเพื่ออนุมัติเรียบร้อย',
            timer: 1500,
            showConfirmButton: false,
            willClose: () => navigate('/homepage'),
          });
        } else {
          // Error Business Logic
          Swal.fire({
            icon: 'error',
            title: 'เกิดข้อผิดพลาด',
            text: res.data?.msg || 'Backend ตีกลับ',
          });
        }
      } catch (err) {
        // Error Network/Server
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: err.response?.data?.msg || err.message,
        });
      } finally {
        // ⭐ จบการทำงาน ⭐
        setSubmitting(false); // ปลดล็อคปุ่ม (เผื่อกรณี Error แล้วUserต้องกดใหม่)
      }
    });
  };

  // const handleAction = async (actionType, formValues, actionValue) => {
  //   try {
  //     setSubmitting(true);

  //     const result = await Swal.fire({
  //       title: 'ยืนยันข้อมูลถูกต้อง',
  //       text: 'ต้องการดำเนินการต่อหรือไม่?',
  //       icon: 'question',
  //       showCancelButton: true,
  //       confirmButtonText: 'ยืนยัน',
  //       cancelButtonText: 'ยกเลิก',
  //       confirmButtonColor: '#103533',
  //       cancelButtonColor: '#dc2626',
  //     });

  //     if (!result.isConfirmed) {
  //       setSubmitting(false);
  //       return;
  //     }

  //     const name = account?.profile?.EUserName || '';
  //     const payload = {};
  //     let redirectPath = '';

  //     // -----------------------------
  //     // Revew ACTION
  //     // -----------------------------
  //     if (actionType === 'review') {
  //       const status_FromReview = actionValue || formValues?.status_review;

  //       payload.status_review = status_FromReview;
  //       payload.name_review = name;

  //       if (formValues?.remark_review) {
  //         payload.remark_review = formValues.remark_review;
  //       }

  //       if (status_FromReview === 'Accept')
  //         payload.status_Ememo = 'Pending_approve';
  //       if (status_FromReview === 'Revert') payload.status_Ememo = 'Return';
  //       if (status_FromReview === 'Reject') payload.status_Ememo = 'Rejected';

  //       redirectPath = '/review';
  //     }

  //     // -----------------------------
  //     // CC ACTION
  //     // -----------------------------
  //     if (actionType === 'cc' || actionType === 'user_c_r') {
  //       const status_FromCC = actionValue || formValues?.status_cc;

  //       payload.status_cc = status_FromCC;
  //       payload.name_cc = name;

  //       if (formValues?.remark_cc) {
  //         payload.remark_cc = formValues.remark_cc;
  //       }

  //       if (status_FromCC === 'Accept')
  //         payload.status_Ememo = 'Pending_approve';
  //       if (status_FromCC === 'Revert') payload.status_Ememo = 'Return';
  //       if (status_FromCC === 'Reject') payload.status_Ememo = 'Rejected';

  //       redirectPath = '/cc';
  //     }

  //     // -----------------------------
  //     // APPROVE ACTION
  //     // -----------------------------
  //     if (actionType === 'approve') {
  //       // ดึงค่าปุ่มที่กด (Approve / Revert / Reject)
  //       const status_fromApprove = actionValue || formValues?.status_approve;

  //       payload.status_approve = status_fromApprove;
  //       payload.name_approve = name;

  //       if (formValues?.remark_approve) {
  //         payload.remark_approve = formValues.remark_approve;
  //       }

  //       if (status_fromApprove === 'Approve') {
  //         payload.status_Ememo = 'Completed';
  //       } else if (status_fromApprove === 'Revert') {
  //         payload.status_Ememo = 'Return';
  //       } else if (status_fromApprove === 'Reject') {
  //         payload.status_Ememo = 'Rejected';
  //       }

  //       redirectPath = '/approve';
  //     }

  //     // -----------------------------
  //     // User ACTION (แก้ไข Logic เช็ค Reviewer)
  //     // -----------------------------
  //     if (actionType === 'user') {
  //       const status_FromUser = actionValue; // ค่าที่ส่งมาคือ 'Editfrom'

  //       // 1. เช็คก่อนว่ามี Reviewer ไหม?
  //       let hasReviewer = false;
  //       if (memo?.reviewText) {
  //         try {
  //           const reviews = JSON.parse(memo.reviewText);
  //           // ถ้าแปลงแล้วเป็น Array และมีสมาชิกมากกว่า 0 แปลว่ามี Reviewer
  //           if (Array.isArray(reviews) && reviews.length > 0) {
  //             hasReviewer = true;
  //           }
  //         } catch (e) {
  //           console.log(e);
  //           // เผื่อเคสข้อมูลเก่าไม่ได้เป็น JSON หรือเป็น String ธรรมดา
  //           if (memo.reviewText.trim().length > 0) {
  //             hasReviewer = true;
  //           }
  //         }
  //       }

  //       // 2. กำหนดสถานะ
  //       if (status_FromUser === 'Editfrom') {
  //         // ⭐ ถ้ามีคน Review -> ส่งไป Pending_review
  //         // ⭐ ถ้าไม่มี -> ข้ามไป Pending_cc เลย
  //         payload.status_Ememo = hasReviewer ? 'Pending_review' : 'Pending_cc';
  //       } else {
  //         // กรณีสถานะอื่นๆ (ถ้ามี)
  //         payload.status_Ememo = status_FromUser;
  //       }

  //       // ใส่ Remark
  //       if (formValues?.remark_user) {
  //         payload.remark_user = formValues.remark_user;
  //       }

  //       redirectPath = '/homepage';
  //     }

  //     // -----------------------------
  //     // SEND TO API
  //     // -----------------------------
  //     const res = await axiosConfig.put(`/updatememo/${id}`, payload);

  //     if (res.data?.status) {
  //       await Swal.fire({
  //         icon: 'success',
  //         text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
  //         timer: 1500,
  //         showConfirmButton: false,
  //       });
  //       navigate(redirectPath);
  //     } else {
  //       Swal.fire({
  //         icon: 'error',
  //         title: 'เกิดข้อผิดพลาด',
  //         text: res.data?.msg || 'ไม่สามารถบันทึกได้',
  //       });
  //     }
  //   } catch (err) {
  //     Swal.fire({
  //       icon: 'error',
  //       title: 'เกิดข้อผิดพลาด',
  //       text: err.response?.data?.msg || err.message,
  //     });
  //   } finally {
  //     setSubmitting(false);
  //   }
  // };
  const handleAction = async (actionType, formValues, actionValue) => {
    try {
      setSubmitting(true);

      const result = await Swal.fire({
        title: 'ยืนยันข้อมูลถูกต้อง',
        text: 'ต้องการดำเนินการต่อหรือไม่?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#103533',
        cancelButtonColor: '#dc2626',
      });

      if (!result.isConfirmed) {
        setSubmitting(false);
        return;
      }

      // ✅ ดึงข้อมูลจาก Redux State (ตามรูปที่ส่งมา)
      // account.profile มี UserID, EUserName, EmailName
      const name = account?.profile?.EUserName || '';
      const email = account?.profile?.EmailName || ''; // ✅ เพิ่ม: ดึง Email
      const userID_Flow = account?.profile?.UserID || ''; // ✅ เพิ่ม: ดึง UserID

      const payload = {
        // ✅ ส่ง Email และ UserID ไปด้วย เพื่อให้ Backend หาตัวตนเจอใน Table Participant
        email: email,
        userID_Flow: userID_Flow,
      };

      let redirectPath = '';

      // -----------------------------
      // Revew ACTION
      // -----------------------------
      if (actionType === 'review') {
        const status_FromReview = actionValue || formValues?.status_review;

        payload.status_review = status_FromReview;
        payload.name_review = name;

        if (formValues?.remark_review) {
          payload.remark_review = formValues.remark_review;
        }

        if (status_FromReview === 'Accept')
          payload.status_Ememo = 'Pending_approve';
        if (status_FromReview === 'Revert') payload.status_Ememo = 'Return';
        if (status_FromReview === 'Reject') payload.status_Ememo = 'Rejected';

        redirectPath = '/review';
      }

      // -----------------------------
      // CC ACTION
      // -----------------------------
      if (actionType === 'cc' || actionType === 'user_c_r') {
        const status_FromCC = actionValue || formValues?.status_cc;

        payload.status_cc = status_FromCC;
        payload.name_cc = name;

        if (formValues?.remark_cc) {
          payload.remark_cc = formValues.remark_cc;
        }

        if (status_FromCC === 'Accept')
          payload.status_Ememo = 'Pending_approve';
        if (status_FromCC === 'Revert') payload.status_Ememo = 'Return';
        if (status_FromCC === 'Reject') payload.status_Ememo = 'Rejected';

        redirectPath = '/cc';
      }

      // -----------------------------
      // APPROVE ACTION
      // -----------------------------
      if (actionType === 'approve') {
        const status_fromApprove = actionValue || formValues?.status_approve;

        payload.status_approve = status_fromApprove;
        payload.name_approve = name;

        if (formValues?.remark_approve) {
          payload.remark_approve = formValues.remark_approve;
        }

        if (status_fromApprove === 'Approve') {
          payload.status_Ememo = 'Completed';
        } else if (status_fromApprove === 'Revert') {
          payload.status_Ememo = 'Return';
        } else if (status_fromApprove === 'Reject') {
          payload.status_Ememo = 'Rejected';
        }

        redirectPath = '/approve';
      }

      // -----------------------------
      // User ACTION (แก้ไข Logic เช็ค Reviewer)
      // -----------------------------
      if (actionType === 'user') {
        const status_FromUser = actionValue; // ค่าที่ส่งมาคือ 'Editfrom'

        // เช็คว่ามี Reviewer ไหม (เช็คทั้ง participants array และ legacy reviewText)
        let hasReviewer = false;

        // 1. เช็คจาก participants (ระบบใหม่)
        if (memo?.participants && Array.isArray(memo?.participants)) {
          hasReviewer = memo.participants.some((p) => p.role === 'Reviewer');
        }
        // 2. ถ้าไม่มี ให้เช็คจากระบบเก่า (เผื่อไว้)
        else if (memo?.reviewText) {
          try {
            const reviews = JSON.parse(memo.reviewText);
            if (Array.isArray(reviews) && reviews.length > 0) {
              hasReviewer = true;
            }
          } catch (e) {
            console.log(e);
            if (memo.reviewText.trim().length > 0) {
              hasReviewer = true;
            }
          }
        }

        // กำหนดสถานะ
        if (status_FromUser === 'Editfrom') {
          payload.status_Ememo = hasReviewer ? 'Pending_review' : 'Pending_cc';
        } else {
          payload.status_Ememo = status_FromUser;
        }

        // ใส่ Remark
        if (formValues?.remark_user) {
          payload.remark_user = formValues.remark_user;
        }

        redirectPath = '/homepage';
      }

      // -----------------------------
      // SEND TO API
      // -----------------------------
      const res = await axiosConfig.put(`/updatememo/${id}`, payload);

      if (res.data?.status) {
        await Swal.fire({
          icon: 'success',
          text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false,
        });
        navigate(redirectPath);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: res.data?.msg || 'ไม่สามารถบันทึกได้',
        });
      }
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: err.response?.data?.msg || err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onFinish = (values) => {
    // review flow
    if (role === 'review') {
      handleAction('review', values, reviewactionbtn); // ส่งค่า action จริงๆ
      return;
    }

    // cc flow
    if (role === 'cc' || role === 'user_c_r') {
      handleAction('cc', values, ccactionbtn); // ส่งค่า action จริงๆ
      return;
    }

    // approve flow
    if (role === 'approver') {
      handleAction('approve', values, approveactionbtn);
    }

    // user remark
    if (role === 'user') {
      handleAction('user', values, userbtn);
    }
  };

  return (
    <ChakraProvider>
      <style>{printCss}</style>
      <Box bg="#F7FAFC" minH="100vh" p={1}>
        <VStack spacing={2} align="center" mt={2}>
          {/* ===== ปุ่มหัวกระดาษ ===== */}
          <Box
            className="no-print"
            position="fixed"
            top="100px"
            left="20px"
            zIndex={999}
          >
            {/* //ปุ่ม หน้าหลัก และ ประวัติเอกสาร*/}
            {role === 'user' ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
                >
                  <Box position="relative" w="100%" mb={2}>
                    <Flex
                      bg="#0E5559"
                      color="white"
                      fontWeight="bold"
                      px={6}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                    >
                      <Box fontSize="sm">LINK</Box>
                    </Flex>
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>
                  <Box display={'flex'} justifyContent={'start'}>
                    <NavLink to="/homepage">
                      <SendButton
                        bg="#0E5559"
                        color="white"
                        icon={<RiHome5Fill size={20} />}
                        w={'100px'}
                      >
                        <Box as="span">Home</Box>
                      </SendButton>
                    </NavLink>
                  </Box>
                </Box>
              </>
            ) : role === 'cc' || role === 'review' || role === 'user_c_r' ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
                >
                  <Box position="relative" w="100%" mb={2}>
                    <Flex
                      bg="#0E5559"
                      color="white"
                      fontWeight="bold"
                      px={6}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                    >
                      <Box fontSize="sm">LINK</Box>
                    </Flex>
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>
                  <Box>
                    <NavLink to={role == 'cc' ? '/cc' : '/review'}>
                      <SendButton
                        bg="#0E4A4F"
                        color="white"
                        icon={<RiHome5Fill size={20} />}
                        w={'100px'}
                      >
                        <Box as="span">Home</Box>
                      </SendButton>
                    </NavLink>
                  </Box>
                  <Box mt={2} mr={3}>
                    {memo?.status_Ememo && (
                      <Box>
                        <SendButton
                          onClick={showDrawerHistory}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<FaHistory size={16} />}
                          w={'100px'}
                        >
                          <Box as="span">History</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
              </>
            ) : role === 'approver' ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
                >
                  <Box position="relative" w="100%" mb={2}>
                    <Flex
                      bg="#0E5559"
                      color="white"
                      fontWeight="bold"
                      px={6}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                    >
                      <Box fontSize="sm">LINK</Box>
                    </Flex>
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>
                  <Box>
                    <NavLink to="/approve">
                      <SendButton
                        bg="#0E5559"
                        color="white"
                        icon={<RiHome5Fill size={20} />}
                        w={'100px'}
                      >
                        <Box as="span">Home</Box>
                      </SendButton>
                    </NavLink>
                  </Box>
                  <Box mt={2} mr={3}>
                    {memo?.status_Ememo && (
                      <Box>
                        <SendButton
                          onClick={showDrawerHistory}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<FaHistory size={16} />}
                          w={'100px'}
                        >
                          <Box as="span">History</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
              </>
            ) : (
              <></>
            )}

            {/* ในส่วนของ user ปุ่มแก้ไขเอกสาร draft send*/}
            {role === 'user' ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
                  mt={5}
                >
                  <Box position="relative" w="100%" mb={2}>
                    <Flex
                      bg="#0E5559"
                      color="white"
                      fontWeight="bold"
                      px={6}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                    >
                      <Box mr={2}>
                        <IoIosApps size={20} />
                      </Box>
                      <Box fontSize="sm">ACTION</Box>
                    </Flex>
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>
                  <Box>
                    {memo?.status_Ememo === 'Completed' ? (
                      <>
                        <Box mt={2} mr={3}>
                          {memo?.status_Ememo && (
                            <Button
                              bg="#0E5559"
                              color="white"
                              size="sm"
                              w="130px"
                              display="flex"
                              alignItems="center"
                              justifyContent="center" // จัดให้อยู่ตรงกลาง
                              // ✅ ส่วนสำคัญ: ปรับมุมให้ด้านซ้ายตรง และด้านขวามน
                              borderTopLeftRadius="0"
                              borderBottomLeftRadius="0"
                              borderTopRightRadius="full" // หรือใช้ '20px' ถ้าอยากได้ความมนที่เฉพาะเจาะจง
                              borderBottomRightRadius="full"
                              // ✅ ปรับ Style ตอน Disabled ให้สียังสดอยู่ (เพราะใช้เป็นสถานะโชว์เฉยๆ)
                              isDisabled={true}
                              _disabled={{
                                bg: '#0E5559',
                                cursor: 'default',
                                opacity: 1, // ไม่ให้สีจางลง
                                boxShadow: 'none',
                              }}
                              _hover={{ bg: '#0E5559' }}
                            >
                              <Box
                                color={'gray.300'}
                                display="flex"
                                alignItems="center"
                              >
                                <FaCheck size={18} />
                              </Box>
                              <Box ml={2} fontSize={'small'} fontWeight="bold">
                                Completed
                              </Box>
                            </Button>
                          )}
                        </Box>
                      </>
                    ) : (
                      <>
                        {/* //ปุ่ม แก้ไขเอกสาร*/}
                        <Box mt={3}>
                          <NavLink to={`/update_form/${id}`}>
                            <SendButton
                              bg="#0E5559"
                              color="white"
                              icon={<MdModeEdit size={20} />}
                              w={'100px'}
                            >
                              <Box as="span">Edit</Box>
                            </SendButton>
                          </NavLink>
                        </Box>
                      </>
                    )}

                    {/* //ปุ่ม Draft */}
                    <Box mt={3}>
                      {!memo?.status_Ememo && (
                        <SendButton
                          onClick={handleDraft}
                          isDisabled={submitting}
                          bg="#0E5559"
                          color="white"
                          icon={<FaFile size={20} />}
                          w={'100px'}
                        >
                          <Box as="span">Draft</Box>
                        </SendButton>
                      )}
                    </Box>

                    {/* //ปุ่ม ส่งเอกสารตาม flow ไม่มีเลข*/}
                    {/* ก้อนที่ 1: ไม่มีเลข Memo */}
                    {!memo?.memoNo && (
                      <Box mt={3}>
                        <SendButton
                          onClick={handleSentFlow}
                          isDisabled={submitting}
                          bg="#0E5559"
                          color="white"
                          icon={<IoIosSend size={24} />}
                          w={'100px'}
                        >
                          {submitting ? (
                            // ✅ ถ้ากำลังโหลด ให้แสดง Spinner และคำว่า รอสักครู่...
                            <>
                              <Spinner size="sm" mr={2} />
                              <Box as="span">Sending...</Box>
                            </>
                          ) : (
                            // ✅ ถ้าปกติ ให้แสดงปุ่ม Send เดิม
                            <Box as="span">Send</Box>
                          )}
                        </SendButton>
                      </Box>
                    )}

                    {/* //ปุ่ม ส่งเอกสารอีกรอบเวลาถูก return */}
                    {/* ก้อนที่ 2: มีเลข Memo แล้ว และ สถานะถูกต้อง */}
                    {memo?.memoNo &&
                      (memo?.status_Ememo === 'Return' ||
                        memo?.status_Ememo === 'Editfrom') && (
                        // <Button
                        //   isDisabled={submitting}
                        //   bg="#0E5559"
                        //   color="white"
                        //   size={'sm'}
                        //   borderRadius="10px"
                        //   overflow="hidden"
                        //   transition="all 0.2s"
                        //   sx={{
                        //     '& span': {
                        //       display: 'block',
                        //       marginLeft: '0.3em',
                        //       transition: 'all 0.3s ease-in-out',
                        //     },
                        //     '& svg': {
                        //       display: 'block',
                        //       transformOrigin: 'center center',
                        //       transition: 'transform 0.3s ease-in-out',
                        //     },
                        //     '&:hover:not(:disabled)': {
                        //       bg: '#0E5559',
                        //       '& .svg-wrapper': {
                        //         animation: `${fly1} 0.6s ease-in-out infinite alternate`,
                        //       },
                        //       '& svg': {
                        //         // ✅ Animation หมุนและขยายไอคอน React Icon
                        //         transform:
                        //           'translateX(1.2em) rotate(45deg) scale(1.1)',
                        //       },
                        //       '& span': {
                        //         transform: 'translateX(5em)',
                        //       },
                        //     },
                        //     '&:active': {
                        //       transform: 'scale(0.95)',
                        //     },
                        //   }}
                        //   _disabled={{
                        //     bg: 'gray.300',
                        //     cursor: 'not-allowed',
                        //     opacity: 0.7,
                        //     _hover: { bg: 'gray.300' },
                        //   }}
                        //   onClick={() => {
                        //     setuserbtn('Editfrom');
                        //     openFromDrawer();
                        //   }}
                        // >
                        //   <Box className="svg-wrapper-1">
                        //     <Box className="svg-wrapper">
                        //       {/* ✅ 2. ใส่ React Icon แทน SVG เดิม */}
                        //       <IoIosSend size={24} />
                        //     </Box>
                        //   </Box>

                        //   <Box as="span">Send</Box>
                        // </Button>
                        <SendButton
                          onClick={() => {
                            setuserbtn('Editfrom');
                            openFromDrawer();
                          }}
                          isDisabled={submitting}
                          bg="#0E5559"
                          color="white"
                          icon={<IoIosSend size={24} />}
                          w={'100px'}
                        >
                          {submitting ? (
                            // ✅ ถ้ากำลังโหลด ให้แสดง Spinner และคำว่า รอสักครู่...
                            <>
                              <Spinner size="sm" mr={2} />
                              <Box as="span">Sending...</Box>
                            </>
                          ) : (
                            // ✅ ถ้าปกติ ให้แสดงปุ่ม Send เดิม
                            <Box as="span">Send</Box>
                          )}
                        </SendButton>
                      )}
                  </Box>
                </Box>
              </>
            ) : (
              <></>
            )}

            {/* //ปุ่ม action review*/}
            {role === 'review' && (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
                  mt={5}
                >
                  <Box position="relative" w="100%" mb={2}>
                    <Flex
                      bg="#0E5559"
                      color="white"
                      fontWeight="bold"
                      px={6}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                    >
                      <Box mr={2}>
                        <IoIosApps size={20} />
                      </Box>
                      <Box fontSize="sm">ACTION</Box>
                    </Flex>
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>
                  <Box>
                    {memo?.status_Ememo === 'Completed' ? (
                      <>
                        <Box mt={2} mr={3}>
                          {memo?.status_Ememo && (
                            <Button
                              bg="#0E5559"
                              color="white"
                              size="sm"
                              w="130px"
                              display="flex"
                              alignItems="center"
                              justifyContent="center" // จัดให้อยู่ตรงกลาง
                              // ✅ ส่วนสำคัญ: ปรับมุมให้ด้านซ้ายตรง และด้านขวามน
                              borderTopLeftRadius="0"
                              borderBottomLeftRadius="0"
                              borderTopRightRadius="full" // หรือใช้ '20px' ถ้าอยากได้ความมนที่เฉพาะเจาะจง
                              borderBottomRightRadius="full"
                              // ✅ ปรับ Style ตอน Disabled ให้สียังสดอยู่ (เพราะใช้เป็นสถานะโชว์เฉยๆ)
                              isDisabled={true}
                              _disabled={{
                                bg: '#0E5559',
                                cursor: 'default',
                                opacity: 1, // ไม่ให้สีจางลง
                                boxShadow: 'none',
                              }}
                              _hover={{ bg: '#0E5559' }}
                            >
                              <Box
                                color={'gray.300'}
                                display="flex"
                                alignItems="center"
                              >
                                <FaCheck size={18} />
                              </Box>
                              <Box ml={2} fontSize={'small'} fontWeight="bold">
                                Completed
                              </Box>
                            </Button>
                          )}
                        </Box>
                      </>
                    ) : (
                      <>
                        {/* Accept (no remark) */}
                        <Box mt={4}>
                          {memo?.status_Ememo && (
                            <SendButton
                              onClick={() => {
                                handleAction('review', null, 'Accept');
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<FaCircleCheck size={20} />}
                              w={'100px'}
                            >
                              <Box as="span">Accept</Box>
                            </SendButton>
                          )}
                        </Box>
                        {/* Revert (need remark) */}
                        <Box mt={4}>
                          {memo?.status_Ememo && (
                            <Box>
                              <SendButton
                                onClick={() => {
                                  setreviewactionbtn('Revert');
                                  openFromDrawer();
                                }}
                                isDisabled={submitting}
                                bg="#0E4A4F"
                                color="white"
                                icon={<MdEditSquare size={18} />}
                                w={'100px'}
                              >
                                <Box as="span">Revert</Box>
                              </SendButton>
                            </Box>
                          )}
                        </Box>
                        {/* Reject (need remark) */}
                        <Box mt={4}>
                          {memo?.status_Ememo && (
                            <Box>
                              <SendButton
                                onClick={() => {
                                  setreviewactionbtn('Reject');
                                  openFromDrawer();
                                }}
                                isDisabled={submitting}
                                bg="#0E4A4F"
                                color="white"
                                icon={<MdCancel size={20} />}
                                w={'100px'}
                              >
                                <Box as="span">Reject</Box>
                              </SendButton>
                            </Box>
                          )}
                        </Box>
                      </>
                    )}
                  </Box>
                </Box>
              </>
            )}

            {/* //ปุ่ม action cc (แก้ไขใหม่) */}
            {(role === 'cc' || role === 'user_c_r') && (
              <Box
                p={2}
                border="1px"
                borderColor="gray.300"
                borderRadius="md"
                bg="#FFF"
                mr={4}
                w={'190px'}
                mt={5}
              >
                <Box position="relative" w="100%" mb={2}>
                  <Flex
                    bg="#0E5559"
                    color="white"
                    fontWeight="bold"
                    px={6}
                    py={1}
                    w="fit-content"
                    clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                  >
                    <Box mr={2}>
                      <IoIosApps size={20} />
                    </Box>
                    <Box fontSize="sm">ACTION</Box>
                  </Flex>
                  <Box
                    position="absolute"
                    bottom="0"
                    left="0"
                    w="100%"
                    borderBottom="1px solid #E57373"
                  />
                </Box>
                <Box>
                  {(() => {
                    // 1. หาข้อมูลของ "ฉัน" ใน participants
                    const myUserID = account?.profile?.UserID;
                    const myEmail = account?.profile?.EmailName;
                    const myName = account?.profile?.EUserName;

                    let myStatus = 'Pending'; // Default

                    // เช็คจาก Participants (ระบบใหม่)
                    if (
                      memo?.participants &&
                      Array.isArray(memo.participants)
                    ) {
                      const me = memo.participants.find(
                        (p) =>
                          p.role === 'CC' &&
                          ((p.userId && p.userId === myUserID) ||
                            (p.email && p.email === myEmail) ||
                            p.name === myName)
                      );
                      if (me) myStatus = me.status;
                    }
                    // Fallback ระบบเก่า (เช็คจาก JSON String หรือ status_cc หลัก)
                    else {
                      // ถ้าไม่มี participants ให้ดู status_cc ของ Memo หลักเป็นตัวแทน (สำหรับเคส Legacy)
                      if (
                        memo?.status_cc === 'Completed' ||
                        memo?.status_Ememo === 'Completed'
                      ) {
                        myStatus = 'Accept';
                      }
                    }

                    // 2. Render ปุ่มตามสถานะ
                    if (myStatus === 'Accept' || myStatus === 'Approved') {
                      return (
                        <Box mt={2} mr={3}>
                          <Button
                            bg="#0E5559"
                            color="white"
                            size="sm"
                            w="130px"
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            borderTopLeftRadius="0"
                            borderBottomLeftRadius="0"
                            borderTopRightRadius="full"
                            borderBottomRightRadius="full"
                            isDisabled={true}
                            _disabled={{
                              bg: '#0E5559',
                              cursor: 'default',
                              opacity: 1,
                              boxShadow: 'none',
                            }}
                            _hover={{ bg: '#0E5559' }}
                          >
                            <Box
                              color={'gray.300'}
                              display="flex"
                              alignItems="center"
                            >
                              <FaCheck size={18} />
                            </Box>
                            <Box ml={2} fontSize={'small'} fontWeight="bold">
                              Completed
                            </Box>
                          </Button>
                        </Box>
                      );
                    } else {
                      // ยังไม่กด -> โชว์ปุ่ม Action
                      return (
                        <>
                          {/* Accept */}
                          <Box mt={4}>
                            <SendButton
                              onClick={() => {
                                handleAction('cc', null, 'Accept');
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<FaCircleCheck size={20} />}
                              w={'100px'}
                            >
                              <Box as="span">Accept</Box>
                            </SendButton>
                          </Box>
                          {/* Revert */}
                          <Box mt={4}>
                            <SendButton
                              onClick={() => {
                                setccactionbtn('Revert');
                                openFromDrawer();
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<MdEditSquare size={18} />}
                              w={'100px'}
                            >
                              <Box as="span">Revert</Box>
                            </SendButton>
                          </Box>
                          {/* Reject */}
                          <Box mt={4}>
                            <SendButton
                              onClick={() => {
                                setccactionbtn('Reject');
                                openFromDrawer();
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<MdCancel size={20} />}
                              w={'100px'}
                            >
                              <Box as="span">Reject</Box>
                            </SendButton>
                          </Box>
                        </>
                      );
                    }
                  })()}
                </Box>
              </Box>
            )}

            {/* //ปุ่ม action approver*/}
            {role === 'approver' && (
              <Box
                p={2}
                border="1px"
                borderColor="gray.300"
                borderRadius="md"
                bg="#FFF"
                mr={4}
                w={'190px'}
                mt={5}
              >
                <Box position="relative" w="100%" mb={2}>
                  <Flex
                    bg="#0E5559"
                    color="white"
                    fontWeight="bold"
                    px={6}
                    py={1}
                    w="fit-content"
                    clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                  >
                    <Box mr={2}>
                      <IoIosApps size={20} />
                    </Box>
                    <Box fontSize="sm">ACTION</Box>
                  </Flex>
                  <Box
                    position="absolute"
                    bottom="0"
                    left="0"
                    w="100%"
                    borderBottom="1px solid #E57373"
                  />
                </Box>
                <Box>
                  {memo?.status_Ememo === 'Completed' ? (
                    <>
                      <Box mt={2} mr={3}>
                        {memo?.status_Ememo && (
                          <Button
                            bg="#0E5559"
                            color="white"
                            size="sm"
                            w="130px"
                            display="flex"
                            alignItems="center"
                            justifyContent="center" // จัดให้อยู่ตรงกลาง
                            // ✅ ส่วนสำคัญ: ปรับมุมให้ด้านซ้ายตรง และด้านขวามน
                            borderTopLeftRadius="0"
                            borderBottomLeftRadius="0"
                            borderTopRightRadius="full" // หรือใช้ '20px' ถ้าอยากได้ความมนที่เฉพาะเจาะจง
                            borderBottomRightRadius="full"
                            // ✅ ปรับ Style ตอน Disabled ให้สียังสดอยู่ (เพราะใช้เป็นสถานะโชว์เฉยๆ)
                            isDisabled={true}
                            _disabled={{
                              bg: '#0E5559',
                              cursor: 'default',
                              opacity: 1, // ไม่ให้สีจางลง
                              boxShadow: 'none',
                            }}
                            _hover={{ bg: '#0E5559' }}
                          >
                            <Box
                              color={'gray.300'}
                              display="flex"
                              alignItems="center"
                            >
                              <FaCheck size={18} />
                            </Box>
                            <Box ml={2} fontSize={'small'} fontWeight="bold">
                              Completed
                            </Box>
                          </Button>
                        )}
                      </Box>
                    </>
                  ) : (
                    <>
                      {/* Approve (no remark) */}
                      <Box mt={2}>
                        {memo?.status_Ememo && (
                          <Box>
                            <SendButton
                              onClick={() => {
                                handleAction('approve', null, 'Approve');
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<FaCircleCheck size={18} />}
                              w={'100px'}
                            >
                              <Box as="span">Approve</Box>
                            </SendButton>
                          </Box>
                        )}
                      </Box>
                      {/* Revert (need remark) */}
                      <Box mt={2}>
                        {memo?.status_Ememo && (
                          <Box>
                            <SendButton
                              onClick={() => {
                                setapproveactionbtn('Revert');
                                openFromDrawer();
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<MdEditSquare size={18} />}
                              w={'100px'}
                            >
                              <Box as="span">Revert</Box>
                            </SendButton>
                          </Box>
                        )}
                      </Box>
                      {/* Reject (need remark) */}
                      <Box mt={2} mr={3}>
                        {memo?.status_Ememo && (
                          <Box>
                            <SendButton
                              onClick={() => {
                                setapproveactionbtn('Reject');
                                openFromDrawer();
                              }}
                              isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<MdCancel size={20} />}
                              w={'100px'}
                            >
                              <Box as="span">Reject</Box>
                            </SendButton>
                          </Box>
                        )}
                      </Box>
                    </>
                  )}
                </Box>
              </Box>
            )}

            {/* //ปุ่มเอกสารแนบ */}
            {memo.memoNo && (
              <Box
                p={2}
                border="1px"
                borderColor="gray.300"
                borderRadius="md"
                bg="#FFF"
                mr={4}
                w={'190px'}
                mt={5}
              >
                <Box position="relative" w="100%" mb={2}>
                  <Flex
                    bg="#0E5559"
                    color="white"
                    fontWeight="bold"
                    px={6}
                    py={1}
                    w="fit-content"
                    clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                  >
                    <Box fontSize="sm">Attached</Box>
                  </Flex>
                  <Box
                    position="absolute"
                    bottom="0"
                    left="0"
                    w="100%"
                    borderBottom="1px solid #E57373"
                  />
                </Box>
                <Box>
                  <Button
                    bg="#d0a766"
                    color="white"
                    _hover={{ bg: '#d0a766' }}
                    size={'sm'}
                    display={'flex'}
                    onClick={openFileDrawer}
                  >
                    <Box>
                      <IoDocumentAttach size={18} />
                    </Box>
                    <Box ml={2} fontSize={'small'}>
                      Ref/File
                    </Box>
                  </Button>
                </Box>
              </Box>
            )}
          </Box>
          {/* ===== ปุ่มหัวกระดาษ ===== */}

          {/* ===== ปุ่ม SLA ===== */}
          <Box
            position="fixed"
            top="100px"
            right="20px"
            zIndex={999}
            className="no-print"
          >
            {/* ===== กล่อง SLA TIME ===== */}
            {memo?.status_Ememo !== 'Completed' &&
              memo?.status_Ememo !== 'Rejected' &&
              memo?.current_step_due_date && (
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
                  mt={5}
                  boxShadow="md" // เพิ่มเงาหน่อยให้ดูลอยขึ้นมา
                >
                  {/* --- Header สีเขียว --- */}
                  <Box position="relative" w="100%" mb={2}>
                    <Flex
                      bg="#0E5559"
                      color="white"
                      fontWeight="bold"
                      px={6}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                      alignItems="center"
                    >
                      <Box mr={2}>
                        <IoTimeSharp size={18} />
                      </Box>
                      <Box fontSize="sm">SLA TIME</Box>
                    </Flex>
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>

                  {/* --- เนื้อหา --- */}
                  <Box
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    justifyContent="center"
                    mt={3}
                    mb={2}
                  >
                    {/* 1. ตัวนับถอยหลัง (Component ที่เราทำไว้) */}
                    <SLAStatusBadge dueDate={memo.current_step_due_date} />

                    {/* 2. แสดงวันเวลา Due Date แบบชัดเจน */}
                    <Box
                      mt={3}
                      textAlign="center"
                      borderTop="1px dashed #ddd"
                      pt={2}
                      w="100%"
                    >
                      <Text fontSize="12px" color="gray.500" mb={0}>
                        กำหนดเสร็จ (Due Date)
                      </Text>

                      {/* วันที่: แปลง UTC -> Local */}
                      <Text fontSize="sm" fontWeight="bold" color="#0E5559">
                        {dayjs
                          .utc(memo.current_step_due_date)
                          .local() // ✅ สำคัญ: แปลงเป็นเวลาเครื่อง User
                          .format('D MMM YY')}
                      </Text>

                      {/* เวลา: แปลง UTC -> Local */}
                      <Text fontSize="sm" fontWeight="bold" color="#C53030">
                        เวลา{' '}
                        {dayjs
                          .utc(memo.current_step_due_date)
                          .local() // ✅ สำคัญ: แปลงเป็นเวลาเครื่อง User (เช่น 15:30)
                          .format('HH:mm')}{' '}
                        น.
                      </Text>
                    </Box>

                    {/* 3. ขั้นตอนปัจจุบัน */}
                    <Box fontSize="11px" color="gray.400" mt={2}>
                      (รอ: {memo.status_Ememo?.replace('Pending_', '')})
                    </Box>
                  </Box>
                </Box>
              )}
          </Box>
          {/* ===== ปุ่ม SLA ===== */}

          <WordDoc
            htmlContent={htmlContent}
            memo={memo}
            extra={extra}
            enName={enName}
            thName={thName}
          />
        </VStack>
      </Box>
      <Drawer
        title="ประวัติเอกสาร"
        closable={{ 'aria-label': 'Close Button' }}
        onClose={onClose}
        open={openhistoryDocument}
        size="large"
      >
        <>
          <Box>
            <Table_History idmemo={id} />
          </Box>
        </>
      </Drawer>

      <Drawer
        title="Action Memo"
        open={openfrom}
        onClose={onClose}
        size="large"
      >
        <>
          <Box>
            <Form form={form} onFinish={onFinish} autoComplete="off">
              {role === 'approver' ? (
                <>
                  {/* APPROVE STEP */}
                  <Form.Item
                    name="status_approve"
                    initialValue={approveactionbtn}
                    hidden
                  >
                    <Input />
                  </Form.Item>

                  <Box
                    p={2}
                    border="1px"
                    borderColor="gray.300"
                    rounded="md"
                    bg="#FFF"
                  >
                    <Box bg="#103533" color="#FFF" p={1} rounded="5px">
                      <Box ml={2} display="flex">
                        Status Approve :
                        <Text ml={2} fontWeight="bold">
                          {approveactionbtn}
                        </Text>
                      </Box>
                    </Box>

                    <Box mt={1} mb={1} ml={1}>
                      Comment :
                    </Box>
                    <Form.Item name="remark_approve">
                      <TextArea rows={16} placeholder="กรุณาระบุความคิดเห็น" />
                    </Form.Item>
                  </Box>

                  <Box textAlign="end" mt={3}>
                    <Button
                      isLoading={submitting}
                      bg="#103533"
                      color="#FFF"
                      type="submit"
                    >
                      Save
                    </Button>
                  </Box>
                </>
              ) : role === 'cc' ? (
                <>
                  {/* CC STEP */}
                  <Form.Item name="status_cc" initialValue={ccactionbtn} hidden>
                    <Input />
                  </Form.Item>

                  <Box
                    p={2}
                    border="1px"
                    borderColor="gray.300"
                    rounded="md"
                    bg="#FFF"
                  >
                    <Box bg="#103533" color="#FFF" p={1} rounded="5px">
                      <Box ml={2} display="flex">
                        Status CC:{' '}
                        <Text ml={2} fontWeight="bold">
                          {ccactionbtn}
                        </Text>
                      </Box>
                    </Box>

                    <Box mt={1} mb={1} ml={1}>
                      Comment :
                    </Box>
                    <Form.Item name="remark_cc">
                      <TextArea rows={16} placeholder="กรุณาระบุความคิดเห็น" />
                    </Form.Item>
                  </Box>

                  <Box textAlign="end" mt={3}>
                    <Button
                      isLoading={submitting}
                      bg="#103533"
                      color="#FFF"
                      type="submit"
                    >
                      Save
                    </Button>
                  </Box>
                </>
              ) : role === 'user' ? (
                <>
                  {/* User STEP */}
                  <Form.Item name="status_Ememo" initialValue={userbtn} hidden>
                    <Input />
                  </Form.Item>

                  <Box
                    p={2}
                    border="1px"
                    borderColor="gray.300"
                    rounded="md"
                    bg="#FFF"
                  >
                    <Box mt={1} mb={1} ml={1}>
                      Comment :
                    </Box>
                    <Form.Item
                      name="remark_user"
                      rules={[
                        {
                          required: true,
                          message: 'กรุณาใส่สิ่งที่แก้หรือ คอมเม้นที่แก้ไป',
                        },
                      ]}
                    >
                      <TextArea
                        rows={16}
                        placeholder="กรุณาใส่สิ่งที่แก้หรือ คอมเม้นที่แก้ไป"
                      />
                    </Form.Item>
                  </Box>

                  <Box textAlign="end" mt={3}>
                    <Button
                      isLoading={submitting}
                      bg="#103533"
                      color="#FFF"
                      type="submit"
                    >
                      Save
                    </Button>
                  </Box>
                </>
              ) : role === 'review' ? (
                <>
                  {/* CC STEP */}
                  <Form.Item
                    name="status_review"
                    initialValue={reviewactionbtn}
                    hidden
                  >
                    <Input />
                  </Form.Item>

                  <Box
                    p={2}
                    border="1px"
                    borderColor="gray.300"
                    rounded="md"
                    bg="#FFF"
                  >
                    <Box bg="#103533" color="#FFF" p={1} rounded="5px">
                      <Box ml={2} display="flex">
                        Status Review:{' '}
                        <Text ml={2} fontWeight="bold">
                          {reviewactionbtn}
                        </Text>
                      </Box>
                    </Box>

                    <Box mt={1} mb={1} ml={1}>
                      Comment :
                    </Box>
                    <Form.Item name="remark_review" required>
                      <TextArea rows={16} placeholder="กรุณาระบุความคิดเห็น" />
                    </Form.Item>
                  </Box>

                  <Box textAlign="end" mt={3}>
                    <Button
                      isLoading={submitting}
                      bg="#103533"
                      color="#FFF"
                      type="submit"
                    >
                      Save
                    </Button>
                  </Box>
                </>
              ) : (
                <></>
              )}
            </Form>
          </Box>
        </>
      </Drawer>

      <Drawer title="Document-File" onClose={onClose} open={openfile}>
        <>
          <Box>
            <FileDocument id={id} />
          </Box>
        </>
      </Drawer>
    </ChakraProvider>
  );
}
