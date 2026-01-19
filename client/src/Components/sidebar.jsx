import { Box, Flex, Avatar } from '@chakra-ui/react';
import { Menu } from 'antd';
import { NavLink } from 'react-router-dom';
import { RiPieChart2Fill, RiEdit2Fill } from 'react-icons/ri';
import { FaUserCheck, FaUserEdit, FaUserFriends } from 'react-icons/fa';
import { HiMiniClipboardDocumentCheck } from 'react-icons/hi2';
import { IoIosApps } from 'react-icons/io';
import { Global } from '@emotion/react';

// Hooks & Redux
import { useEffect, useState, useCallback } from 'react'; // ✅ เพิ่ม useCallback
import { useSelector } from 'react-redux';
// import { persistor } from "../store/index";
// import { resetState } from "../store/actionDispatch";
import axiosConfig from '../utils/axiosConfig';

// ✅ Import Socket Client
import { io } from 'socket.io-client';
import Manual from './manual';

const Sidebar = ({ selectedKey, onLinkClick }) => {
  const account = useSelector((state) => state.account);
  // const dispatch = useDispatch();
  // const history = useNavigate();

  // 1. ดึง Role และแปลงเป็นตัวพิมพ์เล็ก
  let role = account?.profile?.Role?.toLowerCase();
  let userID = account?.profile?.UserID;

  const [notifyCounts, setNotifyCounts] = useState({
    cc_count: 0,
    reviewer_count: 0,
    approver_count: 0,
  });

  // 2. ✅ กำหนด Mode ตามที่คุณต้องการ
  // const currentMode = useMemo(() => {
  //   if (role === "user") {
  //     return "useronly"; // user ธรรมดา ไม่ต้องดูงานคนอื่น
  //   } else {
  //     return "user_relation"; // review, approve, cc ดูงานคนอื่นได้
  //   }
  // }, [role]);

  // 3. ✅ เลือก API Path จาก Mode
  // const apiPath = useMemo(() => {
  //   switch (currentMode) {
  //     case "useronly":
  //       return "/getmemo_useronly";
  //     case "user_relation":
  //       return "/getmemo_all";
  //     default:
  //       return "/getmemo_useronly";
  //   }
  // }, [currentMode]);

  // 4. ✅ ดึง Notify Count แยกตาม Role จาก API
  const fetchCount = useCallback(async () => {
    if (!userID) return;

    try {
      const { data } = await axiosConfig.get('/getnotify_count');
      if (data?.status) {
        setNotifyCounts({
          cc_count: data.cc_count || 0,
          reviewer_count: data.reviewer_count || 0,
          approver_count: data.approver_count || 0,
        });
      }
    } catch (err) {
      console.error('Sidebar fetch notify count error', err);
    }
  }, [userID]);

  // 5. ✅ useEffect สำหรับ Real-time Socket
  useEffect(() => {
    if (!userID) return;

    // 5.1 โหลดครั้งแรก
    fetchCount();

    // 5.2 เชื่อมต่อ Socket
    const socket = io(import.meta.env.VITE_REACT_APP_API);
    // 5.3 ฟังเหตุการณ์ "สร้าง Memo ใหม่" -> อัปเดตตัวเลข
    socket.on('server:new_memo', () => {
      // console.log('🔔 Sidebar: New Memo detected');
      fetchCount();
    });

    // 5.4 ฟังเหตุการณ์ "มีการอัปเดต" -> อัปเดตตัวเลข
    socket.on('server-update-memo', () => {
      // console.log('🔔 Sidebar: Update detected');
      fetchCount();
    });

    // 5.5 Cleanup
    return () => {
      socket.disconnect();
    };
  }, [userID, fetchCount]);

  // --- UI Components ---
  const NotificationBadge = ({ count }) => {
    if (!count || count === 0) return null;
    return (
      <Box
        ml="auto"
        bg={'red'}
        color="white"
        borderRadius="full"
        w={'29px'}
        h={'28px'}
        p={1}
        display="flex"
        alignItems="center"
        justifyContent="center"
        fontSize="12px"
        fontWeight="800" // ตัวหนาขึ้น
        border="2px solid rgba(255,255,255,0.2)"
        transition="all 0.2s"
        _hover={{ transform: 'scale(1.1)' }} // ลูกเล่นขยายตอนเอาเมาส์ไปชี้
      >
        {count > 99 ? '99+' : count}
        {/* 12 */}
      </Box>
    );
  };

  const allItems = [
    {
      key: '/homepage',
      icon: <RiEdit2Fill size={20} />,
      label: (
        <NavLink to="/homepage" onClick={onLinkClick}>
          Request
        </NavLink>
      ),
    },
    // ✅ ถ้า role === "user_all" ให้แสดงเป็น Submenu "Action" ที่รวม CC, Review, Approve
    // ถ้าไม่ใช่ ให้แสดงเป็น Item แยกตามปกติ
    ...(role === 'user_all'
      ? [
          {
            key: 'sub1',
            label: 'Action',
            icon: <IoIosApps size={22} />,
            children: [
              {
                key: 'g1',
                label: 'Action-Document',
                type: 'group',
                children: [
                  {
                    key: '/cc',
                    icon: <FaUserCheck size={21} />,
                    label: (
                      <NavLink to="/cc" onClick={onLinkClick}>
                        <Flex align="center" w="100%">
                          CC
                          <NotificationBadge count={notifyCounts.cc_count} />
                        </Flex>
                      </NavLink>
                    ),
                  },
                  {
                    key: '/review',
                    icon: <FaUserEdit size={21} />,
                    label: (
                      <NavLink to="/review" onClick={onLinkClick}>
                        <Flex align="center" w="100%">
                          Review
                          <NotificationBadge
                            count={notifyCounts.reviewer_count}
                          />
                        </Flex>
                      </NavLink>
                    ),
                  },
                  {
                    key: '/approve',
                    icon: <HiMiniClipboardDocumentCheck size={22} />,
                    label: (
                      <NavLink to="/approve" onClick={onLinkClick}>
                        <Flex align="center" w="100%">
                          Approve
                          <NotificationBadge
                            count={notifyCounts.approver_count}
                          />
                        </Flex>
                      </NavLink>
                    ),
                  },
                ],
              },
            ],
          },
        ]
      : [
          // ถ้าไม่ใช่ user_all → แสดงเมนูแยกตามปกติ
          {
            key: '/cc',
            icon: <FaUserCheck size={21} />,
            label: (
              <NavLink to="/cc" onClick={onLinkClick}>
                <Flex align="center" w="100%">
                  CC
                  <NotificationBadge count={notifyCounts.cc_count} />
                </Flex>
              </NavLink>
            ),
          },
          {
            key: '/review',
            icon: <FaUserEdit size={21} />,
            label: (
              <NavLink to="/review" onClick={onLinkClick}>
                <Flex align="center" w="100%">
                  Review
                  <NotificationBadge count={notifyCounts.reviewer_count} />
                </Flex>
              </NavLink>
            ),
          },
          {
            key: '/approve',
            icon: <HiMiniClipboardDocumentCheck size={22} />,
            label: (
              <NavLink to="/approve" onClick={onLinkClick}>
                <Flex align="center" w="100%">
                  Approve
                  <NotificationBadge count={notifyCounts.approver_count} />
                </Flex>
              </NavLink>
            ),
          },
        ]),
    {
      key: '/report',
      icon: <RiPieChart2Fill size={22} />,
      label: (
        <NavLink to="/report" onClick={onLinkClick}>
          Reports
        </NavLink>
      ),
    },
    {
      key: '/workflow',
      icon: <FaUserFriends size={22} />,
      label: (
        <NavLink to="/workflow" onClick={onLinkClick}>
          WorkFlow
        </NavLink>
      ),
    },
  ];

  // Logic การแสดงเมนูตาม Role
  const roleVisibleMap = {
    user: ['/homepage', '/report', '/workflow'], // user ธรรมดาที่ ไม่สามารถ review cc approve ได้
    user_all: ['*'], // user นี้ดูได้ทั้งหมด
    cc: ['/homepage', '/cc', '/report', '/workflow'], // user cc ปกติ
    review: ['/homepage', '/review', '/report', '/workflow'], // user review ปกติ
    cc_review: ['/homepage', '/cc', '/review', '/report', '/workflow'], // user cc + review
    cc_approver: ['/cc', '/approve', '/report'], // user approve + cc
    review_approve: [
      '/homepage',
      '/cc',
      '/review',
      '/approve',
      '/report',
      '/workflow',
    ], // user cc + review + approve
  };

  const visibleKeys = roleVisibleMap[role] || [];
  const items = visibleKeys.includes('*')
    ? allItems
    : allItems.filter((item) => visibleKeys.includes(item.key));

  return (
    <Box h="100%" display="flex" flexDirection="column">
      {/* ส่วน Logo Header */}
      <Box display="flex" p={5} alignItems="center">
        {/* <Box
          w="30px"
          h="30px"
          bg="#FFF"
          rounded="10px"
          display="grid"
          placeItems="center"
          color="#103533"
          fontWeight="bold"
          fontSize="20px"
        >
          E
        </Box> */}
        <Box bg={'#FFF'} rounded={'lg'} p={1}>
          <Avatar size="xs" name="User" src="/eee.png" />
        </Box>
        <Box ml={1} fontSize="18px" color="#FFF">
          - Memo
        </Box>
      </Box>

      <Box borderBottom="1px solid rgba(255,255,255,0.1)" />

      {/* ส่วน Menu List */}
      <Box flex="1" overflowY="auto" py={4}>
        <Menu
          mode="inline"
          items={items}
          selectedKeys={[selectedKey]}
          defaultOpenKeys={['sub1']}
          theme="dark"
          style={{
            background: 'transparent',
            border: 'none',
            color: 'rgba(255,255,255,0.7)',
          }}
        />
      </Box>

      <Box borderTop="1px solid rgba(255,255,255,0.1)" mb={4} />

      {/* ส่วน User Profile & Logout */}
      <Box px={3} pb={4}>
        <Box
          w="100%"
          p={2}
          bg="rgba(0, 0, 0, 0.25)"
          borderRadius="16px"
          border="1px solid rgba(255, 255, 255, 0.05)"
          backdropFilter="blur(10px)"
        >
          {/* <Box
            display={'flex'}
            justifyContent={'center'}
            alignItems={'center'}
            my={3}
          >
            <Box
              p="2px"
              bgGradient="linear(to-br, #ffffff, #a0aec0)"
              rounded="full"
            >
              <Box bg={'#FFF'} rounded={'full'} p={1}>
                <Avatar size="sm" name="User" src="/eee.png" />
              </Box>
            </Box>

            <Box ml={3} overflow="hidden">
              <Box fontSize="xs" color="gray.400" fontWeight="medium">
                Hi !!
              </Box>
              <Box
                fontWeight="bold"
                fontSize={'lg'}
                color="white"
                isTruncated
                textShadow="0 2px 4px rgba(0,0,0,0.3)"
              >
                {account?.profile?.Role || 'User'}
              </Box>
            </Box>
          </Box>
          <Box borderBottom="1px solid rgba(255,255,255,0.1)" /> */}

          <Manual />
        </Box>
      </Box>

      <Global
        styles={`
        .ant-menu-dark.ant-menu-inline .ant-menu-item { color: #aeb9e1; }
        .ant-menu-dark .ant-menu-item-selected {
          background-color: rgba(243, 243, 243, 0.2) !important;
          color: white !important;
          border-left: 4px solid #fd0019 !important;
          padding-left: 20px !important;
        }
        .ant-menu-dark .ant-menu-item:hover {
          background-color: rgba(255, 255, 255, 0.1) !important;
          color: white !important;
        }
        .ant-menu-inline .ant-menu-item {
          margin: 4px 8px !important;
          border-radius: 8px !important;
          width: calc(100% - 16px) !important;
        }
        .ant-menu.ant-menu-sub.ant-menu-inline{
          background-color: rgba(0, 0, 0, 0.25) !important;
          border: 1px solid rgba(255, 255, 255, 0.05) !important;
          backdrop-filter: blur(10px) !important;
        }
        .ant-menu-submenu-title{
          padding-left: 25px !important;
        }
      `}
      />
    </Box>
  );
};

export default Sidebar;
