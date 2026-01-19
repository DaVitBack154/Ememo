import { Box, Flex, SimpleGrid } from '@chakra-ui/react';
import Table_Report from './Table/table_report';
import EsgCard from '../../Components/esgCard';
import CostSavingsCard from '../../Components/CostSavingsCard';
import CompletedMemosCard from '../../Components/CompletedMemosCard';
import { useState, useMemo, useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';
import axiosConfig from '../../utils/axiosConfig';
import { io } from 'socket.io-client';

const Report = () => {
  const account = useSelector((state) => state.account);
  const [metrics, setMetrics] = useState({
    totalPages: 0,
    co2Saved: 0,
    completedCount: 0, // เพิ่ม: จำนวน memo ที่ completed
  });

  let userID = account?.profile?.UserID;

  // 1. Path Config - ใช้ getmemo_all เพื่อให้ทุก Role (CC, Approver, Reviewer, Requestor) เห็นข้อมูล
  const apiPath = useMemo(() => {
    return '/getmemo_all';
  }, []);

  // 2. Fetch & Calculate Logic
  const calculateMetrics = useCallback(async () => {
    if (!userID) return;
    try {
      const { data } = await axiosConfig.get(apiPath);
      if (data?.status) {
        // Filter Completed
        const memoData = data.data.filter(
          (item) => item.status_Ememo?.toLowerCase() === 'completed'
        );

        // ✅ จำนวน memo ที่ completed
        const completedCount = memoData.length;

        // Calculate Pages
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

        // Calculate CO2
        const co2Saved = totalPages * 0.005;

        setMetrics({
          totalPages: totalPages,
          co2Saved: co2Saved.toFixed(3),
          completedCount: completedCount, // ✅ เพิ่ม
        });
      }
    } catch (err) {
      console.error('Report Metrics fetch error', err);
    }
  }, [apiPath, userID]);

  // 3. Socket & Init
  useEffect(() => {
    if (!userID) return;

    calculateMetrics();

    const socket = io(import.meta.env.VITE_REACT_APP_API);
    socket.on('server:new_memo', calculateMetrics);
    socket.on('server-update-memo', calculateMetrics);

    return () => {
      socket.disconnect();
    };
  }, [userID, calculateMetrics]);

  return (
    <>
      <Box mt={2}>
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={3}>
          <EsgCard inputMetrics={metrics} />
          <CostSavingsCard totalPages={metrics.totalPages} />
          <CompletedMemosCard completedCount={metrics.completedCount} />
        </SimpleGrid>
      </Box>
      <br />
      <Box p={2} bg={'#FFFF'}>
        <Box>
          <Table_Report />
        </Box>
      </Box>
    </>
  );
};

export default Report;
