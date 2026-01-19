// ==================== Layout.jsx (ใช้ AntD Drawer + Responsive) ====================
import { useRef, useState, useEffect } from "react";
import { Box, Flex, HStack, IconButton, useMediaQuery } from "@chakra-ui/react";
import { Drawer } from "antd";
import { FiMenu } from "react-icons/fi";
import { IoNotifications } from "react-icons/io5";
import Sidebar from "./sidebar";
import { useLocation, Outlet, useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { IoMdLogOut } from "react-icons/io";
import { persistor } from "../store/index";
import { resetState } from "../store/actionDispatch";

const ROOTS = [
  "/homepage",
  "/workflow",
  "/report",
  "/review",
  "/approve",
  "/cc",
];
const getActiveRoot = (pathname) =>
  ROOTS.find((r) => pathname.startsWith(r)) ?? "";

const Layoutpage = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPageLoading, setIsPageLoading] = useState(false);
  const btnRef = useRef(null);
  const location = useLocation();
  // const history = useNavigate();
  const account = useSelector((state) => state.account);
  // const dispatch = useDispatch();
  const [selectedKey, setSelectedKey] = useState(
    getActiveRoot(location.pathname)
  );
  const dispatch = useDispatch();
  const history = useNavigate();

  // ✅ 991px = ตัดเป็น mobile/tablet
  const [isMobile] = useMediaQuery("(max-width: 991px)");
  const log = (...a) => console.log("[Layout]", ...a);

  const openDrawer = () => {
    log("Hamburger clicked", { isMobile, width: window.innerWidth });
    setIsOpen(true);
  };
  const closeDrawer = () => {
    log("closeDrawer()");
    setIsOpen(false);
  };

  // 🎯 ปิด Drawer เมื่อเปลี่ยน route + แสดง Loading Animation
  useEffect(() => {
    const active = getActiveRoot(location.pathname);
    setSelectedKey(active);

    // ✅ แสดง Loading Animation สวยๆ เมื่อเปลี่ยนหน้า
    setIsPageLoading(true);
    const loadingTimer = setTimeout(() => {
      setIsPageLoading(false);
    }, 500); // Loading 0.5 วินาที

    let timer;
    if (isOpen) {
      log(
        "Route changed to",
        location.pathname,
        "-> closing drawer with delay"
      );
      timer = setTimeout(() => setIsOpen(false), 200);
    }
    return () => {
      if (timer) clearTimeout(timer);
      clearTimeout(loadingTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // log เปิด/ปิด
  useEffect(() => {
    log(`Drawer ${isOpen ? "OPENED" : "CLOSED"}`);
  }, [isOpen]);

  // ให้ Sidebar เรียกตอนคลิกลิงก์
  const handleLinkClick = (path) => {
    log("Menu link clicked ->", path);
    setIsOpen(false);
  };

  // const onSignOutPress = async () => {
  //   await persistor.purge();
  //   dispatch(resetState());
  //   localStorage.removeItem('token');
  //   history('/');
  //   window.location.reload();
  // };
  const onSignOutPress = async () => {
    try {
      // ✅ เคลียร์ข้อมูล persist
      await persistor.purge();

      // ✅ รีเซ็ต state redux
      dispatch(resetState());

      // ✅ ลบ token
      localStorage.removeItem("token");

      // ✅ นำทางกลับหน้า login หรือหน้าแรก
      history("/", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <Flex h="100vh" overflow="hidden">
      {/* Sidebar (Desktop) */}
      <Box
        w="260px"
        bg="#174a48"
        color="white"
        position="fixed"
        h="100vh"
        overflowY="auto"
        boxShadow="2xl"
        display={{ base: "none", lg: "block" }}
      >
        <Sidebar selectedKey={selectedKey} onLinkClick={handleLinkClick} />
      </Box>

      {/* Drawer (Mobile/Tablet) — ใช้ AntD Drawer */}
      <Drawer
        open={isOpen}
        onClose={closeDrawer}
        placement="left"
        width={260}
        destroyOnClose
        maskClosable
        zIndex={2000}
        styles={{
          body: { padding: 0, background: "#103533" },
          header: { display: "none" }, // ไม่ต้องใช้ header ของ antd
        }}
        // 🧠 ถ้าต้องการให้ Drawer อยู่ใน DOM ปัจจุบัน (เลี่ยง aria-hidden บน #root):
        // getContainer={false}
        // หลังเปิด/ปิด
        afterOpenChange={(o) => log("afterOpenChange:", o)}
      >
        <Sidebar selectedKey={selectedKey} onLinkClick={handleLinkClick} />
      </Drawer>

      {/* Main */}
      <Box
        as="main"
        flex="1"
        ml={{ base: 0, lg: "260px" }}
        bg="gray.100"
        overflowY="auto"
      >
        {/* Header */}
        <Box
          bg="white"
          px={{ base: 4, md: 6 }}
          py={4}
          borderBottom="1px"
          borderColor="gray.200"
          position="sticky"
          top={0}
          zIndex={100}
          boxShadow="sm"
        >
          <Flex justify="space-between" align="center">
            {/* <HStack spacing={{ base: 2, md: 5 }}>
              <Box
                display={'flex'}
                justifyContent={'center'}
                alignItems={'center'}
                bg={'#174A48'}
                color={'#FFF'}
                borderRadius="md"
                _active={{
                  transform: 'translateY(0)',
                  boxShadow: 'none',
                }}
                w={'120px'}
                p={1}
              >
                <Box
                  bg={'#2B5C6C'}
                  color={'#FFF'}
                  p={1}
                  rounded={'10px'}
                  border={'1px'}
                >
                  <FaUser size={18} />
                </Box>

                <Box lineHeight="0.9" ml={2}>
                  <Box fontSize="xx-small" color="gray.200">
                    role :
                  </Box>
                  <Box fontWeight="600" fontSize={'15px'}>
                    {account?.profile?.Role}
                  </Box>
                </Box>
              </Box>
            </HStack> */}
            {/* <Manual /> */}

            <HStack spacing={{ base: 2, md: 4 }}>
              <IconButton
                ref={btnRef}
                icon={<FiMenu />}
                variant="ghost"
                onClick={openDrawer}
                aria-label="เปิดเมนู"
                display={{ base: "flex", lg: "none" }}
                fontSize="24px"
                _hover={{ bg: "gray.100" }}
              />
            </HStack>

            <HStack spacing={{ base: 2, md: 4 }}>
              <IconButton
                icon={<IoNotifications size={23} />}
                variant="ghost"
                borderRadius="lg"
                position="relative"
                aria-label="การแจ้งเตือน"
                bg="#E6E7FF"
                color="#767BFF"
                _hover={{ bg: "#D4D6FF" }}
                onClick={() => log("Notifications clicked")}
              >
                <Box
                  position="absolute"
                  top="6px"
                  right="6px"
                  w="8px"
                  h="8px"
                  bg="red.500"
                  borderRadius="full"
                  border="2px solid white"
                />
              </IconButton>

              <HStack spacing={3} display={{ base: "none", md: "flex" }}>
                <Box
                  bg="#103533"
                  color="#FFF"
                  p={1}
                  rounded="10px"
                  w="36px"
                  h="36px"
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                >
                  <Box fontWeight="bold">
                    {account?.profile?.EUserName
                      ? account.profile.EUserName.charAt(0).toUpperCase()
                      : ""}
                  </Box>
                </Box>
                <Box lineHeight="1.2">
                  <Box fontSize="sm" fontWeight="600">
                    {account?.profile?.EUserName}
                  </Box>
                  <Box fontSize="xs" color="gray.500">
                    {account?.profile?.Position}
                  </Box>
                </Box>
              </HStack>

              {/* //ในส่วน ของ responsive ตัวอักษรตัวแรก */}
              <Box
                bg="#103533"
                color="#FFF"
                p={1}
                rounded="10px"
                w="36px"
                h="36px"
                justifyContent="center"
                alignItems="center"
                display={{ base: "flex", md: "none" }}
              >
                <Box fontWeight="bold">
                  {account?.profile?.EUserName
                    ? account.profile.EUserName.trim().charAt(0).toUpperCase()
                    : ""}
                </Box>
              </Box>
              {/* //ในส่วน ของ responsive ตัวอักษรตัวแรก  */}

              <IconButton
                icon={<IoMdLogOut size={23} />}
                variant="ghost"
                borderRadius="lg"
                aria-label="ออกจากระบบ"
                bg="#FCE7E7"
                color="#E53E3E"
                _hover={{ bg: "#FAD4D4" }}
                onClick={onSignOutPress}
              />
            </HStack>
          </Flex>
        </Box>

        {/* Content Area with Loading Overlay */}
        <Box p={{ base: 4, md: 4 }} position="relative">
          {/* ✅ Loading Overlay สวยๆ */}
          {isPageLoading && (
            <Box
              position="fixed"
              top="0"
              left={{ base: 0, lg: "260px" }}
              right="0"
              bottom="0"
              bg="rgba(255, 255, 255, 0.9)"
              backdropFilter="blur(4px)"
              display="flex"
              flexDirection="column"
              alignItems="center"
              justifyContent="center"
              zIndex={999}
              animation="fadeIn 0.2s ease-out"
            >
              {/* Spinner Animation */}
              <Box
                w="50px"
                h="50px"
                border="4px solid #e2e8f0"
                borderTop="4px solid #174a48"
                borderRadius="50%"
                animation="spin 0.8s linear infinite"
              />
              <Box mt={4} color="#174a48" fontWeight="700" fontSize="sm">
                Loading...
              </Box>
            </Box>
          )}

          {/* Page Content */}
          <Box opacity={isPageLoading ? 0.3 : 1} transition="opacity 0.3s ease">
            {children ?? <Outlet />}
          </Box>
        </Box>

        {/* CSS Animation Keyframes */}
        <style>{`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }
        `}</style>
      </Box>
    </Flex>
  );
};

export default Layoutpage;
