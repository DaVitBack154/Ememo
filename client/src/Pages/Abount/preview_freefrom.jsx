/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useParams, NavLink } from "react-router-dom";
import {
  ChakraProvider,
  Box,
  VStack,
  HStack,
  Text,
  Spinner,
  Flex,
  Button,
} from "@chakra-ui/react";
import Swal from "sweetalert2";
import { Drawer, Form, Input } from "antd";
import axiosConfig from "../../utils/axiosConfig";
import { useSelector } from "react-redux";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import "dayjs/locale/th";
import SendButton from "../../Components/SendButton";
import { RiHome5Fill } from "react-icons/ri";
import { MdEditSquare } from "react-icons/md";
import { FaFile } from "react-icons/fa6";
import { IoIosApps } from "react-icons/io";
import { MdModeEdit } from "react-icons/md";
import { IoIosSend } from "react-icons/io";
import Table_History from "../Table/table_history";
import FileDocument from "../../Components/filedocument";
import { IoDocumentAttach } from "react-icons/io5";
import { FaCircleCheck } from "react-icons/fa6";
import { MdCancel } from "react-icons/md";
import { FaHistory } from "react-icons/fa";
import { FaCheck } from "react-icons/fa";
const { TextArea } = Input;
import SLAStatusBadge from "../../Components/SLAStatusBadge";
import { IoTimeSharp } from "react-icons/io5";

dayjs.extend(utc);
dayjs.locale("th");

// =====================================================================
// 1. Config (ต้องเท่ากับ Editor Onlineword.js เป๊ะๆ)
// =====================================================================
const mmToPx = (mm) => (mm * 96) / 25.4;
const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;

const PAGE_W_PX = mmToPx(A4_WIDTH_MM);
const PAGE_H_PX = mmToPx(A4_HEIGHT_MM);

const MARGIN_MM = 20;
const HEADER_MM = 56;
const FOOTER_MM = 46;

