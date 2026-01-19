import { Table, Popconfirm, message, Input } from 'antd';
import { NavLink } from 'react-router-dom';
import {
  Box,
  Button,
  useMediaQuery,
  Spinner,
  Text,
  Flex,
} from '@chakra-ui/react';
import { FaEdit, FaSearch, FaPlus } from 'react-icons/fa'; // ✅ เพิ่ม FaPlus
import { MdEdit, MdDelete } from 'react-icons/md';
import { useState, useMemo, useEffect, useCallback } from 'react';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { useSelector } from 'react-redux';
import axiosConfig from '../../utils/axiosConfig';
import { io } from 'socket.io-client';
import { IoMdPie } from 'react-icons/io';
import { IoAddCircle } from 'react-icons/io5';
import { useLocation } from 'react-router-dom';

dayjs.extend(utc);

const TableEmemo = ({ mode = 'useronly' }) => {
  const [isMobile] = useMediaQuery('(max-width: 768px)');
  const account = useSelector((state) => state.account);
  const [loading, setLoading] = useState(false);
  const [memoData, setMemoData] = useState([]);
  const location = useLocation();

  // ✅ State สำหรับค้นหา (อยู่ในไฟล์นี้จบครบ)
  const [searchText, setSearchText] = useState('');

  const hiddenPaths = ['/cc', '/review', '/approve'];
  const isHidden = hiddenPaths.some((path) => location.pathname.includes(path));

  let role = account?.profile?.Role;
  console.log(role);
  let userID = account?.profile?.UserID;

  // ✅ กำหนด apiPath ตาม mode (ใช้ /getmemo_by_role สำหรับแต่ละ role)
  const apiPath = useMemo(() => {
    switch (mode) {
      case 'useronly':
        // Homepage - เป็น Requestor
        return '/getmemo_by_role?role=Requestor';
      case 'reviewer':
        return '/getmemo_by_role?role=Reviewer';
      case 'cc':
        return '/getmemo_by_role?role=CC';
      case 'approver':
        return '/getmemo_by_role?role=Approver';
      case 'user_relation':
        // กรณีต้องการดูทั้งหมด (ไม่แนะนำใช้แล้ว)
        return '/getmemo_all';
      default:
        return '/getmemo_by_role?role=Requestor';
    }
  }, [mode]);

  const fetchData = useCallback(
    async (isSilent = false) => {
      if (!userID) return;
      if (!isSilent) setLoading(true);

      try {
        const { data } = await axiosConfig.get(apiPath);
        if (data?.status) {
          setMemoData(data.data);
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

  const handleDelete = async (record) => {
    try {
      const response = await axiosConfig.put(`/delete-status/${record.id}`);
      const selectedStatus = 'Delete';

      if (response.data.status) {
        message.success(`อัปเดตเป็น ${selectedStatus} เรียบร้อย`);
      } else {
        message.error(response.data.message || 'ไม่สามารถลบรายการได้');
      }
    } catch (error) {
      console.error('Error deleting memo:', error);
      message.error('เกิดข้อผิดพลาดในการเชื่อมต่อ Server');
    }
  };

  // ✅ Logic กรองข้อมูล (Search + ซ่อน draft/null สำหรับ CC, Reviewer, Approver)
  const filteredData = useMemo(() => {
    let data = memoData;

    // ✅ ซ่อน records ที่ status เป็น draft/null/ว่าง/delete สำหรับ CC, Reviewer, Approver
    if (mode === 'cc' || mode === 'reviewer' || mode === 'approver') {
      data = data.filter((item) => {
        const status = item.status_Ememo?.toLowerCase();
        // แสดงเฉพาะ records ที่มี status และไม่ใช่ draft หรือ delete
        return (
          status && status !== '' && status !== 'draft' && status !== 'delete'
        );
      });
    }

    // กรองตาม search text
    if (!searchText) return data;
    const lowerText = searchText.toLowerCase();
    return data.filter((item) => {
      return (
        item.memoNo?.toLowerCase().includes(lowerText) ||
        item.title?.toLowerCase().includes(lowerText) ||
        item.reText?.toLowerCase().includes(lowerText)
      );
    });
  }, [memoData, searchText, mode]);

  const columns = useMemo(() => {
    const baseCols = [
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
            case 'pending_approve':
              bg = '#FFF6E4';
              color = '#FDB528';
              text = 'Pending Approve';
              break;
            case 'draft':
              bg = '#E1F4FC';
              color = '#0ea5e9';
              text = 'Draft';
              break;
            case 'pending_cc':
              bg = '#FFF6E4';
              color = '#FDB528';
              text = 'Pending CC';
              break;
            case 'pending_review':
              bg = '#FFF6E4';
              color = '#FDB528';
              text = 'Pending Review';
              break;
            case 'delete':
              bg = '#f5f5f5';
              color = '#8c8c8c';
              text = 'Deleted';
              break;
            default:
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
      // ✅ ใช้ mode แทน role เพื่อเช็คว่าจะโชว์คอลัมน์ "ผู้ส่ง" หรือไม่
      ...(mode === 'approver' || mode === 'cc'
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

    // ✅ แก้ไข: disable ปุ่มเมื่อ status_Ememo เป็น draft หรือ null/ว่าง (สำหรับ CC, Reviewer, Approver)
    const editBtn = (path, record = null, checkDisabled = false) => {
      // เช็ค disable สำหรับ role CC, Reviewer, Approver
      const isDisabled =
        checkDisabled &&
        record &&
        (!record.status_Ememo ||
          record.status_Ememo === '' ||
          record.status_Ememo.toLowerCase() === 'draft');

      if (isDisabled) {
        return (
          <Button
            background="#E2E8F0"
            color="#A0AEC0"
            fontWeight="bold"
            p={0}
            size="sm"
            rounded="10px"
            border="1px"
            cursor="not-allowed"
            disabled
          >
            <FaEdit size={16} />
          </Button>
        );
      }

      return (
        <NavLink to={path}>
          <Button
            background="#FFF3DC"
            color="#FDB528"
            fontWeight="bold"
            p={0}
            size="sm"
            rounded="10px"
            border="1px"
          >
            <FaEdit size={16} />
          </Button>
        </NavLink>
      );
    };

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

    // ✅ ทุก Role สามารถกดเข้าไปหน้า preview ได้ (ไปซ่อน Action ที่หน้า preview แทน)
    if (mode === 'approver') {
      return [
        {
          ...commonEditColumn,
          render: (_, r) => editBtn(`/previewfree_from/${r.id}`, r, true),
        },
        ...baseCols,
      ];
    }
    if (mode === 'cc') {
      return [
        {
          ...commonEditColumn,
          render: (_, r) => editBtn(`/previewfree_from/${r.id}`, r, true),
        },
        ...baseCols,
      ];
    }
    if (mode === 'reviewer') {
      return [
        {
          ...commonEditColumn,
          render: (_, r) => editBtn(`/previewfree_from/${r.id}`, r, true),
        },
        ...baseCols,
      ];
    }
    if (mode === 'useronly') {
      return [
        {
          ...commonEditColumn,
          width: 100,
          render: (_, r) => {
            // ✅ เช็คว่า status เป็น delete ให้ disable ปุ่ม
            const isDeleted = r.status_Ememo?.toLowerCase() === 'delete';

            // ✅ ใช้ path ตาม status แต่ไม่ disable
            const path = ['draft', 'Draft', 'Editfrom'].includes(r.status_Ememo)
              ? `/previewfree_from/${r.id}`
              : `/previewfree_from/${r.id}`;

            const canDelete =
              r.status_Ememo === 'draft' ||
              r.status_Ememo === 'Draft' ||
              r.status_Ememo === null;

            return (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                {canDelete && (
                  <Popconfirm
                    title="คุณต้องการลบรายการนี้ใช่หรือไม่?"
                    onConfirm={() => handleDelete(r)}
                    onCancel={() => {}}
                    okText="ตกลง"
                    cancelText="ยกเลิก"
                  >
                    <Box
                      bg={'#FCE6E6'}
                      p={1}
                      rounded={'10px'}
                      color={'red'}
                      cursor={'pointer'}
                    >
                      <MdDelete size={24} />
                    </Box>
                  </Popconfirm>
                )}
                {isDeleted ? (
                  <Button
                    background="#E2E8F0"
                    color="#A0AEC0"
                    fontWeight="bold"
                    p={0}
                    size="sm"
                    rounded="10px"
                    border="1px"
                    cursor="not-allowed"
                    disabled
                  >
                    <FaEdit size={16} />
                  </Button>
                ) : (
                  editBtn(path)
                )}
              </div>
            );
          },
        },

        ...baseCols,
      ];
    }
    return baseCols;
  }, [mode]);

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
            boxShadow="0px 4px 20px rgba(0, 0, 0, 0.05)" // เงาที่นุ่มนวล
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
                  Dashboard
                </Text>
                <Text fontSize="xs" fontWeight="500" color="gray.400" mt={1}>
                  Table-Ememo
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

              {!isHidden && (
                <NavLink to={'/form'}>
                  <Button
                    leftIcon={<IoAddCircle size={24} />}
                    bg="#015352"
                    color="white"
                    _hover={{
                      bg: '#015352',
                      transform: 'translateY(-2px)',
                      boxShadow: 'lg',
                    }}
                    size="md"
                    px={4}
                    rounded="10px"
                    transition="all 0.3s"
                  >
                    Create
                  </Button>
                </NavLink>
              )}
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

export default TableEmemo;
