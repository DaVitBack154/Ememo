import { Box, Grid, Text, Flex, Icon, Spinner } from '@chakra-ui/react';
import { Progress } from 'antd';
import { useEffect, useState, useMemo, useCallback } from 'react'; // ✅ เพิ่ม useCallback
import { useSelector } from 'react-redux';
import axiosConfig from '../utils/axiosConfig';
// เพิ่ม import ไอคอนกระดาษ
import { RiFilePaper2Line } from 'react-icons/ri';
// ✅ Import Socket Client
import { io } from 'socket.io-client';

const EsgCard = ({ inputMetrics }) => {
  const account = useSelector((state) => state.account);
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState({
    totalPages: 0,
    co2Saved: 0,
  });

  // Use inputMetrics if provided, otherwise control state locally
  useEffect(() => {
    if (inputMetrics) {
      setMetrics(inputMetrics);
    }
  }, [inputMetrics]);

  // let role = account?.profile?.Role?.toLowerCase();
  let userID = account?.profile?.UserID;

  // 1. เลือก API ตาม Role (ใช้ logic เดียวกับ table_ememo.jsx แต่ fix เป็น Requestor เพื่อให้ตรงกับ UserID ตัวเอง)
  const apiPath = useMemo(() => {
    return '/getmemo_by_role?role=Requestor';
  }, []);

  // ✅ 2. แยก Logic การคำนวณออกมาเป็น Function (เพื่อให้ Socket เรียกใช้ได้)
  const calculateESG = useCallback(async () => {
    // If inputMetrics is provided, we rely on the parent component for updates
    if (inputMetrics || !userID) return;

    // เราจะไม่สั่ง setLoading(true) ตรงนี้ เพื่อไม่ให้ Spinner หมุนติ้วๆ เวลาข้อมูลอัปเดตแบบ Realtime
    // (แต่จะสั่งตอนเรียกครั้งแรกใน useEffect แทน)

    try {
      const { data } = await axiosConfig.get(apiPath);
      if (data?.status) {
        // ✅ กรองเฉพาะ Status = Completed เท่านั้น
        const memoData = data.data.filter(
          (item) => item.status_Ememo?.toLowerCase() === 'completed'
        );

        // 🧮 Logic การคำนวณแกะจาก extraData
        const totalPages = memoData.reduce((sum, item) => {
          let pages = 1;
          if (item.extraData) {
            try {
              const extra =
                typeof item.extraData === 'string'
                  ? JSON.parse(item.extraData)
                  : item.extraData;
              if (extra && extra.totalPages) {
                pages = parseInt(extra.totalPages) || 1;
              }
            } catch (e) {
              console.error('Error parsing extraData JSON:', e);
            }
          }
          return sum + pages;
        }, 0);

        // สูตร: 1 แผ่น = 0.005 kgCO2e
        const co2Saved = totalPages * 0.005;

        setMetrics({
          totalPages: totalPages,
          co2Saved: co2Saved.toFixed(3),
        });
      }
    } catch (err) {
      console.error('ESG fetch error', err);
    }
  }, [apiPath, userID]);

  // ✅ 3. useEffect สำหรับเชื่อมต่อ Socket และโหลดข้อมูลครั้งแรก
  useEffect(() => {
    if (inputMetrics || !userID) return;

    // 3.1 โหลดข้อมูลครั้งแรก (ใส่ Loading ให้เห็น)
    setLoading(true);
    calculateESG().finally(() => setLoading(false));

    // 3.2 เชื่อมต่อ Socket
    const socket = io(import.meta.env.VITE_REACT_APP_API);

    // 3.3 ฟังเหตุการณ์ "สร้าง Memo ใหม่"
    socket.on('server:new_memo', () => {
      console.log('🌱 New Memo! Updating ESG metrics...');
      calculateESG();
    });

    // 3.4 ฟังเหตุการณ์ "แก้ไข Memo"
    socket.on('server-update-memo', () => {
      console.log('🌱 Memo Updated! Updating ESG metrics...');
      calculateESG();
    });

    // 3.5 Cleanup
    return () => {
      socket.disconnect();
    };
  }, [userID, calculateESG]);

  return (
    <>
      <Box
        borderRadius="2xl"
        bgGradient="linear(to-r, #d0f0e8, #aff5d0)"
        overflow="hidden"
        boxShadow="rgba(0, 0, 0, 0.16) 0px 1px 4px;"
        transition="all 0.3s"
        _hover={{ boxShadow: 'md', transform: 'translateY(-2px)' }}
        backgroundImage="url('/aaaaa.png')"
        backgroundSize="cover"
        backgroundPosition="center"
        backgroundRepeat="no-repeat"
        w="100%" // Ensure it takes full width of the parent grid cell
      >
        <Box
          display={'flex'}
          justifyContent={'space-between'}
          alignItems={'center'}
          h="100%"
        >
          {loading ? (
            <Box p={5} w="100%" display="flex" justifyContent="center">
              <Spinner color="green.500" />
            </Box>
          ) : (
            <>
              <Box p={4} ml={2}>
                <Box lineHeight="1.2" mb={2}>
                  <Box fontSize="md" fontWeight="bold" color="#174A48">
                    ESG Metrics
                  </Box>
                  <Box fontSize="xs" color="gray.600">
                    Pages saved (est.)
                  </Box>
                </Box>

                <Box w="150px" mb={1}>
                  <Progress
                    // ✅ เอาจำนวนหน้ามาคำนวณ % (สมมติเป้าหมายคือ 100 แผ่น)
                    percent={Math.min((metrics.totalPages / 100) * 100, 100)}
                    status="active"
                    showInfo={false}
                    strokeColor={{
                      '0%': '#0ea5e9',
                      '100%': '#72E128',
                    }}
                    size="small"
                  />
                </Box>

                {/* ✨ ส่วนแสดงผลตัวเลข + ไอคอนกระดาษ ✨ */}
                <Flex align="baseline" mt={1}>
                  {/* ตัวเลขขนาดใหญ่ */}
                  <Text
                    fontSize="4xl"
                    fontWeight="800"
                    color={'#174A48'}
                    lineHeight="1"
                  >
                    {metrics.totalPages.toLocaleString()}
                  </Text>

                  {/* ไอคอนและหน่วยนับ */}
                  <Flex align="center" color="#174A48" opacity={0.8} ml={4}>
                    {/* <Icon as={RiFilePaper2Line} w={5} h={5} mr={1} /> */}
                    <Text fontSize="lg" fontWeight="bold">
                      Paper
                    </Text>
                  </Flex>
                </Flex>
                {/* ✨ สิ้นสุดส่วนแสดงผล ✨ */}

                <Text fontSize="xs" color="gray.600" mt={1}>
                  ประเมินการหลีกเลี่ยงการพิมพ์เอกสาร
                </Text>

                <Text fontSize="sm" color="green.600" fontWeight="bold">
                  ลด CO₂ ได้ {metrics.co2Saved} kg
                </Text>
              </Box>

              <Box mt={4}>
                <img src="/handt2.png" alt="ESG Save World" width="120px" />
              </Box>
            </>
          )}
        </Box>
      </Box>
    </>
  );
};

export default EsgCard;
