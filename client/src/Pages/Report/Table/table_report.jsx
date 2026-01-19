import { Table, Popconfirm, Input } from 'antd';
import { NavLink } from 'react-router-dom';
import {
  Box,
  Button,
  useMediaQuery,
  Spinner,
  Text,
  Flex,
} from '@chakra-ui/react';
import { FaEdit, FaSearch, FaPlus } from 'react-icons/fa';
import { MdEdit, MdDelete } from 'react-icons/md';
import { useState, useMemo, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useSelector } from 'react-redux';
import axiosConfig from '../../../utils/axiosConfig';
import { io } from 'socket.io-client';
import { IoMdPie } from 'react-icons/io';
import { IoAddCircle } from 'react-icons/io5';
import { useLocation } from 'react-router-dom';

dayjs.extend(utc);

const Table_Report = () => {
  const [isMobile] = useMediaQuery('(max-width: 768px)');
  const account = useSelector((state) => state.account);
  const [loading, setLoading] = useState(false);
  const [memoData, setMemoData] = useState([]);
  const location = useLocation();

  // ✅ State สำหรับค้นหา
  const [searchText, setSearchText] = useState('');

  const hiddenPaths = ['/cc', '/review', '/approve'];
  const isHidden = hiddenPaths.some((path) => location.pathname.includes(path));
  console.log(isHidden);
  let role = account?.profile?.Role;
  let userID = account?.profile?.UserID;

  // ✅ กำหนด apiPath - ใช้ /getmemo_all เพื่อให้ทุก Role เห็นข้อมูลที่ตัวเองมีส่วนร่วม
  const apiPath = useMemo(() => {
    return '/getmemo_all';
  }, []);

  const fetchData = useCallback(
    async (isSilent = false) => {
      if (!userID) return;
      if (!isSilent) setLoading(true);

      try {
        const { data } = await axiosConfig.get(apiPath);
        if (data?.status) {
          // ✅ Filter only Completed status here
          const completedMemos = data.data.filter(
            (item) => item.status_Ememo?.toLowerCase() === 'completed'
          );
          setMemoData(completedMemos);
        }
      } catch (err) {
        console.error('fetch error', err);
      } finally {
        if (!isSilent) setLoading(false);
      }
    },
    [apiPath, userID]
  );

  useEffect(() => {
    fetchData(false);
    const socket = io(import.meta.env.VITE_REACT_APP_API);
    socket.on('server-update-memo', (payload) => {
      console.log('🔔 Socket received update:', payload);
      fetchData(true);
    });
    return () => {
      socket.disconnect();
    };
  }, [fetchData]);

  // const handleDelete = async (record) => {
  //   try {
  //     const response = await axiosConfig.put(`/delete-status/${record.id}`);
  //     const selectedStatus = "Delete";

  //     if (response.data.status) {
  //       message.success(`อัปเดตเป็น ${selectedStatus} เรียบร้อย`);
  //       fetchData(true); // Refresh data
  //     } else {
  //       message.error(response.data.message || "ไม่สามารถลบรายการได้");
  //     }
  //   } catch (error) {
  //     console.error("Error deleting memo:", error);
  //     message.error("เกิดข้อผิดพลาดในการเชื่อมต่อ Server");
  //   }
  // };

  // ✅ Logic กรองข้อมูล (Search)
  const filteredData = useMemo(() => {
    if (!searchText) return memoData;
    const lowerText = searchText.toLowerCase();
    return memoData.filter((item) => {
      return (
        item.memoNo?.toLowerCase().includes(lowerText) ||
        item.title?.toLowerCase().includes(lowerText) ||
        item.reText?.toLowerCase().includes(lowerText)
      );
    });
  }, [memoData, searchText]);

  const columns = useMemo(() => {
    const baseCols = [
      // {
      //   title: (
      //     <>
      //       <Box
      //         display={"flex"}
      //         justifyContent={"center"}
      //         alignItems={"center"}
      //       >
      //         <Box p={1}>
      //           <MdEdit size={18} />
      //         </Box>
      //       </Box>
      //     </>
      //   ),
      //   dataIndex: "",
      //   width: 50,
      //   render: (_, record) => (
      //     <NavLink to={"/previewfree_from/" + record.id}>
      //       <Button
      //         background={"#FFF3DC"}
      //         color={"#FDB528"}
      //         fontWeight={"bold"}
      //         p={0}
      //         size="sm"
      //         rounded={"10px"}
      //         border={"1px"}
      //       >
      //         <FaEdit size={18} />
      //       </Button>
      //     </NavLink>
      //   ),
      // },
      { title: 'Memo-No', dataIndex: 'memoNo', width: 120, align: 'center' },
      { title: 'Title', dataIndex: 'title', width: 250 },
      { title: 'Description', dataIndex: 'reText', ellipsis: true },
      {
        title: 'Date',
        dataIndex: 'memoDate',
        width: 120,
        align: 'center',
        render: (v) => (v ? dayjs.utc(v).format('DD/MM/YYYY') : '-'),
        sorter: (a, b) =>
          dayjs.utc(a?.memoDate).valueOf() - dayjs.utc(b?.memoDate).valueOf(),
      },
      {
        title: 'Status',
        dataIndex: 'status_Ememo',
        align: 'center',
        width: 120,
        render: (_, record) => {
          if (!record.status_Ememo) return null;
          let bg = '',
            color = '',
            text = record.status_Ememo.toLowerCase();

          switch (text) {
            case 'completed':
              color = '#FFF';
              bg = '#015352';
              text = 'Completed';
              break;
            default:
              // For report, we might only see Completed, but keep default just in case
              bg = '#E6E7FF';
              color = '#767BFF';
              text = record.status_Ememo;
          }
          return (
            <Button
              background={bg}
              color={color}
              p={2}
              size="sm"
              rounded="10px"
              border={'1px'}
              style={{ background: bg, color: color, borderColor: color }}
            >
              <Box fontSize="10px">{text}</Box>
            </Button>
          );
        },
      },
      ...(role === 'approver' || role === 'cc' || role === 'review'
        ? [
            {
              title: 'ผู้ส่ง',
              dataIndex: 'fromText',
              width: 100,
              align: 'center',
              render: (v) => (v ? String(v).split(',')[1] : '-'),
            },
          ]
        : []),
    ];

    const editBtn = (path, disabled) => (
      <NavLink to={disabled ? '#' : path}>
        <Button
          background="#FFF3DC"
          color="#FDB528"
          fontWeight="bold"
          disabled={disabled}
          p={0}
          size="sm"
          rounded="10px"
          border="1px"
        >
          {disabled ? <FaEdit size={16} /> : <FaEdit size={16} />}
        </Button>
      </NavLink>
    );

    const commonEditColumn = {
      title: (
        <Box display="flex" justifyContent="center" alignItems="center">
          <Box p={1}>
            <MdEdit size={18} />
          </Box>
        </Box>
      ),
      key: '__edit__',
      width: 50,
      align: 'center',
    };

    // For Report, we might just want to view, but keeping edit functionality as requested "copy table_ememo"
    // Adjusting for read-only if needed, but user said "copy table_ememo", so assuming same actions allowed.

    // ✅ Show Edit/Preview button for ALL roles
    return [
      {
        ...commonEditColumn,
        render: (_, r) => editBtn(`/previewfree_from/${r.id}`, false),
      },
      ...baseCols,
    ];
  }, [role]);

  return (
    <>
      {loading ? (
        <Box display="flex" justifyContent="center" p={4}>
          <Spinner size="lg" color="teal.500" />
        </Box>
      ) : (
        <Box fontSize={isMobile ? '9px' : 'md'} p={2} mt={1}>
          {/* ✅ HEADER SECTION */}
          <Box
            bg="white"
            p={3}
            mb={2}
            borderRadius="xl"
            boxShadow="0px 4px 20px rgba(0, 0, 0, 0.05)"
            display="flex"
            flexDirection={isMobile ? 'column' : 'row'}
            justifyContent="space-between"
            alignItems="center"
            gap={4}
            border="1px solid"
            borderColor="gray.100"
          >
            {/* Left: Title & Icon */}
            <Flex alignItems="center">
              <Box
                bg={'#015352'}
                color="white"
                p={2.5}
                rounded="xl"
                shadow="md"
                mr={2}
              >
                <IoMdPie size={24} />
              </Box>
              <Box>
                <Text
                  fontSize="lg"
                  fontWeight="800"
                  color="gray.700"
                  lineHeight="1"
                >
                  Report
                </Text>
                <Text fontSize="xs" fontWeight="500" color="gray.400" mt={1}>
                  Completed Memos
                </Text>
              </Box>
            </Flex>

            {/* Right: Actions */}
            <Flex gap={3} w={isMobile ? '100%' : 'auto'}>
              <Input
                placeholder="ค้นหาเอกสาร..."
                prefix={<FaSearch color="#cbd5e0" />}
                onChange={(e) => setSearchText(e.target.value)}
                style={{
                  borderRadius: '10px',
                  padding: '6px 12px',
                  width: isMobile ? '100%' : '300px',
                  backgroundColor: '#f9fafb',
                  border: '1px solid #edf2f7',
                }}
                allowClear
              />
            </Flex>
          </Box>
          <Box>
            <Table
              rowKey="id"
              columns={columns}
              dataSource={filteredData}
              bordered
              size="small"
              pagination={{ pageSize: 10 }}
            />
          </Box>
        </Box>
      )}
    </>
  );
};

export default Table_Report;
