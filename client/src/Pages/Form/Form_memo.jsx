import { Box, Button, Spinner, Flex } from "@chakra-ui/react";
import {
  Form,
  Input,
  Select,
  message,
  DatePicker,
  Modal,
  List,
  Avatar,
  Tag,
  Typography,
} from "antd";
import {
  MinusCircleOutlined,
  UserOutlined,
  IdcardOutlined,
  MailOutlined,
} from "@ant-design/icons";
import { IoMdCloseCircle } from "react-icons/io";
import { IoChevronBackOutline } from "react-icons/io5";
import { useNavigate } from "react-router-dom";
const { Text } = Typography;
const { TextArea } = Input;
import { useState, useEffect } from "react";
import axiosConfig from "../../utils/axiosConfig";
import dayjs from "dayjs";
import Swal from "sweetalert2";
import { useSelector } from "react-redux";
import UploadImageBox from "./upload";
import { FaSearch, FaUser, FaUserFriends } from "react-icons/fa";
import { MdEmail } from "react-icons/md";
import Formworng from "./Formworng";
import Formtrue from "./Form_true";
import Onlineword from "../Abount/onlineword";
import { IoMdAddCircle } from "react-icons/io";

const typeMap = {
  MEMO_01: { typeId: 1, title: "Memo-ขอปรับปรุงรายการโอนเงินผิดบัญชี" },
  MEMO_02: { typeId: 2, title: "Memo-ขออนุมัติเปิดบัญชีลูกค้า" },
  MEMO_03: { typeId: 3, title: "Memo-ขออนุมัติต่างๆ" },
  MEMO_04: { typeId: 4, title: "Memo-Free-Form" },
};

