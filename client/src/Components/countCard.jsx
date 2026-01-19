import { Box, Grid, Text, Flex, Icon, Button, Spinner } from '@chakra-ui/react';
import { useEffect, useState, useMemo, useCallback } from 'react'; // ✅ เพิ่ม useCallback
import axiosConfig from '../utils/axiosConfig';
import { MdEditDocument } from 'react-icons/md';
import { IoTimeSharp } from 'react-icons/io5';
import { FaDatabase } from 'react-icons/fa6';
import { FaCheckCircle } from 'react-icons/fa';
import { MdCancel } from 'react-icons/md';
import { useSelector } from 'react-redux';

// ✅ 1. Import Socket Client
import { io } from 'socket.io-client';

const CountCard = ({ mode = 'useronly' }) => {
  const [loading, setLoading] = useState(false);
  const [memoData, setMemoData] = useState([]);
  const account = useSelector((state) => state.account);

  let role = account?.profile?.Role;
  let userID = account?.profile?.UserID;

  // เลือก API จาก mode (ใช้ /getmemo_by_role ตาม role)
  const apiPath = useMemo(() => {
    switch (mode) {
      case 'useronly':
        return '/getmemo_by_role?role=Requestor';
      case 'reviewer':
        return '/getmemo_by_role?role=Reviewer';
      case 'cc':
        return '/getmemo_by_role?role=CC';
      case 'approver':
        return '/getmemo_by_role?role=Approver';
      case 'user_relation':
        return '/getmemo_all';
      default:
        return '/getmemo_by_role?role=Requestor';
    }
  }, [mode]);

  // ✅ 2. แยกฟังก์ชันดึงข้อมูลออกมา (เพื่อให้เรียกใช้ซ้ำได้ตอน Socket แจ้งเตือน)
  const fetchData = useCallback(async () => {
    // ถ้าอยากให้โหลดแบบเงียบๆ (ไม่ขึ้น Spinner หมุนติ้วๆ ตอน update) ให้ comment setLoading ออกได้ครับ
    // setLoading(true);
    try {
      const { data } = await axiosConfig.get(apiPath);
      if (data?.status) {
        setMemoData(data.data);
      }
    } catch (err) {
      console.error('fetch error', err);
    } finally {
      // setLoading(false);
    }
  }, [apiPath]);

  // ✅ 3. useEffect สำหรับโหลดครั้งแรก + Socket.io
  useEffect(() => {
    if (!userID) return;

    // 3.1 โหลดข้อมูลครั้งแรกทันที
    setLoading(true); // โชว์ loading ครั้งแรกพอ
    fetchData().finally(() => setLoading(false));

    // 3.2 เชื่อมต่อ Socket ไปที่ Port Backend ของคุณ (2170)
    // ⚠️ แก้ localhost เป็น IP Server จริง หรือใช้ Env variable ถ้าขึ้น Production
    const socket = io(import.meta.env.VITE_REACT_APP_API);

    // 3.3 ฟังเหตุการณ์ "สร้าง Memo ใหม่"
    // eslint-disable-next-line no-unused-vars
    socket.on('server:new_memo', (newData) => {
      console.log('🔔 New Memo Created! Refreshing data...');
      fetchData(); // ดึงข้อมูลใหม่
    });

    // 3.4 ฟังเหตุการณ์ "อัปเดต Memo" (ส่ง, อนุมัติ, แก้ไข)
    socket.on('server-update-memo', (data) => {
      console.log('🔔 Memo Updated! Refreshing data...', data);
      fetchData(); // ดึงข้อมูลใหม่
    });

    // 3.5 Cleanup: ตัดการเชื่อมต่อเมื่อเปลี่ยนหน้า
    return () => {
      socket.disconnect();
    };
  }, [userID, fetchData]); // run ใหม่ถ้า user เปลี่ยน หรือ path เปลี่ยน

  // -----------------------------------------------------------
  // ... Logic การคำนวณตัวเลข (เหมือนเดิมเป๊ะ) ...
  // -----------------------------------------------------------

  // ✅ กำหนด pendingKey และ toTalKey ตาม mode (ไม่ใช่ role จาก Redux)
  let pendingKey = [];
  let toTalKey = [];
  let shouldHideDraft = false;

  switch (mode) {
    case 'cc':
      pendingKey = ['Pending_cc'];
      toTalKey = ['Pending_cc', 'Completed'];
      shouldHideDraft = true;
      break;
    case 'reviewer':
      pendingKey = ['Pending_review'];
      toTalKey = ['Pending_review', 'Completed'];
      shouldHideDraft = true;
      break;
    case 'approver':
      pendingKey = ['Pending_approve'];
      toTalKey = ['Pending_approve', 'Completed'];
      shouldHideDraft = true;
      break;
    case 'useronly':
    default:
      // Requestor - เห็นทุกสถานะ
      pendingKey = ['Pending_cc', 'Pending_approve', 'Pending_review'];
      toTalKey = [
        'Pending_cc',
        'Pending_approve',
        'Pending_review',
        'Completed',
        'draft',
        'Draft',
        'Editfrom',
      ];
      console.log(toTalKey);
      shouldHideDraft = false;
      break;
  }

  const stats = [
    {
      label: 'Total',
      value: memoData.length || 0, // นับทั้งหมดที่ได้จาก API
      icon: FaDatabase,
      color: '#0ea5e9',
      bgColor: '#d8effa',
    },
    {
      label: 'Pending',
      value:
        memoData.filter((x) => pendingKey.includes(x.status_Ememo)).length || 0,
      icon: IoTimeSharp,
      color: '#FDB528',
      bgColor: '#ffd380',
    },
    {
      label: 'Approved',
      value: memoData.filter((x) => x.status_Ememo === 'Completed').length || 0,
      icon: FaCheckCircle,
      color: '#72E128',
      bgColor: '#affd7b',
    },
    {
      label: 'Rejected',
      value:
        memoData.filter(
          (x) => x.status_Ememo === 'Rejected' || x.status_Ememo === 'Rejected'
        ).length || 0,
      icon: MdCancel,
      color: '#E53E3E',
      bgColor: '#FEFCBF',
    },
    {
      label: 'Draft',
      value:
        memoData.filter(
          (x) =>
            x.status_Ememo === 'draft' ||
            x.status_Ememo === 'Draft' ||
            x.status_Ememo === 'Editfrom'
        ).length || 0,
      icon: MdEditDocument,
      color: '#767BFF',
      bgColor: '#E6E7FF',
    },
  ];

  const filteredStats = shouldHideDraft
    ? stats.filter((x) => x.label !== 'Draft')
    : stats;

  return (
    <>
      {loading ? (
        <Spinner />
      ) : (
        <>
          <Grid
            templateColumns={{
              base: 'repeat(1, 1fr)',
              sm: 'repeat(2, 1fr)',
              lg:
                role?.toLowerCase() === 'cc' ||
                role?.toLowerCase() === 'approver'
                  ? 'repeat(5, 1fr)'
                  : 'repeat(5, 1fr)',
            }}
            gap={6}
            mb={4}
          >
            {filteredStats.map((stat, index) => (
              <Box
                key={index}
                bg="white"
                borderRadius="2xl"
                boxShadow="0px 6px 24px rgba(0, 0, 0, 0.06)"
                p={4}
                position="relative"
                overflow="hidden"
                transition="all 0.3s ease"
                border="1px solid"
                borderColor="gray.100"
                _hover={{
                  transform: 'translateY(-5px)',
                  boxShadow: '0px 15px 30px rgba(0, 0, 0, 0.1)',
                  borderColor: `${stat.color}50`,
                }}
              >
                {/* แถบสีด้านข้าง (Accent Line) */}
                <Box
                  position="absolute"
                  left={0}
                  top="50%"
                  transform="translateY(-50%)"
                  h="50%"
                  w="5px"
                  // bgGradient={`linear(to-b, ${stat.color}, ${stat.bgColor})`}
                  bg={stat.color}
                  borderRadius="full"
                />

                <Flex
                  justifyContent="space-between"
                  alignItems="center"
                  h="100%"
                  pl={3}
                >
                  <Box zIndex={2}>
                    <Text
                      fontSize="sm"
                      fontWeight="bold"
                      color="gray.400"
                      textTransform="uppercase"
                      letterSpacing="1px"
                      mb={2}
                    >
                      {stat.label}
                    </Text>
                    <Text
                      fontSize="3xl"
                      fontWeight="700"
                      color="gray.700"
                      lineHeight="1"
                    >
                      {stat.value}
                    </Text>
                  </Box>

                  <Flex
                    w="60px"
                    h="60px"
                    bg={`${stat.color}15`}
                    borderRadius="20px"
                    justifyContent="center"
                    alignItems="center"
                    color={stat.color}
                    position="relative"
                    _after={{
                      content: '""',
                      position: 'absolute',
                      top: '10px',
                      right: '10px',
                      width: '8px',
                      height: '8px',
                      borderRadius: 'full',
                      bg: stat.color,
                      opacity: 0.6,
                    }}
                  >
                    <Icon as={stat.icon} boxSize={8} />
                  </Flex>
                </Flex>

                <Icon
                  as={stat.icon}
                  position="absolute"
                  right="-20px"
                  bottom="-20px"
                  boxSize="100px"
                  color={stat.color}
                  opacity={0.05}
                  transform="rotate(-15deg)"
                />
              </Box>
            ))}
          </Grid>
        </>
      )}
    </>
  );
};

export default CountCard;