const EDITOR_CONTENT_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,700&display=swap');

  .editor-content-root {
    background-color: #fff;
    font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif;
    font-size: 11pt;
    line-height: 1.4;
    width: ${PAGE_W_PX}px;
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
  .editor-content-root p { margin: 0; padding: 0; margin-bottom: 0px; }
  .editor-content-root table { border-collapse: collapse; width: 100%; }
  .editor-content-root td, .editor-content-root th { border: 1px solid #000; padding: 6px; vertical-align: top; }
  .editor-content-root img { max-width: 100%; height: auto; }
  
  /* ✅ Heading styles - ให้ตรงกับ TinyMCE */
  .editor-content-root h1 { font-size: 2em; font-weight: bold; margin: 0.67em 0; font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif; }
  .editor-content-root h2 { font-size: 1.5em; font-weight: bold; margin: 0.83em 0; font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif; }
  .editor-content-root h3 { font-size: 1.17em; font-weight: bold; margin: 1em 0; font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif; }
  .editor-content-root h4 { font-size: 1em; font-weight: bold; margin: 1.33em 0; font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif; }
  .editor-content-root h5 { font-size: 0.83em; font-weight: bold; margin: 1.67em 0; font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif; }
  .editor-content-root h6 { font-size: 0.67em; font-weight: bold; margin: 2.33em 0; font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif; }
  
  /* ✅ รองรับ font-size จาก TinyMCE (inline styles) */
  .editor-content-root * { font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif !important; }
`;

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
        Math.min(containerW, viewportW) - sidePadding * 2,
      );
      const next = Math.min(1, available / pageWidth);
      if (Math.abs(next - scale) > 0.001) setScale(next);
    };
    update();
    const ro = new ResizeObserver(update);
    if (wrapRef.current) ro.observe(wrapRef.current);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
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
          transformOrigin: "top center",
          width: `${pageWidth}px`,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

const Watermark = () => (
  <Box
    position="absolute"
    top="50%"
    left="50%"
    transform="translate(-50%, -50%) rotate(-45deg)"
    fontSize="80px"
    fontWeight="bold"
    color="rgba(200, 200, 200, 0.35)"
    border="8px solid rgba(200, 200, 200, 0.35)"
    borderRadius="20px"
    p={4}
    zIndex={2}
    pointerEvents="none"
    userSelect="none"
    whiteSpace="nowrap"
  >
    DRAFT
  </Box>
);

// ===== Header Component =====
const Header = ({ memo, extra, enName }) => {
  if (!memo) return null;

  const getNamesByRole = (role) => {
    if (memo.participants && Array.isArray(memo.participants)) {
      const list = memo.participants.filter((p) => p.role === role);
      if (list.length > 0) {
        return list
          .map((item) => {
            // ✅ ใช้ shortName ถ้ามี ถ้าไม่มีให้ใช้ name
            const displayName = item.shortName || item.name;
            const pos = item.position ? ` (${item.position})` : "";
            return `${displayName}${pos}`;
          })
          .join(", ");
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
          <Text fontWeight="bold" fontSize={"20px"}>
            INTERNAL MEMORANDUM
          </Text>
          {memo?.companyName === "CFAA" || memo?.companyName === "CFAM" ? (
            <img src="/cfam.png" alt="CFAM Logo" width="110" />
          ) : memo?.companyName === "RWAY" ? (
            <img src="/rway.png" alt="" width={"110"} />
          ) : memo?.companyName === "COURT" ? (
            <img src="/courts.png" alt="" width={"110"} />
          ) : (
            <img src="/chase.png" alt="" width={"110"} />
          )}
        </HStack>

        <VStack
          align="start"
          spacing={1}
          fontSize={"14px"}
          w="full"
          lineHeight="1.3"
          fontFamily='"Sarabun", sans-serif'
        >
          <Box display={"flex"} w={"100%"}>
            <Box w={"8%"} fontFamily='"Sarabun", sans-serif'>
              Date
            </Box>
            <Box w={"92%"}>
              :&nbsp;&nbsp;
              {memo.memoDate
                ? `${dayjs(memo.memoDate).locale("th").format("DD MMMM")} ${
                    dayjs(memo.memoDate).year() + 543
                  }`
                : "-"}
            </Box>
          </Box>
          <Box display={"flex"} w={"100%"} fontFamily='"Sarabun", sans-serif'>
            <Box w={"8%"}>Ref</Box>
            <Box w={"92%"}>:&nbsp;&nbsp;{memo?.memoNo}</Box>
          </Box>

          <Box display={"flex"} w={"100%"} fontFamily='"Sarabun", sans-serif'>
            <Box w={"8%"}>To</Box>
            <Box w={"92%"}>
              :&nbsp;&nbsp;
              {(() => {
                // ✅ ลองดึงจาก participants ก่อน
                if (memo.participants && Array.isArray(memo.participants)) {
                  const approver = memo.participants.find(
                    (p) => p.role === "Approver",
                  );
                  if (approver) {
                    const displayName = approver.shortName || approver.name;
                    const position = approver.position || "";
                    return position
                      ? `${displayName} (${position})`
                      : displayName;
                  }
                }
                // Fallback ไป toText
                if (!memo.toText) return "";
                const parts = memo.toText.split(",");
                const name = parts[0] || "";
                const position = parts[1] || "";
                const shortName = parts[4] || ""; // ✅ shortName อยู่ตำแหน่งที่ 5
                const displayName = shortName || name;
                return position ? `${displayName} (${position})` : displayName;
              })()}
            </Box>
          </Box>

          <Box display={"flex"} w={"100%"} fontFamily='"Sarabun", sans-serif'>
            <Box w={"8%"}>From</Box>
            <Box w={"92%"}>:&nbsp;&nbsp;{enName}</Box>
          </Box>

          <Box display={"flex"} w={"100%"} fontFamily='"Sarabun", sans-serif'>
            <Box w={"8%"}>CC</Box>
            <Box w={"92%"}>
              :&nbsp;&nbsp;
              {(() => {
                const newCC = getNamesByRole("CC");
                if (newCC) return newCC;
                if (!memo.ccText) return "-";
                try {
                  const list = JSON.parse(memo.ccText);
                  if (Array.isArray(list) && list.length > 0) {
                    return list
                      .map((item) => `${item.name} (${item.position})`)
                      .join(", ");
                  }
                  return "-";
                } catch (e) {
                  console.log(e);
                  return memo.ccText;
                }
              })()}
            </Box>
          </Box>

          <Box
            display={"flex"}
            mb={1}
            w={"100%"}
            fontFamily='"Sarabun", sans-serif'
          >
            <Box w={"8%"}>RE</Box>
            <Box w={"92%"} display={"flex"}>
              <Box minW={"10px"}>:</Box>{" "}
              <Box sx={{ wordBreak: "break-word", whiteSpace: "pre-wrap" }}>
                {memo?.reText || ""}
              </Box>
            </Box>
          </Box>
        </VStack>
        <Box borderBottom="1px solid #e4e3e3" w="100%" mt={1} />
      </VStack>
    </Box>
  );
};

// ===== Footer Component (Auto Hide Reviewer) =====
const Footer = ({ page, count, memo, enName, fromName }) => {
  // ✅ ดึง Reviewer จาก MemoParticipant
  let reviewers = [];
  if (memo?.participants && Array.isArray(memo.participants)) {
    reviewers = memo.participants
      .filter((p) => p.role === "Reviewer")
      .sort((a, b) => (a.seq || 0) - (b.seq || 0));
  }

  // ✅ ดึง Approver จาก MemoParticipant
  let approver = null;
  if (memo?.participants && Array.isArray(memo.participants)) {
    approver = memo.participants.find((p) => p.role === "Approver");
  }

  const isLegacy = !memo?.participants || memo.participants.length === 0;
  const hasReviewer = reviewers.length > 0 || (isLegacy && memo?.name_review);

  // ✅ ใช้ข้อมูลจาก Approver participant หรือ fallback ไป legacy
  const approverName =
    approver?.shortName || approver?.name || memo?.name_approve;
  const isApproved =
    approver?.status === "Approve" ||
    approver?.status === "Approved" ||
    memo?.status_approve === "Approve" ||
    memo?.status_Ememo === "Completed";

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
        <Box w="full" fontFamily="THSarabunNew, sans-serif" fontSize={"14px"}>
          <Box fontFamily="THSarabunNew, sans-serif">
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
            <VStack w="30%" align="center" minW="150px">
              <Box
                lineHeight="0.8"
                mb="2px"
                fontFamily="'Freestyle Script', cursive"
                fontSize="30px"
                fontWeight="normal"
              >
                {fromName}
              </Box>
              <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
              <Box lineHeight="1.1" mt="2px" fontSize="12px">
                ({fromName})
              </Box>
              <Box lineHeight="1.1" fontSize="12px">
                ผู้เตรียมและนำเสนอ
              </Box>
            </VStack>

            {hasReviewer && (
              <>
                {isLegacy ? (
                  <VStack w="30%" align="center" minW="150px">
                    <Box
                      lineHeight="0.8"
                      mb="2px"
                      fontFamily="'Freestyle Script', cursive"
                      fontSize="30px"
                      fontWeight="normal"
                    >
                      {memo?.status_review === "Completed" ||
                      memo?.status_approve === "Approve" ||
                      memo?.status_Ememo === "Completed" ? (
                        memo.name_review || "Signed"
                      ) : (
                        <Box>&nbsp;</Box>
                      )}
                    </Box>
                    <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
                    <Box lineHeight="1.1" mt="2px" fontSize="12px">
                      ({memo?.name_review || "Reviewer"})
                    </Box>
                    <Box lineHeight="1.1" fontSize="12px">
                      ผู้ตรวจทาน
                    </Box>
                  </VStack>
                ) : (
                  reviewers.map((rev, index) => (
                    <VStack key={index} w="30%" align="center" minW="150px">
                      <Box
                        lineHeight="0.8"
                        mb="2px"
                        fontFamily="'Freestyle Script', cursive"
                        fontSize="30px"
                        fontWeight="normal"
                        color={
                          rev.status === "Accept" || rev.status === "Approved"
                            ? "black"
                            : "transparent"
                        }
                      >
                        {rev.status === "Accept" || rev.status === "Approved"
                          ? rev.shortName || rev.name || "Signed"
                          : "Pending"}
                      </Box>
                      <Box
                        borderTop="1px solid #000"
                        w="80%"
                        mx="auto"
                        mt={1}
                      />
                      <Box lineHeight="1.1" mt="2px" fontSize="12px">
                        ({rev.shortName || rev.name})
                      </Box>
                      <Box lineHeight="1.1" fontSize="12px">
                        ผู้ตรวจทาน
                      </Box>
                    </VStack>
                  ))
                )}
              </>
            )}

            {/* ✅ Approver - ดึงจาก MemoParticipant */}
            <VStack w="30%" align="center" minW="150px">
              <Box
                lineHeight="0.8"
                mb="2px"
                fontFamily="'Freestyle Script', cursive"
                fontSize="30px"
                fontWeight="normal"
              >
                {isApproved ? approverName || "Signed" : <Box>&nbsp;</Box>}
              </Box>
              <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
              <Box lineHeight="1.1" mt="2px" fontSize="12px">
                ({approverName || "Approver"})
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

// ===== WordDoc Logic =====
function WordDoc({ htmlContent, memo, extra, enName, fromName }) {
  const measureRef = useRef(null);
  const dbTotalPages = extra?.totalPages ? parseInt(extra.totalPages, 10) : 0;
  const [totalPages, setTotalPages] = useState(dbTotalPages || 1);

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
  const showWatermark =
    !memo?.status_Ememo ||
    memo?.status_Ememo === "draft" ||
    memo?.status_Ememo === "Draft";

  return (
    <>
      <style>{EDITOR_CONTENT_CSS}</style>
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
              {showWatermark && <Watermark />}
              {HeaderComponent}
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
              <Footer
                page={i + 1}
                count={totalPages}
                memo={memo}
                enName={enName}
                fromName={fromName}
              />
            </Box>
          </ScaledA4>
        ))}
      </VStack>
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
  const [sendingMemo, setSendingMemo] = useState(false);
  const [loading, setLoading] = useState(false);
  const account = useSelector((state) => state.account);
  // ดึง role จาก MemoParticipant แทน Redux (หาจาก userId หรือ email ที่ตรงกับ user login)
  const userID = account?.profile?.UserID || "";
  const userEmail = account?.profile?.EmailName || "";

  // หา role ของ user ใน memo นี้ (จาก participants)
  const role = useMemo(() => {
    // ✅ เช็คก่อนว่า user เป็นคนสร้าง memo นี้หรือไม่ (จาก fromText)
    // fromText format: "userID,name,email,position,shortName"
    if (memo?.fromText) {
      const fromParts = memo.fromText.split(",");
      const fromUserId = fromParts[0] || "";
      const fromEmail = fromParts[2] || "";
      // ถ้า user login ตรงกับ fromText แสดงว่าเป็น Requestor
      if (fromUserId === userID || fromEmail === userEmail) {
        return "requestor";
      }
    }

    // ถ้ามี participants ให้หาจาก participants
    if (
      memo?.participants &&
      Array.isArray(memo.participants) &&
      memo.participants.length > 0
    ) {
      // หา participant ที่ตรงกับ user login
      const myParticipant = memo.participants.find(
        (p) => p.userId === userID || p.email === userEmail,
      );
      if (myParticipant) {
        // แปลง role จาก DB ให้ตรงกับที่ใช้ใน UI
        const dbRole = myParticipant.role;
        if (dbRole === "Reviewer") return "review";
        if (dbRole === "CC") return "cc";
        if (dbRole === "Approver") return "approver";
        if (dbRole === "Requestor") return "requestor";
      }
    }

    // ✅ Fallback: ถ้า Redux Role เป็น "user" หรือไม่ตรงกับ role ที่รู้จัก ให้เป็น requestor
    const reduxRole = account?.profile?.Role?.toLowerCase() || "";
    if (reduxRole === "reviewer" || reduxRole === "review") return "review";
    if (reduxRole === "cc") return "cc";
    if (reduxRole === "approver" || reduxRole === "approve") return "approver";
    // Default: user, requestor หรืออื่นๆ ให้เป็น requestor
    return "requestor";
  }, [
    memo?.fromText,
    memo?.participants,
    userID,
    userEmail,
    account?.profile?.Role,
  ]);

  const [form] = Form.useForm();
  const [openhistoryDocument, setOpenhistoryDocument] = useState(false);
  const [openfrom, setOpenfrom] = useState(false);
  const [openfile, setOpenfile] = useState(false);
  const [ccactionbtn, setccactionbtn] = useState("");
  const [reviewactionbtn, setreviewactionbtn] = useState("");
  const [approveactionbtn, setapproveactionbtn] = useState("");
  const [userbtn, setuserbtn] = useState("");

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      try {
        const { data } = await axiosConfig.get(`/getmemo_id/${id}`);
        if (data?.status) {
          const memoData = data.data;
          setMemo(memoData);

          // ✅ เพิ่มตรงนี้: ถ้าสถานะเป็น Return/Editfrom ให้ setuserbtn รอไว้เลย
          // เพื่อให้ Form รู้ว่าถ้ายูเซอร์กด Save นี่คือการส่งแบบ Editfrom นะ
          if (
            memoData.status_Ememo === "Return" ||
            memoData.status_Ememo === "Editfrom"
          ) {
            setuserbtn("Editfrom");
          }
        }
      } catch (err) {
        console.error("fetch error", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  // fromText format: "userID,name,email,position,shortName"
  const fromText = memo?.fromText || "";
  const fromParts = fromText.split(",");
  const fromUserId = fromParts[0] || "";
  const fromNameRaw = fromParts[1] || "";
  const fromEmail = fromParts[2] || "";
  const fromPosition = fromParts[3] || "";
  const fromShortNameRaw = fromParts[4] || ""; // ✅ shortName อยู่ตำแหน่งที่ 5

  // ✅ ลองดึง shortName จาก participants ก่อน
  let fromName = fromShortNameRaw || fromNameRaw;
  if (memo?.participants && Array.isArray(memo.participants)) {
    const requestor = memo.participants.find((p) => p.role === "Requestor");
    if (requestor) {
      fromName = requestor.shortName || requestor.name || fromName;
    }
  }

  // แสดงเป็น "name(position)" หรือ "name" ถ้าไม่มี position
  const enName = fromPosition ? `${fromName}\u00A0(${fromPosition})` : fromName;

  function toExtraObject(extraData) {
    if (!extraData) return {};
    let v = extraData;
    try {
      if (typeof v === "string") v = JSON.parse(v);
      if (typeof v === "string") v = JSON.parse(v);
    } catch (e) {
      console.log(e);
      return {};
    }
    return v && typeof v === "object" ? v : {};
  }

  const extra = useMemo(
    () => toExtraObject(memo?.extraData),
    [memo?.extraData],
  );
  const htmlContent = extra?.detail ?? "-";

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
      .print-container { position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; margin: 0 !important; padding: 0 !important; display: block !important; }
      .print-container .scaled-wrapper-outer, .print-container .scaled-wrapper-inner { position: relative !important; display: block !important; width: auto !important; height: auto !important; transform: none !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; flex: none !important; }
      .print-container .page { width: 210mm !important; height: 297mm !important; margin: 0 auto !important; box-shadow: none !important; border: none !important; border-radius: 0 !important; background: white !important; page-break-after: always !important; break-after: page !important; overflow: hidden !important; position: relative !important; }
      .print-container > div:last-child .page { page-break-after: auto !important; break-after: auto !important; }
      .no-print { display: none !important; }
    }
  `;

  const showDrawerHistory = () => setOpenhistoryDocument(true);
  const openFromDrawer = () => setOpenfrom(true);
  const openFileDrawer = () => setOpenfile(true);
  const onClose = () => {
    setOpenhistoryDocument(false);
    setOpenfrom(false);
    setOpenfile(false);
  };

  // =================== Handlers ===================
  // const handleDraft = async () => {
  //   try {
  //     setSubmitting(true);
  //     const result = await Swal.fire({
  //       title: 'ยืนยันการบันทึกเป็น Draft?',
  //       text: 'คุณต้องการบันทึกเมโมฉบับนี้เป็นฉบับร่างหรือไม่',
  //       icon: 'question',
  //       showCancelButton: true,
  //       confirmButtonText: 'ยืนยัน',
  //       cancelButtonText: 'ยกเลิก',
  //       confirmButtonColor: '#103533',
  //       cancelButtonColor: '#dc2626',
  //       allowOutsideClick: false,
  //       allowEscapeKey: false,
  //       allowEnterKey: false,
  //     });
  //     if (!result.isConfirmed) {
  //       setSubmitting(false);
  //       return;
  //     }
  //     const res = await axiosConfig.put(`/update_typeMemo/${id}`, {
  //       typesent: 'draft',
  //     });
  //     if (res.data?.status) {
  //       await Swal.fire({
  //         icon: 'success',
  //         text: 'บันทึกเมโมเป็น Draft เรียบร้อยแล้ว',
  //         timer: 1500,
  //         showConfirmButton: false,
  //       });
  //       navigate('/homepage');
  //     } else {
  //       Swal.fire({
  //         icon: 'error',
  //         title: 'เกิดข้อผิดพลาด',
  //         text: res.data?.msg || 'ไม่สามารถบันทึก Draft ได้',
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

  const handleSentFlow = async () => {
    if (submitting) return;
    let companyCodeToSend = memo?.companyName;
    if (companyCodeToSend === "CFAA") companyCodeToSend = "CFAM";
    if (!companyCodeToSend) {
      Swal.fire({
        icon: "warning",
        title: "กรุณาเลือกบริษัท",
        text: "ไม่พบข้อมูลบริษัท (Company Code)",
      });
      return;
    }
    Swal.fire({
      title: "ยืนยันการส่งเพื่อขออนุมัติ?",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "ยืนยันส่ง",
      cancelButtonText: "ยกเลิก",
      confirmButtonColor: "#0E4A4F",
      cancelButtonColor: "#dc2626",
    }).then(async (result) => {
      if (!result.isConfirmed) return;
      setSubmitting(true);
      setSendingMemo(true);
      Swal.fire({
        title: "กำลังดำเนินการ...",
        text: "กรุณารอสักครู่ ห้ามปิดหน้านี้",
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
          Swal.showLoading();
        },
      });
      try {
        const res = await axiosConfig.put(`/update_typeMemo/${id}`, {
          typesent: "sent",
          companyCode: companyCodeToSend,
        });
        if (res.data?.status) {
          Swal.fire({
            icon: "success",
            text: "ส่งเพื่ออนุมัติเรียบร้อย",
            timer: 1500,
            showConfirmButton: false,
            willClose: () => navigate("/homepage"),
          });
        } else {
          Swal.fire({
            icon: "error",
            title: "เกิดข้อผิดพลาด",
            text: res.data?.msg || "Backend ตีกลับ",
          });
        }
      } catch (err) {
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาด",
          text: err.response?.data?.msg || err.message,
        });
      } finally {
        setSubmitting(false);
        setSendingMemo(false);
      }
    });
  };

  const handleAction = async (actionType, formValues, actionValue) => {
    try {
      setSubmitting(true);
      const result = await Swal.fire({
        title: "ยืนยันข้อมูลถูกต้อง",
        text: "ต้องการดำเนินการต่อหรือไม่?",
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "ยืนยัน",
        cancelButtonText: "ยกเลิก",
        confirmButtonColor: "#103533",
        cancelButtonColor: "#dc2626",
      });
      if (!result.isConfirmed) {
        setSubmitting(false);
        return;
      }

      const name = account?.profile?.EUserName || "";
      const email = account?.profile?.EmailName || "";
      const userID_Flow = account?.profile?.UserID || "";
      const payload = { email: email, userID_Flow: userID_Flow };
      let redirectPath = "";

      // --- Reviewer ---
      if (actionType === "review") {
        const status_FromReview = actionValue || formValues?.status_review;
        payload.status_review = status_FromReview;
        payload.name_review = name;
        if (formValues?.remark_review)
          payload.remark_review = formValues.remark_review;
        if (status_FromReview === "Accept")
          payload.status_Ememo = "Pending_approve";
        if (status_FromReview === "Revert") payload.status_Ememo = "Return";
        if (status_FromReview === "Reject") payload.status_Ememo = "Rejected";
        redirectPath = "/review";
      }

      // --- CC ---
      if (actionType === "cc" || actionType === "user_c_r") {
        const status_FromCC = actionValue || formValues?.status_cc;
        payload.status_cc = status_FromCC;
        payload.name_cc = name;
        if (formValues?.remark_cc) payload.remark_cc = formValues.remark_cc;
        if (status_FromCC === "Accept")
          payload.status_Ememo = "Pending_approve";
        if (status_FromCC === "Revert") payload.status_Ememo = "Return";
        if (status_FromCC === "Reject") payload.status_Ememo = "Rejected";
        redirectPath = "/cc";
      }

      // --- Approver ---
      if (actionType === "approve") {
        const status_fromApprove = actionValue || formValues?.status_approve;
        payload.status_approve = status_fromApprove;
        payload.name_approve = name;
        if (formValues?.remark_approve)
          payload.remark_approve = formValues.remark_approve;
        if (status_fromApprove === "Approve") {
          payload.status_Ememo = "Completed";
        } else if (status_fromApprove === "Revert") {
          payload.status_Ememo = "Return";
        } else if (status_fromApprove === "Reject") {
          payload.status_Ememo = "Rejected";
        }
        redirectPath = "/approve";
      }

      // --- Requestor ---
      if (actionType === "requestor") {
        const status_FromUser = actionValue; // Editfrom
        let hasReviewer = false;
        let hasCC = false;

        // เช็ค Reviewer จากระบบใหม่และเก่า
        if (memo?.participants && Array.isArray(memo?.participants)) {
          hasReviewer = memo.participants.some((p) => p.role === "Reviewer");
          hasCC = memo.participants.some((p) => p.role === "CC");
        } else {
          // Fallback: เช็คจาก legacy fields
          if (memo?.reviewText) {
            try {
              const reviews = JSON.parse(memo.reviewText);
              if (Array.isArray(reviews) && reviews.length > 0)
                hasReviewer = true;
            } catch (e) {
              console.log(e);
              if (memo.reviewText.trim().length > 0) hasReviewer = true;
            }
          }
          if (memo?.ccText) {
            try {
              const ccList = JSON.parse(memo.ccText);
              if (Array.isArray(ccList) && ccList.length > 0) hasCC = true;
            } catch (e) {
              console.log(e);
              if (memo.ccText.trim().length > 0) hasCC = true;
            }
          }
        }

        if (status_FromUser === "Editfrom") {
          // ✅ เช็คทั้ง Reviewer และ CC
          if (hasReviewer) {
            payload.status_Ememo = "Pending_review";
          } else if (hasCC) {
            payload.status_Ememo = "Pending_cc";
          } else {
            // ไม่มีทั้ง Reviewer และ CC → ไปที่ Approver เลย
            payload.status_Ememo = "Pending_approve";
          }
        } else {
          payload.status_Ememo = status_FromUser;
        }
        if (formValues?.remark_user)
          payload.remark_user = formValues.remark_user;
        redirectPath = "/homepage";
      }

      const res = await axiosConfig.put(`/updatememo/${id}`, payload);
      if (res.data?.status) {
        await Swal.fire({
          icon: "success",
          text: "บันทึกข้อมูลเรียบร้อยแล้ว",
          timer: 1500,
          showConfirmButton: false,
        });
        navigate(redirectPath);
      } else {
        Swal.fire({
          icon: "error",
          title: "เกิดข้อผิดพลาด",
          text: res.data?.msg || "ไม่สามารถบันทึกได้",
        });
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "เกิดข้อผิดพลาด",
        text: err.response?.data?.msg || err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onFinish = (values) => {
    if (role === "review") {
      handleAction("review", values, reviewactionbtn);
      return;
    }
    if (role === "cc" || role === "user_c_r") {
      handleAction("cc", values, ccactionbtn);
      return;
    }
    if (role === "approver") {
      handleAction("approve", values, approveactionbtn);
    }
    if (role === "requestor") {
      handleAction("requestor", values, userbtn);
    }
  };

  return (
    <ChakraProvider>
      <style>{printCss}</style>
      <Box bg="#F7FAFC" minH="100vh" p={1}>
        <VStack spacing={2} align="center" mt={2}>
          <Box
            className="no-print"
            position="fixed"
            top="100px"
            left="20px"
            zIndex={999}
          >
            {role === "requestor" ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                  <Box display={"flex"} justifyContent={"start"}>
                    <NavLink to="/homepage">
                      <SendButton
                        bg="#0E4A4F"
                        color="white"
                        icon={<RiHome5Fill size={20} />}
                        w={"100px"}
                      >
                        <Box as="span">Home</Box>
                      </SendButton>
                    </NavLink>
                  </Box>
                  {memo?.status_Ememo && (
                    <Box mt={2}>
                      <SendButton
                        onClick={showDrawerHistory}
                        isDisabled={submitting}
                        bg="#0E4A4F"
                        color="white"
                        icon={<FaHistory size={16} />}
                        w={"100px"}
                      >
                        <Box as="span">History</Box>
                      </SendButton>
                    </Box>
                  )}
                </Box>
                {/* User Action */}
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                    {memo?.status_Ememo === "Completed" ? (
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
                            bg: "#0E5559",
                            cursor: "default",
                            opacity: 1,
                            boxShadow: "none",
                          }}
                          _hover={{ bg: "#0E5559" }}
                        >
                          <Box
                            color={"gray.300"}
                            display="flex"
                            alignItems="center"
                          >
                            <FaCheck size={18} />
                          </Box>
                          <Box ml={2} fontSize={"small"} fontWeight="bold">
                            Completed
                          </Box>
                        </Button>
                      </Box>
                    ) : (
                      <>
                        {/* //ปุ่ม Edit */}
                        <Box mt={3}>
                          <NavLink to={`/update_form/${id}`}>
                            <SendButton
                              bg="#0E5559"
                              color="white"
                              icon={<MdModeEdit size={20} />}
                              w={"100px"}
                              isDisabled={
                                memo?.status_Ememo === "Pending_review" ||
                                memo?.status_Ememo === "Pending_cc" ||
                                memo?.status_Ememo === "Pending_approve"
                              }
                            >
                              <Box as="span">Edit</Box>
                            </SendButton>
                          </NavLink>
                        </Box>

                        {/* //ปุ่ม Send */}
                        {!memo?.memoNo && (
                          <Box mt={3}>
                            <SendButton
                              onClick={handleSentFlow}
                              isDisabled={submitting}
                              bg="#0E5559"
                              color="white"
                              icon={<IoIosSend size={24} />}
                              w={"100px"}
                            >
                              {sendingMemo ? (
                                <>
                                  <Spinner size="sm" mr={2} />
                                  <Box as="span">Sending...</Box>
                                </>
                              ) : (
                                <Box as="span">Send</Box>
                              )}
                            </SendButton>
                          </Box>
                        )}
                        {/* //ปุ่ม ส่งเอกสารอีกรอบเวลาถูก return */}
                        {/* ก้อนที่ 2: มีเลข Memo แล้ว และ สถานะถูกต้อง */}
                        {memo?.memoNo &&
                          (memo?.status_Ememo === "Return" ||
                            memo?.status_Ememo === "Editfrom") && (
                            <Box mt={3}>
                              <SendButton
                                onClick={() => {
                                  setuserbtn("Editfrom");
                                  openFromDrawer();
                                }}
                                isDisabled={submitting}
                                bg="#0E5559"
                                color="white"
                                icon={<IoIosSend size={24} />}
                                w={"100px"}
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
                      </>
                    )}
                  </Box>
                </Box>
              </>
            ) : role === "review" ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                    <NavLink to="/review">
                      <SendButton
                        bg="#0E4A4F"
                        color="white"
                        icon={<RiHome5Fill size={20} />}
                        w={"100px"}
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
                          w={"100px"}
                        >
                          <Box as="span">History</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                    {memo?.status_Ememo === "Completed" ? (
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
                            bg: "#0E5559",
                            cursor: "default",
                            opacity: 1,
                            boxShadow: "none",
                          }}
                          _hover={{ bg: "#0E5559" }}
                        >
                          <Box
                            color={"gray.300"}
                            display="flex"
                            alignItems="center"
                          >
                            <FaCheck size={18} />
                          </Box>
                          <Box ml={2} fontSize={"small"} fontWeight="bold">
                            Completed
                          </Box>
                        </Button>
                      </Box>
                    ) : (
                      <>
                        <Box mt={4}>
                          {memo?.status_Ememo && (
                            <SendButton
                              onClick={() => {
                                handleAction("review", null, "Accept");
                              }}
                              // isDisabled={submitting}
                              bg="#0E4A4F"
                              color="white"
                              icon={<FaCircleCheck size={20} />}
                              w={"100px"}
                              isDisabled={
                                memo?.status_Ememo === "Pending_cc" ||
                                memo?.status_Ememo === "Pending_approve" ||
                                submitting
                              }
                            >
                              <Box as="span">Accept</Box>
                            </SendButton>
                          )}
                        </Box>
                        <Box mt={4}>
                          {memo?.status_Ememo && (
                            <SendButton
                              onClick={() => {
                                setreviewactionbtn("Revert");
                                openFromDrawer();
                              }}
                              bg="#0E4A4F"
                              color="white"
                              icon={<MdEditSquare size={18} />}
                              w={"100px"}
                              isDisabled={
                                memo?.status_Ememo === "Pending_cc" ||
                                memo?.status_Ememo === "Pending_approve" ||
                                submitting
                              }
                            >
                              <Box as="span">Revert</Box>
                            </SendButton>
                          )}
                        </Box>
                        <Box mt={4}>
                          {memo?.status_Ememo && (
                            <SendButton
                              onClick={() => {
                                setreviewactionbtn("Reject");
                                openFromDrawer();
                              }}
                              bg="#0E4A4F"
                              color="white"
                              icon={<MdCancel size={20} />}
                              w={"100px"}
                              isDisabled={
                                memo?.status_Ememo === "Pending_cc" ||
                                memo?.status_Ememo === "Pending_approve" ||
                                submitting
                              }
                            >
                              <Box as="span">Reject</Box>
                            </SendButton>
                          )}
                        </Box>
                      </>
                    )}
                  </Box>
                </Box>
              </>
            ) : role === "cc" ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                    <NavLink to="/cc">
                      <SendButton
                        bg="#0E4A4F"
                        color="white"
                        icon={<RiHome5Fill size={20} />}
                        w={"100px"}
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
                          w={"100px"}
                        >
                          <Box as="span">History</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                      // ✅ เช็คสถานะรายคน (ระบบใหม่)
                      const myUserID = account?.profile?.UserID;
                      const myEmail = account?.profile?.EmailName;
                      const myName = account?.profile?.EUserName;
                      let myStatus = "Pending";

                      if (
                        memo?.participants &&
                        Array.isArray(memo.participants)
                      ) {
                        const me = memo.participants.find(
                          (p) =>
                            p.role === "CC" &&
                            ((p.userId && p.userId === myUserID) ||
                              (p.email && p.email === myEmail) ||
                              p.name === myName),
                        );
                        if (me) myStatus = me.status;
                      } else if (
                        memo?.status_cc === "Completed" ||
                        memo?.status_Ememo === "Completed"
                      ) {
                        myStatus = "Accept";
                      }

                      if (myStatus === "Accept" || myStatus === "Approved") {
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
                                bg: "#0E5559",
                                cursor: "default",
                                opacity: 1,
                                boxShadow: "none",
                              }}
                              _hover={{ bg: "#0E5559" }}
                            >
                              <Box
                                color={"gray.300"}
                                display="flex"
                                alignItems="center"
                              >
                                <FaCheck size={18} />
                              </Box>
                              <Box ml={2} fontSize={"small"} fontWeight="bold">
                                Completed
                              </Box>
                            </Button>
                          </Box>
                        );
                      } else {
                        return (
                          <>
                            <Box mt={4}>
                              <SendButton
                                onClick={() => {
                                  handleAction("cc", null, "Accept");
                                }}
                                isDisabled={
                                  submitting ||
                                  memo?.status_Ememo !== "Pending_cc"
                                }
                                bg="#0E4A4F"
                                color="white"
                                icon={<FaCircleCheck size={20} />}
                                w={"100px"}
                              >
                                <Box as="span">Accept</Box>
                              </SendButton>
                            </Box>
                            <Box mt={4}>
                              <SendButton
                                onClick={() => {
                                  setccactionbtn("Revert");
                                  openFromDrawer();
                                }}
                                isDisabled={
                                  submitting ||
                                  memo?.status_Ememo !== "Pending_cc"
                                }
                                bg="#0E4A4F"
                                color="white"
                                icon={<MdEditSquare size={18} />}
                                w={"100px"}
                              >
                                <Box as="span">Revert</Box>
                              </SendButton>
                            </Box>
                            <Box mt={4}>
                              <SendButton
                                onClick={() => {
                                  setccactionbtn("Reject");
                                  openFromDrawer();
                                }}
                                isDisabled={
                                  submitting ||
                                  memo?.status_Ememo !== "Pending_cc"
                                }
                                bg="#0E4A4F"
                                color="white"
                                icon={<MdCancel size={20} />}
                                w={"100px"}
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
              </>
            ) : role === "approver" ? (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                        w={"100px"}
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
                          w={"100px"}
                        >
                          <Box as="span">History</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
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
                    {memo?.status_Ememo === "Completed" ? (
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
                            bg: "#0E5559",
                            cursor: "default",
                            opacity: 1,
                            boxShadow: "none",
                          }}
                          _hover={{ bg: "#0E5559" }}
                        >
                          <Box
                            color={"gray.300"}
                            display="flex"
                            alignItems="center"
                          >
                            <FaCheck size={18} />
                          </Box>
                          <Box ml={2} fontSize={"small"} fontWeight="bold">
                            Completed
                          </Box>
                        </Button>
                      </Box>
                    ) : (
                      <>
                        <Box mt={2}>
                          <SendButton
                            onClick={() => {
                              handleAction("approve", null, "Approve");
                            }}
                            isDisabled={
                              submitting ||
                              memo?.status_Ememo !== "Pending_approve"
                            }
                            bg="#0E4A4F"
                            color="white"
                            icon={<FaCircleCheck size={18} />}
                            w={"100px"}
                          >
                            <Box as="span">Approve</Box>
                          </SendButton>
                        </Box>
                        <Box mt={2}>
                          <SendButton
                            onClick={() => {
                              setapproveactionbtn("Revert");
                              openFromDrawer();
                            }}
                            isDisabled={
                              submitting ||
                              memo?.status_Ememo !== "Pending_approve"
                            }
                            bg="#0E4A4F"
                            color="white"
                            icon={<MdEditSquare size={18} />}
                            w={"100px"}
                          >
                            <Box as="span">Revert</Box>
                          </SendButton>
                        </Box>
                        <Box mt={2} mr={3}>
                          <SendButton
                            onClick={() => {
                              setapproveactionbtn("Reject");
                              openFromDrawer();
                            }}
                            isDisabled={
                              submitting ||
                              memo?.status_Ememo !== "Pending_approve"
                            }
                            bg="#0E4A4F"
                            color="white"
                            icon={<MdCancel size={20} />}
                            w={"100px"}
                          >
                            <Box as="span">Reject</Box>
                          </SendButton>
                        </Box>
                      </>
                    )}
                  </Box>
                </Box>
              </>
            ) : (
              <></>
            )}

            {memo.memoNo && (
              <Box
                p={2}
                border="1px"
                borderColor="gray.300"
                borderRadius="md"
                bg="#FFF"
                mr={4}
                w={"190px"}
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
                    _hover={{ bg: "#d0a766" }}
                    size={"sm"}
                    display={"flex"}
                    onClick={openFileDrawer}
                  >
                    <Box>
                      <IoDocumentAttach size={18} />
                    </Box>
                    <Box ml={2} fontSize={"small"}>
                      Ref/File
                    </Box>
                  </Button>
                </Box>
              </Box>
            )}
          </Box>

          <Box
            position="fixed"
            top="100px"
            right="20px"
            zIndex={999}
            className="no-print"
          >
            {memo?.status_Ememo !== "Completed" &&
              memo?.status_Ememo !== "Rejected" &&
              memo?.current_step_due_date && (
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={"190px"}
                  mt={5}
                  boxShadow="md"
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
                  <Box
                    display="flex"
                    flexDirection="column"
                    alignItems="center"
                    justifyContent="center"
                    mt={3}
                    mb={2}
                  >
                    <SLAStatusBadge dueDate={memo.current_step_due_date} />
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
                      <Text fontSize="sm" fontWeight="bold" color="#0E5559">
                        {dayjs
                          .utc(memo.current_step_due_date)
                          .local()
                          .format("D MMM YY")}
                      </Text>
                      <Text fontSize="sm" fontWeight="bold" color="#C53030">
                        เวลา{" "}
                        {dayjs
                          .utc(memo.current_step_due_date)
                          .local()
                          .format("HH:mm")}{" "}
                        น.
                      </Text>
                    </Box>
                    <Box fontSize="11px" color="gray.400" mt={2}>
                      (รอ: {memo.status_Ememo?.replace("Pending_", "")})
                    </Box>
                  </Box>
                </Box>
              )}
          </Box>

          <WordDoc
            htmlContent={htmlContent}
            memo={memo}
            extra={extra}
            enName={enName}
            fromName={fromName}
          />
        </VStack>
      </Box>
      <Drawer
        title="ประวัติเอกสาร"
        closable={{ "aria-label": "Close Button" }}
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
              {role === "approver" ? (
                <>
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
                        Status Approve :{" "}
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
              ) : role === "cc" || role === "user_c_r" ? (
                <>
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
                        Status CC:{" "}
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
              ) : role === "requestor" ? (
                <>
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
                          message: "กรุณาใส่สิ่งที่แก้หรือ คอมเม้นที่แก้ไป",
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
              ) : role === "review" ? (
                <>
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
                        Status Review:{" "}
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