const Form_memo = () => {
  const navigate = useNavigate();
  const [selectedValue, setSelectedValue] = useState(null);
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const account = useSelector((state) => state.account);
  const [uploadFiles, setUploadFiles] = useState({
    idCard: [],
    bankSlip: [],
    contract: [],
    otherDoc: [],
  });
  const [workflow, setWorkflow] = useState(null);
  console.log(workflow);
  const [loading, setLoading] = useState(false);

  const handleChange = (v) => setSelectedValue(v);
  let engName = account?.profile?.EUserName || "";
  // let thaiName = account?.profile?.TUserName || "";
  let positionData = account?.profile?.Position || "";
  let emailName = account?.profile?.EmailName || "";
  let userIDData = account?.profile?.UserID || "";
  let shortNameData = account?.profile?.ShortName || ""; // ✅ เพิ่ม shortName

  // ด้านบน component ที่มี onFinish
  const [wrongSelected, setWrongSelected] = useState(null); // จาก Formworng
  const [trueSelected, setTrueSelected] = useState(null); // จาก Formtrue

  const [editorContent, setEditorContent] = useState("");
  const [totalPages, setTotalPages] = useState(1);

  //upload image
  const FILE_TYPE_MAP = {
    idCard: "id_card",
    bankSlip: "bank_slip",
    contract: "contract",
    otherDoc: "other",
  };
  //upload image

  const onFinish = async (values) => {
    console.log("✅ onFinish values:", values);

    // ===== Helpers =====
    // Helper A: แปลงเป็น Array เสมอ ถ้าเป็น null/undefined ให้เป็น []
    const A = (v) => (Array.isArray(v) ? v : []);
    const trim = (s) => String(s ?? "").trim();

    // 1. Helper สำหรับสร้าง String (ใช้กับ toText)
    const formatToString = (list) => {
      return A(list)
        .map((item) => {
          if (typeof item === "object") {
            const name = trim(item?.name_en);
            const pos = trim(item?.position);
            const email = trim(item?.email);
            // ดึง ID
            const id = trim(item?.userID_Flow || item?.empId);
            const shortName = trim(item?.shortName); // ✅ เพิ่ม shortName

            // ถ้าไม่มีชื่อ ให้ข้ามไปเลย (ป้องกัน empty row)
            if (!name) return null;

            // return รูปแบบ: "Name,Position,Email,ID,ShortName"
            return `${name}${pos ? "," + pos : ""}${email ? "," + email : ""}${
              id ? "," + id : ""
            }${shortName ? "," + shortName : ""}`;
          }
          return trim(item);
        })
        .filter(Boolean); // กรองค่า null/empty string ออก
    };

    // 2. Helper สำหรับสร้าง JSON Object (ใช้ส่งไปให้ Backend เพื่อลง Table MemoParticipant)
    const formatToJSON = (list) => {
      // 1. แปลงเป็น Array และกรองเฉพาะ Item ที่มีข้อมูลจริง
      const validItems = A(list).filter(
        (item) => item && (item.name_en || typeof item === "string")
      );

      // 2. ถ้าไม่มีข้อมูล ให้ return [] (Array ว่าง) ไปเลย
      if (validItems.length === 0) {
        return [];
      }

      // 3. ถ้ามีข้อมูล ให้ map ตามปกติ
      return validItems.map((item, index) => {
        if (typeof item === "object") {
          return {
            no: index + 1,
            // ✅ Map ให้ตรงกับ Schema Table ใหม่ (MemoParticipant)
            name: trim(item?.name_en), // ใช้ชื่อภาษาอังกฤษเป็นหลัก
            name_th: trim(item?.name_th), // เก็บชื่อไทยเผื่อไว้
            position: trim(item?.position), // ตำแหน่ง
            email: trim(item?.email), // อีเมล (สำคัญสำหรับแจ้งเตือน)
            shortName: trim(item?.shortName), // ✅ เพิ่ม shortName

            // ✅ ดึง userID_Flow ให้ชัวร์ที่สุด (อาจจะมาจาก userID_Flow หรือ empId หรือ UserID)
            userID_Flow: item.userID_Flow || item.empId || item.UserID || null,
          };
        }
        // กรณีเป็น String ธรรมดา (ไม่ค่อยเจอแล้ว แต่กันไว้)
        return {
          no: index + 1,
          name: trim(item),
          name_th: "",
          position: "",
          email: "",
          shortName: "",
          userID_Flow: null,
        };
      });
    };

    // ===== เตรียมข้อมูล (ใส่ Default [] ป้องกัน undefined) =====
    // ✅ แก้ไข: ถ้าค่าเป็น undefined ให้เป็น array ว่างเสมอ
    const toListSafe = values.toList || [];
    const ccListSafe = values.ccList || [];
    const reviewListSafe = values.reviewList || [];

    // ✅ ตรวจสอบว่ามี TO (Approve) หรือไม่ (บังคับต้องมี)
    const toTextStringArr = formatToString(toListSafe);
    if (toTextStringArr.length === 0) {
      return message.error("กรุณาระบุรายชื่อผู้รับ (To / Approver)");
    }

    // ✅ ccText / reviewText: แปลงเป็น JSON Array เพื่อส่งให้ Backend ไป loop insert
    const ccJsonData = formatToJSON(ccListSafe);
    const reviewJsonData = formatToJSON(reviewListSafe);

    // ✅ relation_userID: รวม ID ทั้งหมด (ยังคงไว้ใช้สำหรับ Search CSV แบบเดิม)
    const getAllIds = (list) =>
      A(list)
        .map((item) => item?.userID_Flow || item?.empId || item?.UserID)
        .filter(Boolean);

    const relation_userID = Array.from(
      new Set([
        ...getAllIds(toListSafe),
        ...getAllIds(ccListSafe),
        ...getAllIds(reviewListSafe),
      ])
    ).join(",");

    if (!selectedValue) return message.error("กรุณาเลือกหัวข้อ Memo");
    const map = typeMap[selectedValue];
    if (!map) return message.error("ประเภท Memo ไม่ถูกต้อง");

    let datReText = `ขอปรับปรุงรายการชำระเงินของลูกค้าตามสัญญาสินเชื่อเลขที่ ${wrongSelected?.CustomerID}`;

    if (selectedValue === "MEMO_01") {
      if (!wrongSelected)
        return message.error("กรุณาเลือกรายการบัญชีที่โอนผิด");
      if (!trueSelected)
        return message.error("กรุณาเลือกรายการบัญชีที่ถูกต้อง");
    }

    const exactTime = values.memoDate
      ? dayjs(values.memoDate).format("YYYY-MM-DDTHH:mm:ss.SSS") + "Z"
      : dayjs().format("YYYY-MM-DDTHH:mm:ss.SSS") + "Z";

    try {
      setSubmitting(true);
      let extraData = {};

      if (selectedValue === "MEMO_01") {
        extraData = {
          wrongAccNo: wrongSelected?.CustomerID || values.fail_numbersin || "",
          wrongAccName: wrongSelected
            ? `${wrongSelected?.TCustomerName || ""} ${
                wrongSelected?.TCustomerSurname || ""
              }`.trim()
            : values.fail_namesin || "",
          wrongNumberBank:
            wrongSelected?.AccountingData?.[0]?.AccountingNumber ||
            values.fail_numberbank ||
            "",
          wrongTypeBank:
            wrongSelected?.AccountingData?.[0]?.AccountingType ||
            values.fail_typebank ||
            "",
          wrongBankName:
            wrongSelected?.AccountingData?.[0]?.institutionNameThai ||
            values.fail_bank ||
            "",
          wrongNameBank:
            wrongSelected?.TCompanyName || values.fail_namebank || "",
          wrongCompanyID:
            wrongSelected?.CompanyID || values.fail_companyID || "",

          correctAccNo:
            trueSelected?.CustomerID || values.collec_numbersin || "",
          collec_idCard: trueSelected?.PersonalID || values.collec_idCard || "",
          correctAccName: trueSelected
            ? `${trueSelected?.TCustomerName || ""} ${
                trueSelected?.TCustomerSurname || ""
              }`.trim()
            : values.collec_namesin || "",
          correctNumberBank:
            trueSelected?.AccountingNumber || values.collec_numberbank || "",
          correctBankName:
            trueSelected?.institutionNameThai || values.collec_bank || "",
          correctTypeBank:
            trueSelected?.AccountingType || values.collec_typebank,
          correctNameBank:
            trueSelected?.TCompanyName || values.collec_namebank || "",

          amount:
            typeof wrongSelected?.PayAmount === "number"
              ? wrongSelected.PayAmount
              : values.amount
              ? Number(values.amount)
              : undefined,
          transferDate: wrongSelected?.PayDate
            ? dayjs(wrongSelected.PayDate).toISOString()
            : values.date_action
            ? dayjs(values.date_action).toISOString()
            : undefined,
          reason: values.detail,
        };
      } else if (selectedValue === "MEMO_04") {
        if (!editorContent || editorContent.trim() === "") {
          message.error("กรุณาระบุเนื้อหาในแบบฟอร์ม");
          setSubmitting(false);
          return;
        }
        extraData = {
          detail: editorContent,
          totalPages: totalPages || 1,
        };
      }

      // ---- สร้าง FormData ----
      const fd = new FormData();
      fd.append("typeId", String(map.typeId));
      fd.append("memoDate", exactTime);
      fd.append("title", map.title);
      fd.append("sla", values.sla);
      fd.append(
        "companyName",
        values.companyName || wrongSelected?.CompanyID || ""
      );
      fd.append("flash_type", values.flash_type || "");

      // 1. toText (Require)
      fd.append("toText", toTextStringArr.join(", "));

      // 2. ccText และ reviewText ส่งเป็น JSON String
      // ✅ ส่งไปแบบนี้ Backend จะเอาไป JSON.parse แล้วยัดลง Table MemoParticipant ให้เอง
      fd.append("ccText", JSON.stringify(ccJsonData));
      fd.append("reviewText", JSON.stringify(reviewJsonData));

      fd.append(
        "fromText",
        `${userIDData},${engName},${emailName},${positionData},${shortNameData}`
      );
      fd.append("reText", values.reText || datReText);
      fd.append("id_card", trueSelected?.PersonalID || "");
      fd.append("extraData", JSON.stringify(extraData));
      fd.append("relation_userID", relation_userID);

      // ---------- แนบไฟล์ ----------
      const appendFiles = (files, type) => {
        A(files).forEach((f) => {
          const raw = f.originFileObj ?? f;
          fd.append("files", raw);
          fd.append("fileTypes", type);
        });
      };
      appendFiles(uploadFiles.idCard, FILE_TYPE_MAP.idCard);
      appendFiles(uploadFiles.bankSlip, FILE_TYPE_MAP.bankSlip);
      appendFiles(uploadFiles.contract, FILE_TYPE_MAP.contract);
      appendFiles(uploadFiles.otherDoc, FILE_TYPE_MAP.otherDoc);

      const { data } = await axiosConfig.post(`/create-memo`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data?.status) {
        const { memo, attachments } = data.data;
        await Swal.fire({
          icon: "success",
          title: "บันทึก Memo สำเร็จ",
          showConfirmButton: false,
          timer: 1500,
          timerProgressBar: true,
          didOpen: () => {
            Swal.showLoading();
          },
        });

        if (memo.title === "Memo-Free-Form") {
          navigate(`/previewfree_from/${memo.id}`, {
            state: { memo, attachments },
          });
        } else {
          navigate(`/preview/${memo.id}`, { state: { memo, attachments } });
        }

        setUploadFiles({
          idCard: [],
          bankSlip: [],
          contract: [],
          otherDoc: [],
        });
        setEditorContent("");
        form.resetFields();
        setSelectedValue(null);
        setWrongSelected(null);
        setTrueSelected(null);
      } else {
        await Swal.fire({
          icon: "error",
          title: "บันทึกล้มเหลว",
          text: data?.msg || "เกิดข้อผิดพลาด",
          confirmButtonColor: "#d33",
        });
      }
    } catch (err) {
      console.error(err);
      message.error(
        err?.response?.data?.msg || err.message || "เกิดข้อผิดพลาด"
      );
    } finally {
      setSubmitting(false);
    }
  };

  // โหลดข้อมูล workFlow มา
  const [approveFinal, setApproveFinal] = useState([]);
  const [ccList, setCcList] = useState([]);
  const [reviewList, setReviewList] = useState([]);

  // --- useEffect เต็ม ๆ ---
  useEffect(() => {
    // ยังไม่เลือก Memo → ไม่ต้องเรียก API
    if (!selectedValue) return;

    const fetchData = async () => {
      try {
        setLoading(true);

        // 1) โหลดข้อมูล workflow ของ user
        const res = await axiosConfig.get("/getworkflow_userid");
        if (!res?.data?.status) {
          setWorkflow(null);
          setApproveFinal([]);
          setCcList([]);
          setReviewList([]);
          return;
        }

        // 2) เอาเอกสารตัวแรก (ตามรูปที่ส่งมา)
        const doc = Array.isArray(res.data.data) ? res.data.data[0] : null;
        if (!doc) {
          setWorkflow(doc);
          setApproveFinal([]);
          setCcList([]);
          setReviewList([]);
          return;
        }

        // 4) กรอง role เฉพาะ cc + approveFinal
        const flows = Array.isArray(doc.flows) ? doc.flows : [];
        const norm = (v) =>
          String(v ?? "")
            .trim()
            .toLowerCase();

        const filteredFlows = flows.filter((f) =>
          ["cc", "approver", "review"].includes(norm(f.role))
        );

        const approveFinalUser = filteredFlows.filter(
          (f) => norm(f.role) === "approver"
        );
        const ccUsers = filteredFlows.filter((f) => norm(f.role) === "cc");

        const reviewUser = filteredFlows.filter(
          (f) => norm(f.role) === "review"
        );

        // 6) อัปเดต state ทั้งหมด
        setApproveFinal(approveFinalUser || []);
        setCcList(ccUsers);
        setReviewList(reviewUser);

        const filteredDoc = { ...doc, flows: filteredFlows };
        console.log("FILTERED:", filteredDoc, approveFinalUser, ccUsers);
        setWorkflow(filteredDoc);
      } catch (err) {
        console.error("API ERROR:", err?.response?.data || err.message);
        setWorkflow(null);
        setApproveFinal(null);
        setCcList([]);
        setReviewList(null);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedValue]);

  useEffect(() => {
    if (loading) return;

    // ✅ ดึงเฉพาะ name_en + userID_Flow
    const mapUser = (u) => ({
      name_en: u?.name_en || "",
      name_th: u?.name_th || "",
      userID_Flow: u?.userID_Flow || "",
      position: u?.position || "",
      email: u?.email || "",
      shortName: u?.shortName || "",
    });

    const toArr = Array.isArray(approveFinal)
      ? approveFinal.map(mapUser).filter((o) => o.name_en || o.userID_Flow)
      : [];

    const ccArr = Array.isArray(ccList)
      ? ccList.map(mapUser).filter((o) => o.name_en || o.userID_Flow)
      : [];

    const reviewArr = Array.isArray(reviewList)
      ? reviewList.map(mapUser).filter((o) => o.name_en || o.userID_Flow)
      : [];

    form.setFieldsValue({
      // ✅ แก้: ถ้าไม่มีข้อมูล ให้เป็น Array ว่าง [] ไปเลย ไม่ต้องยัด object เปล่า
      toList: toArr.length ? toArr : [],
      ccList: ccArr.length ? ccArr : [],
      reviewList: reviewArr.length ? reviewArr : [],
    });
  }, [approveFinal, ccList, reviewList, loading, form]);

  const disabledDate = (current) => {
    return current && current < dayjs().startOf("day");
  };
  const [searchLoading, setSearchLoading] = useState(false);
  const [showApprove, setShowApprove] = useState(false);
  const [showReviewSearch, setShowReviewSearch] = useState(false);
  const [showCCSearch, setShowCCSearch] = useState(false);
  const [currentMode, setCurrentMode] = useState("");
  // --- 1. เพิ่ม State สำหรับเก็บคำค้นหา (วางไว้ข้างบนคู่กับ state อื่นๆ) ---
  const [searchTerm, setSearchTerm] = useState("");
  // State เดิมของคุณ
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchResult, setSearchResult] = useState([]);
  // ✅ เพิ่ม State สำหรับเก็บ Position ที่ user เลือก (key = UserID)
  const [selectedPositions, setSelectedPositions] = useState({});

  // --- 2. ฟังก์ชันค้นหา (แก้ไขแล้ว) ---
  const onSearch = async (value) => {
    if (!value) {
      message.warning("กรุณากรอกชื่อก่อนค้นหา");
      return;
    }

    setSearchLoading(true); // ✅ แก้เป็น setSearchLoading
    // let dapartmentData = account?.profile?.Department || "";
    try {
      const res = await axiosConfig.get(`/findname/${value}`);
      if (res.status === 200 && res.data.status === true) {
        // ✅ กรองข้อมูลซ้ำ (ใช้ UserID เป็น key)
        const uniqueResults = res.data.data.filter(
          (item, index, self) =>
            index === self.findIndex((t) => t.UserID === item.UserID)
        );
        setSearchResult(uniqueResults);

        // ✅ ตั้งค่า default position สำหรับแต่ละ user (ถ้า Position เป็น Array ให้เลือกตัวแรก)
        const defaultPositions = {};
        uniqueResults.forEach((item) => {
          if (Array.isArray(item.Position) && item.Position.length > 0) {
            defaultPositions[item.UserID] = item.Position[0];
          } else {
            defaultPositions[item.UserID] = item.Position || "";
          }
        });
        setSelectedPositions(defaultPositions);

        setIsModalOpen(true);
      } else {
        message.warning("ไม่พบข้อมูลรายชื่อนี้");
        setSearchResult([]);
      }
    } catch (error) {
      console.error("Error:", error);
      message.error("ไม่สามารถเชื่อมต่อ API ได้");
    } finally {
      setSearchLoading(false); // ✅ แก้เป็น setSearchLoading
    }
  };

  // ✅ Helper: ดึง position ที่ถูกเลือก (รองรับทั้ง Array และ String)
  const getPositionValue = (item) => {
    // ถ้ามี selectedPositions ให้ใช้ค่าที่ user เลือก
    if (selectedPositions[item.UserID]) {
      return selectedPositions[item.UserID];
    }
    // ถ้า Position เป็น Array ให้เอาตัวแรก
    if (Array.isArray(item.Position) && item.Position.length > 0) {
      return item.Position[0];
    }
    // ถ้าเป็น String ธรรมดา
    return item.Position || "";
  };

  const handleSelectName = (item) => {
    // ✅ ใช้ position ที่ user เลือกจาก dropdown (ถ้ามี)
    const selectedPos = getPositionValue(item);

    const newPerson = {
      name_en: item.EUserName || "",
      name_th: item.TUserName || "",
      position: selectedPos,
      email: item.EmailName || "",
      userID_Flow: item.UserID || "",
      shortName: item.ShortName || "",
    };

    if (currentMode === "approve") {
      // Logic ของ To (คนเดียว ทับของเดิม)
      form.setFieldsValue({ toList: [newPerson] });
      setShowApprove(false);
    } else if (currentMode === "review") {
      // Logic ของ Review (ต่อท้าย)
      const currentList = form.getFieldValue("reviewList") || [];
      // เช็คซ้ำว่ามีอยู่แล้วไหม (Optional)
      if (!currentList.some((p) => p.userID_Flow === newPerson.userID_Flow)) {
        form.setFieldsValue({ reviewList: [...currentList, newPerson] });
      }
      setShowReviewSearch(false); // ปิดกล่องค้นหา Review
    } else if (currentMode === "cc") {
      // Logic ของ CC (ต่อท้าย)
      const currentList = form.getFieldValue("ccList") || [];
      if (!currentList.some((p) => p.userID_Flow === newPerson.userID_Flow)) {
        form.setFieldsValue({ ccList: [...currentList, newPerson] });
      }
      setShowCCSearch(false); // ปิดกล่องค้นหา CC
    }

    // Reset Modal
    setIsModalOpen(false);
    setSearchTerm("");
    setSelectedPositions({}); // ✅ Reset selected positions
  };

  // Helper สำหรับกดค้นหา (ปรับให้รองรับ Mode)
  const triggerSearch = (term, mode) => {
    setCurrentMode(mode); // set mode ก่อนค้นหา
    onSearch(term);
  };

  return (
    <Box bg={"gray.100"} p={5}>
      <Box
        bg={"#103533"}
        p={2}
        rounded={"5px"}
        display={"flex"}
        justifyContent={"space-between"}
      >
        <Box color={"#FFF"} cursor={"pointer"} onClick={() => navigate(-1)}>
          <IoChevronBackOutline size={25} />
        </Box>
        <Box color={"#FFF"}> แบบฟอร์มสร้างเอกสารใหม่ (New Memo)</Box>
        <Box>&nbsp;</Box>
      </Box>
      <Box p={3} bg={"#FFF"}>
        <Form form={form} onFinish={onFinish} autoComplete="off">
          <Box mt={2} w={"100%"}>
            <Form.Item
              name={"title"}
              rules={[
                {
                  required: true,
                  message: "Please choise",
                },
              ]}
              label={"หัวข้อ Memo"}
            >
              <Select
                className=""
                placeholder="เลือกประเภท"
                onChange={handleChange}
              >
                <Select.Option value={"MEMO_01"}>
                  Memo-ขอปรับปรุงรายการชำระเงินของลูกค้า
                </Select.Option>
                {/* <Select.Option value={'MEMO_02'}>
                  Meme-ขออนุมัติเปิดบัญชีลูกค้า
                </Select.Option>
                <Select.Option value={'MEMO_03'}>
                  Memo-ขออนุมัติต่างๆ
                </Select.Option> */}
                <Select.Option value={"MEMO_04"}>
                  Memo-ขออนุมัติต่างๆ
                </Select.Option>
              </Select>
            </Form.Item>
          </Box>
          {selectedValue === "MEMO_01" ? (
            <>
              <Box
                display={"flex"}
                w={"100%"}
                justifyContent={"space-between"}
                gap={2}
              >
                <Box w={"33%"}>
                  <Form.Item
                    label="วันที่ Memo"
                    name="memoDate"
                    rules={[{ required: true, message: "Please!" }]}
                  >
                    {/* ✅ เพิ่ม showTime เพื่อให้เลือกเวลาได้ */}
                    {/* ✅ เพิ่ม format เพื่อให้แสดงผลสวยงาม (ปี-เดือน-วัน ชม:นาที) */}
                    <DatePicker
                      showTime
                      format="YYYY-MM-DD"
                      style={{ width: "100%" }} // จัดให้เต็มช่องสวยๆ
                    />
                  </Form.Item>
                </Box>
                <Box w={"33%"}>
                  <Form.Item
                    name={"sla"}
                    rules={[
                      {
                        required: true,
                        message: "Please choise",
                      },
                    ]}
                    label={"SLA เอกสาร"}
                  >
                    <Select className="" placeholder="เลือกประเภท">
                      <Select.Option value={"Normal"}>Normal</Select.Option>
                      <Select.Option value={"Urgent"}>Urgent</Select.Option>
                    </Select>
                  </Form.Item>
                </Box>
                <Box w={"35%"}>
                  <Form.Item
                    name={"flash_type"}
                    rules={[
                      {
                        required: true,
                        message: "Please choise",
                      },
                    ]}
                    label={"เลือกประเภท"}
                  >
                    <Select className="" placeholder="เลือกประเภท">
                      <Select.Option value={"one"}>
                        ปรับปรุงการชำระเงินของลูกค้า - รายเดียวกัน
                      </Select.Option>
                      <Select.Option value={"two"}>
                        ปรับปรุงการชำระเงินของลูกค้า - คนละราย
                      </Select.Option>
                      <Select.Option value={"three"}>
                        ปรับปรุงการชำระเงินของลูกค้า - โอนคืน
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Box>
              </Box>
              {/* ---------- TO CC(ทั้งหมด) ---------- */}
              <Box display={"flex"}>
                <Box w={"50%"}>
                  {/* ---------- TO (บรรทัดบน) ---------- */}
                  <Box
                    display={"flex"}
                    justifyContent={"start"}
                    alignItems={"center"}
                    mb={1}
                  >
                    <Box
                      bg="#0E5559"
                      color="white"
                      p={1}
                      rounded={"md"}
                      display={"flex"}
                      justifyContent={"center"}
                      alignItems={"center"}
                      px={2}
                    >
                      <FaUser size={18} />
                      <Box ml={2}>To [ : ]</Box>
                    </Box>
                  </Box>
                  <Form.Item>
                    {loading ? (
                      <Box py={2}>
                        <Spinner size="sm" color="blue.500" />
                      </Box>
                    ) : (
                      <>
                        <Form.List
                          name="toList"
                          rules={[
                            {
                              validator: async (_, names) => {
                                if (!names || names.length < 1) {
                                  return Promise.reject(
                                    new Error(
                                      "กรุณาระบุผู้อนุมัติ (To) อย่างน้อย 1 ท่าน"
                                    )
                                  );
                                }
                              },
                            },
                          ]}
                        >
                          {(fields, { remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }) => (
                                <Box
                                  key={key}
                                  style={{
                                    display: "flex",
                                    gap: 8,
                                    alignItems: "baseline",
                                    width: "100%",
                                  }}
                                >
                                  {/* ✅ name_en */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, "name_en"]}
                                    style={{ width: 200 }}
                                  >
                                    <Input placeholder="name_en" readOnly />
                                  </Form.Item>

                                  {/* ✅ userID_Flow */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, "userID_Flow"]}
                                    style={{ width: 200, display: "none" }}
                                  >
                                    <Input placeholder="userID_Flow" readOnly />
                                  </Form.Item>
                                  {/* ✅ position */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, "position"]}
                                    style={{ width: 220 }}
                                  >
                                    <Input placeholder="position" readOnly />
                                  </Form.Item>

                                  {fields.length > 1 && (
                                    <MinusCircleOutlined
                                      onClick={() => remove(name)}
                                    />
                                  )}
                                </Box>
                              ))}
                            </>
                          )}
                        </Form.List>
                      </>
                    )}
                  </Form.Item>
                </Box>
                <Box w={"50%"}>
                  {/* ---------- CC (บรรทัดถัดไป) ----------  */}
                  <Box
                    display={"flex"}
                    justifyContent={"start"}
                    alignItems={"center"}
                    mb={1}
                  >
                    <Box
                      bg="#0E5559"
                      color="white"
                      p={1}
                      rounded={"md"}
                      display={"flex"}
                      justifyContent={"center"}
                      alignItems={"center"}
                      px={2}
                    >
                      <FaUser size={18} />
                      <Box ml={2}>CC [ : ]</Box>
                    </Box>
                  </Box>
                  <Form.Item>
                    {loading ? (
                      <Box py={2}>
                        <Spinner size="sm" color="blue.500" />
                      </Box>
                    ) : (
                      <Form.List name="ccList">
                        {(fields, { remove }) => (
                          <>
                            {fields.map(({ key, name, ...restField }) => (
                              <Box
                                key={key}
                                style={{
                                  display: "flex",
                                  gap: 8,
                                  alignItems: "baseline",
                                  width: "100%",
                                  marginBottom: 8,
                                }}
                              >
                                {/* ✅ name_en */}
                                <Form.Item
                                  {...restField}
                                  name={[name, "name_en"]}
                                  style={{ width: 200 }}
                                >
                                  <Input placeholder="name_en" readOnly />
                                </Form.Item>

                                {/* ✅ userID_Flow */}
                                <Form.Item
                                  {...restField}
                                  name={[name, "userID_Flow"]}
                                  style={{ width: 200, display: "none" }}
                                >
                                  <Input placeholder="userID_Flow" readOnly />
                                </Form.Item>

                                {/* ✅ position */}
                                <Form.Item
                                  {...restField}
                                  name={[name, "position"]}
                                  style={{ width: 220 }}
                                >
                                  <Input placeholder="position" readOnly />
                                </Form.Item>

                                {/* ✅ remove icon */}
                                {fields.length > 1 && (
                                  <MinusCircleOutlined
                                    onClick={() => remove(name)}
                                  />
                                )}
                              </Box>
                            ))}
                          </>
                        )}
                      </Form.List>
                    )}
                  </Form.Item>
                </Box>
              </Box>
              {/* ---------- TO CC(ทั้งหมด) ---------- */}

              <Box display={"flex"} w={"100%"} gap={2}>
                <Box w={"50%"}>
                  {/* ฝั่งโอนผิด */}
                  <Formworng
                    selecoptions={wrongSelected}
                    onChangeSelecoptions={(item) => {
                      setWrongSelected(item);

                      // ถ้าอยาก sync เข้า Form.Item เดิมด้วย (fail_*)
                      const acc = item?.AccountingData?.[0] || {};
                      const fullName = `${item?.TCustomerName || ""} ${
                        item?.TCustomerSurname || ""
                      }`.trim();

                      form.setFieldsValue({
                        fail_numbersin: item?.CustomerID || "",
                        fail_namesin: fullName || "",
                        // มันอยู่ในหัวข้อต้องเรียกแบบ array
                        fail_numberbank: acc?.AccountingNumber || "",
                        fail_typebank: acc?.AccountingType || "",
                        fail_bank: acc?.institutionNameThai || "",
                        // มันอยู่ในหัวข้อต้องเรียกแบบ array
                        fail_namebank: item?.TCompanyName || "",
                        fail_companyID: item?.CompanyID || "",
                      });
                    }}
                  />
                </Box>
                <Box w={"50%"}>
                  {/* === ฝั่งบัญชีที่ถูกต้อง === */}
                  {wrongSelected && (
                    <>
                      <Formtrue
                        wrongSelected={wrongSelected}
                        trueSelecoptions={trueSelected}
                        onChangeTrueSelecoptions={(item) => {
                          setTrueSelected(item);
                          const fullName = `${item?.TCustomerName || ""} ${
                            item?.TCustomerSurname || ""
                          }`.trim();

                          form.setFieldsValue({
                            collec_numbersin: item?.CustomerID || "",
                            collec_idCard: item?.PersonalID || "",
                            collec_namesin: fullName || "",
                            collec_numberbank: item?.AccountingNumber || "",
                            collec_bank: item?.institutionNameThai || "",
                            collec_typebank: item?.AccountingType || "",
                            collec_namebank: item?.TCompanyName || "",
                          });
                        }}
                      />
                    </>
                  )}
                  {/* === ฝั่งบัญชีที่ถูกต้อง === */}
                </Box>
              </Box>

              {/* รอเลือกฝั่งถูกก่อนถึง ค่อยโชอันนี้ */}
              {trueSelected && wrongSelected && (
                <Box
                  p={2}
                  border={"1px"}
                  borderColor="gray.300"
                  borderRadius="md"
                  bg={"#FFF"}
                  my={3}
                >
                  <Box>สาเหตุที่โอนผิด</Box>
                  <Form.Item
                    name={"detail"}
                    rules={[
                      {
                        required: true,
                        message: "กรอกข้อมูลให้ครบ",
                      },
                    ]}
                  >
                    <TextArea rows={4} placeholder="สาเหตุที่โอนผิด" />
                  </Form.Item>

                  <UploadImageBox
                    label="สำเนา Pay Slip/ E-Slip ยืนยันชำระเงิน"
                    fieldKey="bankSlip"
                    uploadFiles={uploadFiles}
                    setUploadFiles={setUploadFiles}
                  />

                  <UploadImageBox
                    label="สำเนาคำร้องพร้อมสำเนาบัตรประชาชน"
                    fieldKey="idCard"
                    uploadFiles={uploadFiles}
                    setUploadFiles={setUploadFiles}
                  />

                  <UploadImageBox
                    label="สำเนาบัญชีธนาคาร"
                    fieldKey="contract"
                    uploadFiles={uploadFiles}
                    setUploadFiles={setUploadFiles}
                  />

                  <UploadImageBox
                    label="เอกสารอื่น ๆ"
                    fieldKey="otherDoc"
                    uploadFiles={uploadFiles}
                    setUploadFiles={setUploadFiles}
                  />
                </Box>
              )}

              {/* รอเลือกฝั่งถูกก่อนถึง ค่อยโชอันนี้ */}
            </>
          ) : selectedValue === "MEMO_04" ? (
            <>
              <Box
                display={"flex"}
                w={"100%"}
                justifyContent={"space-between"}
                gap={2}
              >
                <Box w={"33%"}>
                  <Form.Item
                    label="วันที่ Memo"
                    name="memoDate"
                    initialValue={dayjs()}
                    rules={[{ required: true, message: "Please!" }]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      disabledDate={disabledDate}
                    />
                  </Form.Item>
                </Box>
                <Box w={"33%"}>
                  <Form.Item
                    name={"sla"}
                    initialValue={"Normal"} // <-- เพิ่มบรรทัดนี้เพื่อตั้งค่าเริ่มต้นครับ
                    rules={[
                      {
                        required: true,
                        message: "Please choose", // แนะนำแก้คำสะกดจาก choise เป็น choose หรือ select ครับ
                      },
                    ]}
                    label={"SLA เอกสาร"}
                  >
                    <Select className="" placeholder="เลือกประเภท">
                      <Select.Option value={"Normal"}>Normal</Select.Option>
                      <Select.Option value={"Urgent"}>Urgent</Select.Option>
                    </Select>
                  </Form.Item>
                </Box>
                <Box w={"33%"}>
                  <Form.Item
                    name="companyName"
                    label="บริษัท"
                    rules={[{ required: true, message: "กรุณาเลือกบริษัท" }]}
                  >
                    <Select placeholder="เลือกบริษัท">
                      <Select.Option value="CHASE">
                        บริษัท เชฎฐ์ เอเชีย จำกัด (มหาชน)
                      </Select.Option>
                      <Select.Option value="COURT">
                        บริษัท คอร์ทส์ เม็กก้าสโตร์ (ประเทศไทย)
                      </Select.Option>
                      <Select.Option value="RWAY">
                        บริษัท รีโซลูชั่น เวย์ จำกัด
                      </Select.Option>
                      <Select.Option value="CFAM">
                        บริษัท บริหารสินทรัพย์ ซีเอฟ เอเชีย จำกัด
                      </Select.Option>
                    </Select>
                  </Form.Item>
                </Box>
              </Box>
              <Box>
                <Box>Subject</Box>
                <Form.Item name="reText">
                  <Input maxLength={200} />
                </Form.Item>
              </Box>
              {/* ---------- TO CC(ทั้งหมด) ---------- */}
              <Box
                display={"flex"}
                gap={4}
                w={"100%"}
                alignItems="flex-start"
                mb={6}
              >
                {/* ==================== 1. TO LIST (ผู้เรียน/ถึง) ==================== */}
                <Box w={"33%"}>
                  <Box display={"flex"} mb={2}>
                    <Box
                      bg="#0E5559"
                      color="white"
                      p={1}
                      rounded={"md"}
                      display={"flex"}
                      alignItems={"center"}
                      px={2}
                    >
                      <FaUser size={18} />
                      <Box ml={2}>To [ : ]</Box>
                    </Box>
                  </Box>

                  <Form.List
                    name="toList"
                    rules={[
                      {
                        validator: async (_, names) => {
                          if (!names || names.length < 1) {
                            return Promise.reject(
                              new Error(
                                "กรุณาระบุผู้อนุมัติ (To) อย่างน้อย 1 ท่าน"
                              )
                            );
                          }
                        },
                      },
                    ]}
                  >
                    {(fields, { remove }) => (
                      <>
                        {fields.map(({ key, name, ...restField }) => (
                          <Box
                            key={key}
                            style={{
                              display: "flex",
                              gap: 6,
                              alignItems: "baseline",
                              marginBottom: 8,
                            }}
                          >
                            <Form.Item
                              {...restField}
                              name={[name, "name_en"]}
                              style={{ width: "45%", marginBottom: 0 }}
                            >
                              <Input placeholder="Name" readOnly />
                            </Form.Item>
                            <Form.Item
                              {...restField}
                              name={[name, "position"]}
                              style={{ width: "45%", marginBottom: 0 }}
                            >
                              <Input placeholder="Position" readOnly />
                            </Form.Item>

                            {/* Hidden Fields */}
                            <Form.Item
                              {...restField}
                              name={[name, "userID_Flow"]}
                              style={{ display: "none" }}
                            >
                              <Input />
                            </Form.Item>
                            <Form.Item
                              {...restField}
                              name={[name, "email"]}
                              style={{ display: "none" }}
                            >
                              <Input />
                            </Form.Item>

                            {/* ปุ่มลบ (แสดงเมื่อมีมากกว่า 1 คน หรือตามต้องการ) */}
                            {fields.length > 0 && (
                              <MinusCircleOutlined
                                onClick={() => {
                                  remove(name);
                                  setShowApprove(false); // Reset ให้ปุ่มบวกกลับมา
                                }}
                                style={{
                                  color: "red",
                                  cursor: "pointer",
                                  fontSize: "18px",
                                }}
                              />
                            )}
                          </Box>
                        ))}

                        {/* ปุ่ม Add To (ซ่อนเมื่อเปิด Search หรือมีข้อมูลแล้ว) */}
                        {fields.length === 0 && !showApprove && (
                          <Button
                            bg={"#0E5559"}
                            color={"#FFF"}
                            size="sm"
                            p={1}
                            onClick={() => setShowApprove(true)}
                          >
                            <IoMdAddCircle size={24} />
                          </Button>
                        )}

                        {/* Search Box To */}
                        {showApprove && fields.length === 0 && (
                          <Box mb={2}>
                            <Box display="flex">
                              <Input
                                placeholder="ค้นหา To..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onPressEnter={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  triggerSearch(searchTerm, "approve");
                                }}
                                style={{
                                  borderTopRightRadius: 0,
                                  borderBottomRightRadius: 0,
                                }}
                              />
                              <Button
                                style={{
                                  backgroundColor: "#0E5559",
                                  color: "white",
                                  borderTopLeftRadius: 0,
                                  borderBottomLeftRadius: 0,
                                }}
                                loading={searchLoading}
                                onClick={() =>
                                  triggerSearch(searchTerm, "approve")
                                }
                              >
                                <FaSearch size={24} />
                              </Button>
                              <Button
                                type="text"
                                danger
                                onClick={() => setShowApprove(false)}
                                ml={2}
                                bg={"#0E5559"}
                                color={"#FFF"}
                              >
                                {/* ยกเลิก */}
                                <IoMdCloseCircle size={26} />
                              </Button>
                            </Box>
                          </Box>
                        )}
                      </>
                    )}
                  </Form.List>
                </Box>

                {/* ==================== 2. REVIEW LIST (แก้ไขแล้ว) ==================== */}
                <Box w={"33%"}>
                  <Box display={"flex"} mb={2}>
                    <Box
                      bg="#0E5559"
                      color="white"
                      p={1}
                      rounded={"md"}
                      display={"flex"}
                      alignItems={"center"}
                      px={2}
                    >
                      <FaUser size={18} />
                      <Box ml={2}>Review [ : ]</Box>
                    </Box>
                  </Box>

                  <Form.List name="reviewList">
                    {(fields, { remove }) => (
                      <>
                        {fields.map(({ key, name, ...restField }) => (
                          <Box
                            key={key}
                            style={{
                              display: "flex",
                              gap: 6,
                              alignItems: "baseline",
                              width: "100%",
                              marginBottom: 8,
                            }}
                          >
                            <Form.Item
                              {...restField}
                              name={[name, "name_en"]}
                              style={{ width: "45%", marginBottom: 0 }}
                            >
                              <Input placeholder="Name" readOnly />
                            </Form.Item>
                            <Form.Item
                              {...restField}
                              name={[name, "position"]}
                              style={{ width: "45%", marginBottom: 0 }}
                            >
                              <Input placeholder="Position" readOnly />
                            </Form.Item>

                            {/* Hidden Fields */}
                            <Form.Item
                              {...restField}
                              name={[name, "userID_Flow"]}
                              style={{ display: "none" }}
                            >
                              <Input />
                            </Form.Item>
                            <Form.Item
                              {...restField}
                              name={[name, "email"]}
                              style={{ display: "none" }}
                            >
                              <Input />
                            </Form.Item>

                            {/* ✅ แก้ไข: โชว์ปุ่มลบเสมอ ไม่ต้องเช็ค fields.length > 1 */}
                            <MinusCircleOutlined
                              onClick={() => remove(name)}
                              style={{
                                color: "red",
                                fontSize: "18px",
                                cursor: "pointer",
                              }}
                            />
                          </Box>
                        ))}

                        {/* ปุ่ม Add: โชว์เมื่อไม่เกิน 3 คน และไม่ได้เปิด Search */}
                        {fields.length < 3 && !showReviewSearch && (
                          <Form.Item>
                            <Button
                              type="dashed"
                              block
                              bg={"#0E5559"}
                              color={"#FFFF"}
                              p={1}
                              size={"sm"}
                              onClick={() => {
                                setShowReviewSearch(true);
                                setSearchTerm("");
                              }}
                            >
                              <IoMdAddCircle size={24} />
                            </Button>
                          </Form.Item>
                        )}

                        {/* Search Box Review */}
                        {showReviewSearch && (
                          <Box mb={2}>
                            <Box display="flex">
                              <Input
                                placeholder="ค้นหา Reviewer..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onPressEnter={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  triggerSearch(searchTerm, "review");
                                }}
                                style={{
                                  borderTopRightRadius: 0,
                                  borderBottomRightRadius: 0,
                                }}
                              />
                              <Button
                                style={{
                                  backgroundColor: "#0E5559",
                                  color: "white",
                                  borderTopLeftRadius: 0,
                                  borderBottomLeftRadius: 0,
                                }}
                                loading={searchLoading}
                                onClick={() =>
                                  triggerSearch(searchTerm, "review")
                                }
                              >
                                <FaSearch size={24} />
                              </Button>
                              <Button
                                type="text"
                                danger
                                onClick={() => setShowReviewSearch(false)}
                                ml={2}
                                bg={"#0E5559"}
                                color={"#FFF"}
                              >
                                {/* ยกเลิก */}
                                <IoMdCloseCircle size={26} />
                              </Button>
                            </Box>
                          </Box>
                        )}
                      </>
                    )}
                  </Form.List>
                </Box>

                {/* ==================== 3. CC LIST (แก้ไขแล้ว) ==================== */}
                <Box w={"33%"}>
                  <Box display={"flex"} mb={2}>
                    <Box
                      bg="#0E5559"
                      color="white"
                      p={1}
                      rounded={"md"}
                      display={"flex"}
                      alignItems={"center"}
                      px={2}
                    >
                      <FaUser size={18} />
                      <Box ml={2}>CC [ : ]</Box>
                    </Box>
                  </Box>

                  <Form.List name="ccList">
                    {(fields, { remove }) => (
                      <>
                        {fields.map(({ key, name, ...restField }) => (
                          <Box
                            key={key}
                            style={{
                              display: "flex",
                              gap: 6,
                              alignItems: "baseline",
                              width: "100%",
                              marginBottom: 8,
                            }}
                          >
                            <Form.Item
                              {...restField}
                              name={[name, "name_en"]}
                              style={{ width: "45%", marginBottom: 0 }}
                            >
                              <Input placeholder="Name" readOnly />
                            </Form.Item>
                            <Form.Item
                              {...restField}
                              name={[name, "position"]}
                              style={{ width: "45%", marginBottom: 0 }}
                            >
                              <Input placeholder="Position" readOnly />
                            </Form.Item>

                            {/* Hidden Fields */}
                            <Form.Item
                              {...restField}
                              name={[name, "userID_Flow"]}
                              style={{ display: "none" }}
                            >
                              <Input />
                            </Form.Item>
                            <Form.Item
                              {...restField}
                              name={[name, "email"]}
                              style={{ display: "none" }}
                            >
                              <Input />
                            </Form.Item>

                            {/* ✅ แก้ไข: โชว์ปุ่มลบเสมอ */}
                            <MinusCircleOutlined
                              onClick={() => remove(name)}
                              style={{
                                color: "red",
                                fontSize: "18px",
                                cursor: "pointer",
                              }}
                            />
                          </Box>
                        ))}

                        {/* ปุ่ม Add CC */}
                        {fields.length < 3 && !showCCSearch && (
                          <Form.Item>
                            <Button
                              type="dashed"
                              block
                              bg={"#0E5559"}
                              color={"#FFFF"}
                              p={1}
                              size={"sm"}
                              // icon={<IoMdAddCircle size={20} />}
                              onClick={() => {
                                setShowCCSearch(true);
                                setSearchTerm("");
                              }}
                            >
                              <IoMdAddCircle size={24} />
                            </Button>
                          </Form.Item>
                        )}

                        {/* Search Box CC */}
                        {showCCSearch && (
                          <Box mb={2}>
                            <Box display="flex">
                              <Input
                                placeholder="ค้นหา CC..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onPressEnter={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  triggerSearch(searchTerm, "cc");
                                }}
                                style={{
                                  borderTopRightRadius: 0,
                                  borderBottomRightRadius: 0,
                                }}
                              />
                              <Button
                                style={{
                                  backgroundColor: "#0E5559",
                                  color: "white",
                                  borderTopLeftRadius: 0,
                                  borderBottomLeftRadius: 0,
                                }}
                                loading={searchLoading}
                                onClick={() => triggerSearch(searchTerm, "cc")}
                              >
                                <FaSearch size={24} />
                              </Button>
                              <Button
                                type="text"
                                danger
                                onClick={() => setShowCCSearch(false)}
                                ml={2}
                                bg={"#0E5559"}
                                color={"#FFF"}
                              >
                                {/* ยกเลิก */}
                                <IoMdCloseCircle size={26} />
                              </Button>
                            </Box>
                          </Box>
                        )}
                      </>
                    )}
                  </Form.List>
                </Box>
              </Box>
              {/* ---------- END TO CC ---------- */}

              {/* --- Modal แสดงผลการค้นหา --- */}
              <Modal
                title={
                  <Box display="flex" alignItems="center" gap={2}>
                    <UserOutlined
                      style={{ fontSize: "18px", color: "#0E5559" }}
                    />
                    <span>เลือกรายชื่อ</span>
                    <Box
                      ml="auto"
                      mr={8}
                      fontSize="12px"
                      color="gray.500"
                      fontWeight="normal"
                    >
                      พบ {searchResult?.length || 0} รายการ
                    </Box>
                  </Box>
                }
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                width={600}
                styles={{
                  body: {
                    maxHeight: "60vh",
                    overflowY: "auto",
                    padding: "12px 16px",
                  },
                }}
              >
                <List
                  itemLayout="horizontal"
                  dataSource={searchResult}
                  loading={loading}
                  renderItem={(item) => (
                    <Box
                      key={item.UserID}
                      p={3}
                      mb={2}
                      bg="white"
                      borderRadius="10px"
                      border="1px solid"
                      borderColor="gray.200"
                      _hover={{
                        bg: "#f8fffe",
                        borderColor: "#0E5559",
                        boxShadow: "0 2px 8px rgba(14, 85, 89, 0.12)",
                      }}
                      transition="all 0.15s ease"
                    >
                      <Flex alignItems="center" gap={3}>
                        {/* Avatar */}
                        <Avatar
                          size={42}
                          style={{
                            backgroundColor: "#0E5559",
                            fontSize: "18px",
                            fontWeight: "bold",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {item.EUserName ? (
                            item.EUserName.charAt(0).toUpperCase()
                          ) : (
                            <UserOutlined />
                          )}
                        </Avatar>

                        {/* Info Section */}
                        <Box flex={1} minW={0}>
                          {/* ชื่ออังกฤษ */}
                          <Box
                            style={{
                              fontSize: "15px",
                              fontWeight: 600,
                              color: "#1a1a1a",
                              lineHeight: 1.4,
                              display: "block",
                            }}
                          >
                            {item.EUserName || "-"}
                          </Box>
                          {/* ชื่อไทย - แยกบรรทัด */}
                          <Box
                            style={{
                              fontSize: "13px",
                              color: "#666",
                              lineHeight: 1.4,
                              marginTop: "4px",
                              display: "block",
                            }}
                          >
                            {item.TUserName || "-"}
                          </Box>
                          {/* ตำแหน่ง */}
                          <Box mt={1}>
                            {Array.isArray(item.Position) &&
                            item.Position.length > 1 ? (
                              <Select
                                size="small"
                                style={{ width: "100%", maxWidth: "360px" }}
                                value={
                                  selectedPositions[item.UserID] ||
                                  item.Position[0]
                                }
                                onChange={(value) => {
                                  setSelectedPositions((prev) => ({
                                    ...prev,
                                    [item.UserID]: value,
                                  }));
                                }}
                                onClick={(e) => e.stopPropagation()}
                              >
                                {item.Position.map((pos, idx) => (
                                  <Select.Option key={idx} value={pos}>
                                    {pos}
                                  </Select.Option>
                                ))}
                              </Select>
                            ) : (
                              <Text
                                style={{
                                  fontSize: "12px",
                                  color: "#0E5559",
                                  fontWeight: 500,
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                }}
                              >
                                <FaUserFriends
                                  style={{ marginRight: "4px" }}
                                  size={18}
                                />
                                {Array.isArray(item.Position)
                                  ? item.Position[0] || "-"
                                  : item.Position || "-"}
                              </Text>
                            )}
                          </Box>
                          {/* Email */}
                          {item.EmailName && (
                            <Text
                              style={{
                                fontSize: "11px",
                                color: "#888",
                                marginTop: "4px",
                              }}
                            >
                              <MdEmail
                                style={{
                                  marginRight: "8px",
                                  display: "inline-block",
                                  verticalAlign: "middle",
                                }}
                                size={18}
                              />
                              {item.EmailName}
                            </Text>
                          )}
                        </Box>

                        {/* Select Button - เล็กลงอยู่ด้านขวา */}
                        <Button
                          bg="#0E5559"
                          color="white"
                          size="sm"
                          px={3}
                          py={1}
                          borderRadius="6px"
                          fontSize="13px"
                          fontWeight={500}
                          flexShrink={0}
                          _hover={{ bg: "#0a3d40" }}
                          onClick={() => handleSelectName(item)}
                        >
                          เลือก
                        </Button>
                      </Flex>
                    </Box>
                  )}
                />
              </Modal>

              <Box>
                <Onlineword
                  key={selectedValue || "default-editor"}
                  value={editorContent}
                  onChange={(newContent) => setEditorContent(newContent)}
                  onPageChange={(pages) => setTotalPages(pages)}
                />
              </Box>

              {/* ✅✅✅ ATTACHMENTS FOR FREEFROM (เพิ่มส่วนนี้มาแล้วครับ) ✅✅✅ */}
              <Box
                p={4}
                border={"1px"}
                borderColor="gray.300"
                borderRadius="md"
                bg={"#FFF"}
                mt={4}
              >
                <Box fontWeight="bold" mb={2}>
                  ไฟล์แนบ
                </Box>
                <Box w="100%">
                  <UploadImageBox
                    label="เอกสารอื่น ๆ"
                    fieldKey="otherDoc"
                    uploadFiles={uploadFiles}
                    setUploadFiles={setUploadFiles}
                  />
                </Box>
              </Box>
            </>
          ) : (
            <></>
          )}
          {/* รอกดปุ่ม preview */}
          <br />
          {selectedValue === "MEMO_01" ? (
            <>
              {trueSelected && (
                <>
                  <Box textAlign={"end"}>
                    <Form.Item label={null}>
                      <Button
                        isLoading={submitting}
                        disabled={submitting}
                        bg={"#103533"}
                        color={"#FFF"}
                        type="submit"
                        _hover={{
                          bg: "#103533",
                        }}
                      >
                        <Box>
                          <FaSearch />
                        </Box>
                        <Box ml={2}>Preview</Box>
                      </Button>
                    </Form.Item>
                  </Box>
                </>
              )}
            </>
          ) : (
            <>
              <Box textAlign={"end"}>
                <Form.Item label={null}>
                  <Button
                    isLoading={submitting}
                    disabled={submitting}
                    bg={"#103533"}
                    color={"#FFF"}
                    type="submit"
                    _hover={{
                      bg: "#103533",
                    }}
                  >
                    <Box>
                      <FaSearch />
                    </Box>
                    <Box ml={2}>Preview</Box>
                  </Button>
                </Form.Item>
              </Box>
            </>
          )}
          {/* รอกดปุ่ม preview */}
        </Form>
      </Box>
    </Box>
  );
};

export default Form_memo;
