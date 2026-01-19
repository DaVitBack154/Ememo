import { useEffect, useState } from 'react';
import {
  Form,
  Input,
  DatePicker,
  Select,
  message,
  Space,
  Collapse,
  Modal,
  List,
  Avatar,
  Tag,
  Typography,
} from 'antd';

import {
  MinusCircleOutlined,
  PlusOutlined,
  UserOutlined,
  MailOutlined,
} from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import axiosConfig from '../../utils/axiosConfig';
import { Box, Spinner, Button, Flex } from '@chakra-ui/react';
import Swal from 'sweetalert2';
import { IoChevronBackOutline } from 'react-icons/io5';
import { FaUser } from 'react-icons/fa';
const { Text } = Typography;
const { TextArea } = Input;
import Table_History from '../Table/table_history';
import UploadImageBox from './upload';
import Formworng from './Formworng';
import Formtrue from './Form_true';
import Onlineword from '../Abount/onlineword';
import { IoMdAddCircle } from 'react-icons/io';
import { FaSearch } from 'react-icons/fa';

// Setup dayjs
dayjs.extend(utc);

// ================== HELPERS ==================

// eslint-disable-next-line react-refresh/only-export-components
const A = (v) => (Array.isArray(v) ? v : []);
const trim = (s) => String(s ?? '').trim();

// 1. Helper สำหรับสร้าง String (ใช้กับ toText ตอน Save)
// ผลลัพธ์: ["Name,Position,Email", "Name2,Position2,Email2"]
const formatToString = (list) => {
  return A(list)
    .map((item) => {
      if (typeof item === 'object') {
        const name = trim(item?.name_en);
        const pos = trim(item?.position);
        const email = trim(item?.email);
        const id = trim(item?.userID_Flow || item?.empId); // ดึง ID

        // Format: Name,Position,Email,ID
        return name
          ? `${name}${pos ? ',' + pos : ''}${email ? ',' + email : ''}${
              id ? ',' + id : ''
            }`
          : '';
      }
      return trim(item);
    })
    .filter(Boolean);
};

// 2. Helper สำหรับสร้าง JSON Object + No (ใช้กับ ccText, reviewText ตอน Save)
// แก้ไข Helper นี้ที่ส่วนบนของไฟล์
const formatToJSON = (list) => {
  return A(list)
    .filter((item) => item && (item.name_en || typeof item === 'string'))
    .map((item, index) => {
      if (typeof item === 'object') {
        return {
          no: index + 1,
          name: trim(item?.name_en),
          position: trim(item?.position),
          email: trim(item?.email),
          // ⭐ จุดสำคัญ: บันทึก ID กลับลงไปใน DB
          userID_Flow: item.userID_Flow || item.empId || null,
        };
      }
      return {
        no: index + 1,
        name: trim(item),
        position: '',
        email: '',
        userID_Flow: null,
      };
    });
};

// 3. Helper แปลง String "Name,Pos,Email, Name2,..." กลับเป็น Array Object (ใช้ตอน Load toText)
const parseToTextToArray = (str) => {
  if (!str) return [];
  const parts = str.split(',').map((s) => s.trim());
  const result = [];

  // วนลูปอ่านทีละ 4 ค่า (Name, Pos, Email, ID)
  let i = 0;
  while (i < parts.length) {
    const name = parts[i];
    if (!name) break;

    const position = parts[i + 1] || '';
    const email = parts[i + 2] || '';
    const id = parts[i + 3] || ''; // อ่าน ID ตัวที่ 4

    result.push({
      name_en: name,
      position: position,
      email: email,
      userID_Flow: id, // ใส่กลับเข้า Form
    });
    i += 4;
  }
  return result;
};

// 4. Helper แปลง JSON String กลับเป็น Array Object (ใช้ตอน Load ccText, reviewText)
const parseJsonToArray = (jsonStr) => {
  try {
    const arr = JSON.parse(jsonStr || '[]');
    return Array.isArray(arr)
      ? arr.map((item) => ({
          name_en: item.name,
          position: item.position,
          email: item.email,
          // ⭐ จุดสำคัญที่เคยขาดไป: ดึง ID จาก JSON มาใส่ใน Form
          userID_Flow: item.userID_Flow || item.empId || null,
        }))
      : [];
  } catch (e) {
    console.log(e);
    return [];
  }
};

// ================== COMPONENT ==================

const UpdateForm_Memo = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { id } = useParams();

  // UI states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [memotype, setmemotype] = useState(null);

  // attachments
  const [attachments, setAttachments] = useState([]);
  const [removeAttachmentIds, setRemoveAttachmentIds] = useState([]);
  const [uploadFiles, setUploadFiles] = useState({
    idCard: [],
    bankSlip: [],
    contract: [],
    otherDoc: [],
  });
  console.log(attachments);

  const [statusCC, setStatusCC] = useState('');
  const [statusApp, setStatusApp] = useState('');

  // Upload config
  const FILE_TYPE_MAP = {
    idCard: 'id_card',
    bankSlip: 'bank_slip',
    contract: 'contract',
    otherDoc: 'other',
  };

  // State สำหรับ Formworng / Formtrue
  const [wrongSelected, setWrongSelected] = useState(null);
  const [trueSelected, setTrueSelected] = useState(null);

  // Editor
  const [editorContent, setEditorContent] = useState('');
  const [totalPages, setTotalPages] = useState(1);

  // ================= FETCH DATA =================
  useEffect(() => {
    if (!id) {
      message.error('ไม่มี id ในลิงก์');
      return;
    }

    const fetchMemo = async () => {
      try {
        setLoading(true);
        const { data } = await axiosConfig.get(`/getmemo_id/${id}`);
        if (!data?.status) {
          message.error(data?.msg || 'ไม่พบข้อมูล Memo');
          return;
        }

        const memo = data.data;
        setStatusCC(memo.status_cc);
        setStatusApp(memo.status_approve);
        setmemotype(memo.title);

        // ------ extraData JSON ------
        let extraObj = {};
        try {
          extraObj =
            typeof memo.extraData === 'string'
              ? JSON.parse(memo.extraData || '{}') || {}
              : memo.extraData || {};
        } catch {
          extraObj = {};
        }

        // Setup Editor
        if (extraObj.detail) setEditorContent(extraObj.detail);
        if (extraObj.totalPages) setTotalPages(extraObj.totalPages);

        // Setup Wrong/True selections
        if (extraObj.wrongAccNo || extraObj.wrongNumberBank) {
          setWrongSelected({
            No: extraObj.wrongRefNo || '',
            Entry: extraObj.wrongEntry || 'Recorded',
            CustomerID: extraObj.wrongAccNo,
            TCustomerName: extraObj.wrongAccName || '',
            AccountingData: [
              {
                AccountingNumber: extraObj.wrongNumberBank,
                AccountingType: extraObj.wrongTypeBank,
                institutionNameThai: extraObj.wrongBankName,
              },
            ],
            TCompanyName: extraObj.wrongNameBank,
            CompanyID: extraObj.wrongCompanyID,
            PayAmount: extraObj.amount,
            PayDate: extraObj.transferDate,
          });
        }
        if (extraObj.correctAccNo || extraObj.correctNumberBank) {
          setTrueSelected({
            No: 'History',
            CustomerID: extraObj.correctAccNo,
            PersonalID: extraObj.collec_idCard,
            TCustomerName: extraObj.correctAccName || '',
            AccountingNumber: extraObj.correctNumberBank,
            institutionNameThai: extraObj.correctBankName,
            AccountingType: extraObj.correctTypeBank,
            TCompanyName: extraObj.correctNameBank,
          });
        }

        // Date
        const memoDate = memo?.memoDate
          ? dayjs.utc(memo.memoDate).local()
          : null;

        // ✅ LISTS MAPPING (ใช้ Helper ใหม่)
        const toListObj = parseToTextToArray(memo?.toText);
        const ccListObj = parseJsonToArray(memo?.ccText);
        const reviewListObj = parseJsonToArray(memo?.reviewText);

        // Attachments
        const attachmentsArr = Array.isArray(memo.attachments)
          ? memo.attachments
          : [];
        setAttachments(attachmentsArr);
        setRemoveAttachmentIds([]);

        const FILE_BASE_URL = 'http://localhost:2170/public'; // ⚠️ ตรวจสอบ URL
        const toUploadFile = (att) => ({
          uid: `existing-${att.id}`,
          name: att.filename,
          status: 'done',
          url: `${FILE_BASE_URL}${att.path || ''}`,
          isExisting: true,
          attachmentId: att.id,
          type: att.type,
        });

        const grouped = {
          idCard: [],
          bankSlip: [],
          contract: [],
          otherDoc: [],
        };

        attachmentsArr.forEach((att) => {
          const f = toUploadFile(att);
          switch (att.type) {
            case 'id_card':
              grouped.idCard.push(f);
              break;
            case 'bank_slip':
              grouped.bankSlip.push(f);
              break;
            case 'contract':
              grouped.contract.push(f);
              break;
            default:
              grouped.otherDoc.push(f);
              break;
          }
        });
        setUploadFiles(grouped);

        // Set Form
        form.setFieldsValue({
          id: memo.id,
          memoNo: memo.memoNo,
          typeId: memo.typeId,
          title: memo.title,
          sla: memo.sla,
          companyName: memo.companyName,
          memoDate,
          toList: toListObj,
          ccList: ccListObj,
          reviewList: reviewListObj,
          status_Ememo: memo.status_Ememo,
          reText: memo.reText,
          id_card: memo.id_card,
          flash_type: memo.flash_type,
          extraData: {
            reason: extraObj.reason,
          },
        });
      } catch (err) {
        console.error(err);
        message.error('โหลดข้อมูลล้มเหลว');
      } finally {
        setLoading(false);
      }
    };

    fetchMemo();
  }, [id, form]);

  const handleRemoveExisting = (attachmentId) => {
    setRemoveAttachmentIds((prev) => [...prev, attachmentId]);
    setAttachments((prev) => prev.filter((x) => x.id !== attachmentId));
  };

  // ================= SUBMIT DATA =================
  const onFinish = async (values) => {
    console.log('✅ onFinish values:', values);
    try {
      setSaving(true);
      const fd = new FormData();
      const currentTitle = values.title || memotype;

      // ✅ 1. Handle Lists (แก้ไข Logic Save)
      // toText -> String (Name,Pos,Email)
      const toTextStringArr = formatToString(values.toList);
      fd.append('toText', toTextStringArr.join(', ')); // join ด้วย comma

      // ccText, reviewText -> JSON String
      const ccJsonData = formatToJSON(values.ccList);
      const reviewJsonData = formatToJSON(values.reviewList);
      fd.append('ccText', JSON.stringify(ccJsonData));
      fd.append('reviewText', JSON.stringify(reviewJsonData));

      // 1. ฟังก์ชันดึง ID จาก List (กรองเอาเฉพาะที่มีค่า)
      const getAllIds = (list) =>
        A(list)
          .map((item) => item?.userID_Flow) // ดึง field ID ออกมา
          .filter((id) => id && String(id).trim() !== ''); // กรองตัวว่างทิ้ง

      // 2. รวม ID จาก To, CC, Review เข้าด้วยกัน
      const allIds = [
        ...getAllIds(values.toList),
        ...getAllIds(values.ccList),
        ...getAllIds(values.reviewList),
      ];

      const uniqueRelationIds = [...new Set(allIds)].join(',');
      fd.append('relation_userID', uniqueRelationIds);

      // Status Logic
      if (statusCC === 'Revert' || statusApp === 'Revert') {
        fd.append('status_Ememo', 'Editfrom');
      } else if (values.status_Ememo != null) {
        fd.append('status_Ememo', values.status_Ememo);
      }

      // Append Basic Fields
      const appendIfExist = (key, value) => {
        if (value != null) fd.append(key, String(value));
      };
      appendIfExist('typeId', values.typeId);
      appendIfExist('title', values.title);
      appendIfExist('sla', values.sla);
      appendIfExist('companyName', values.companyName);
      appendIfExist('reText', values.reText);
      appendIfExist('id_card', values.id_card);
      appendIfExist('refDocument', values.refDocument);
      if (values.memoDate) {
        fd.append('memoDate', values.memoDate.format('YYYY-MM-DD'));
      }

      // Extra Data Logic
      let extra = { ...(values.extraData || {}) };

      if (currentTitle === 'Memo-Free-Form') {
        if (editorContent) {
          extra.detail = editorContent;
          extra.totalPages = totalPages;
        }
      } else if (currentTitle === 'Memo-ขอปรับปรุงรายการโอนเงินผิดบัญชี') {
        // Wrong Side
        if (wrongSelected) {
          const acc = wrongSelected.AccountingData?.[0] || {};
          const wrongData = {
            wrongEntry: wrongSelected.Entry,
            wrongRefNo: wrongSelected.No,
            wrongAccNo: wrongSelected.CustomerID || values.fail_numbersin || '',
            wrongAccName: wrongSelected
              ? `${wrongSelected.TCustomerName || ''} ${
                  wrongSelected.TCustomerSurname || ''
                }`.trim()
              : values.fail_namesin || '',
            wrongNumberBank:
              acc.AccountingNumber || values.fail_numberbank || '',
            wrongTypeBank: acc.AccountingType || values.fail_typebank || '',
            wrongBankName: acc.institutionNameThai || values.fail_bank || '',
            wrongNameBank:
              wrongSelected.TCompanyName || values.fail_namebank || '',
            wrongCompanyID:
              wrongSelected.CompanyID || values.fail_companyID || '',
            amount:
              wrongSelected.PayAmount ??
              (values.amount ? Number(values.amount) : null),
            transferDate: wrongSelected.PayDate
              ? dayjs(wrongSelected.PayDate).toISOString()
              : values.date_action
              ? dayjs(values.date_action).toISOString()
              : null,
          };
          Object.assign(extra, wrongData);
        }

        // Correct Side
        if (trueSelected) {
          const correctData = {
            correctAccNo:
              trueSelected.CustomerID || values.collec_numbersin || '',
            collec_idCard:
              trueSelected.PersonalID || values.collec_idCard || '',
            correctAccName: trueSelected
              ? `${trueSelected.TCustomerName || ''} ${
                  trueSelected.TCustomerSurname || ''
                }`.trim()
              : values.collec_namesin || '',
            correctNumberBank:
              trueSelected.AccountingNumber || values.collec_numberbank || '',
            correctBankName:
              trueSelected.institutionNameThai || values.collec_bank || '',
            correctTypeBank:
              trueSelected.AccountingType || values.collec_typebank || '',
            correctNameBank:
              trueSelected.TCompanyName || values.collec_namebank || '',
          };
          Object.assign(extra, correctData);
        }
      }

      if (extra.amount != null) {
        const n = Number(String(extra.amount).replace(/,/g, ''));
        extra.amount = isNaN(n) ? null : n;
      }
      fd.append('extraData', JSON.stringify(extra));

      // Attachments
      if (removeAttachmentIds?.length > 0) {
        fd.append('removeAttachmentIds', removeAttachmentIds.join(','));
      }
      const appendFiles = (files, typeKey) => {
        (files || []).forEach((f) => {
          if (f.isExisting) return;
          const raw = f.originFileObj ?? f;
          if (raw instanceof File || raw instanceof Blob) {
            fd.append('files', raw, raw.name || f.name || 'file');
            fd.append('fileTypes', typeKey);
          }
        });
      };
      appendFiles(uploadFiles.idCard, FILE_TYPE_MAP.idCard);
      appendFiles(uploadFiles.bankSlip, FILE_TYPE_MAP.bankSlip);
      appendFiles(uploadFiles.contract, FILE_TYPE_MAP.contract);
      appendFiles(uploadFiles.otherDoc, FILE_TYPE_MAP.otherDoc);

      const { data } = await axiosConfig.put(`/updatememo/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (!data?.status) throw new Error(data?.msg || 'อัปเดตไม่สำเร็จ');

      const updatedMemo = data?.data?.memo;
      const updatedAttachments =
        data?.data?.files || updatedMemo?.attachments || [];

      await Swal.fire({
        icon: 'success',
        title: 'Update ข้อมูลสำเร็จ',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
      });

      if (updatedMemo?.title === 'Memo-Free-Form') {
        navigate(`/previewfree_from/${id}`, {
          state: { memo: updatedMemo, attachments: updatedAttachments },
        });
      } else {
        navigate(`/preview/${id}`, {
          state: { memo: updatedMemo, attachments: updatedAttachments },
        });
      }
    } catch (err) {
      console.error(err);
      message.error(err.message || 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  // ✅ 1. เพิ่ม State สำหรับ Search และ Mode
  const [showApprove, setShowApprove] = useState(false);
  const [showReviewSearch, setShowReviewSearch] = useState(false);
  const [showCCSearch, setShowCCSearch] = useState(false);
  const [currentMode, setCurrentMode] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchResult, setSearchResult] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);

  // --- 2. ฟังก์ชันค้นหา (แก้ไขแล้ว) ---
  const onSearch = async (value) => {
    if (!value) {
      message.warning('กรุณากรอกชื่อก่อนค้นหา');
      return;
    }

    setSearchLoading(true); // ✅ แก้เป็น setSearchLoading
    try {
      const res = await axiosConfig.get(`/findname/${value}`);
      if (res.status === 200 && res.data.status === true) {
        setSearchResult(res.data.data);
        setIsModalOpen(true);
      } else {
        message.warning('ไม่พบข้อมูลรายชื่อนี้');
        setSearchResult([]);
      }
    } catch (error) {
      console.error('Error:', error);
      message.error('ไม่สามารถเชื่อมต่อ API ได้');
    } finally {
      setSearchLoading(false); // ✅ แก้เป็น setSearchLoading
    }
  };

  // ✅ 2. แก้ไข handleSelectName (เหมือน Insert)
  const handleSelectName = (item) => {
    const newPerson = {
      name_en: item.EUserName || '',
      name_th: item.TUserName || '',
      position: item.Position || '',
      email: item.EmailName || '',
      userID_Flow: item.UserID || '',
    };

    if (currentMode === 'approve') {
      form.setFieldsValue({ toList: [newPerson] });
      setShowApprove(false);
    } else if (currentMode === 'review') {
      const currentList = form.getFieldValue('reviewList') || [];
      if (!currentList.some((p) => p.userID_Flow === newPerson.userID_Flow)) {
        form.setFieldsValue({ reviewList: [...currentList, newPerson] });
      }
      setShowReviewSearch(false);
    } else if (currentMode === 'cc') {
      const currentList = form.getFieldValue('ccList') || [];
      if (!currentList.some((p) => p.userID_Flow === newPerson.userID_Flow)) {
        form.setFieldsValue({ ccList: [...currentList, newPerson] });
      }
      setShowCCSearch(false);
    }
    setIsModalOpen(false);
    setSearchTerm('');
  };

  // Helper สำหรับกดค้นหา (ปรับให้รองรับ Mode)
  const triggerSearch = (term, mode) => {
    setCurrentMode(mode); // set mode ก่อนค้นหา
    onSearch(term);
  };

  return (
    <>
      {loading ? (
        <Spinner />
      ) : (
        <>
          <Box bg={'gray.100'} p={5}>
            {/* Header */}
            <Box
              bg={'#103533'}
              p={2}
              rounded={'5px'}
              display={'flex'}
              justifyContent={'space-between'}
              alignItems={'center'}
            >
              <Box
                color={'#FFF'}
                cursor={'pointer'}
                onClick={() => navigate(-1)}
              >
                <IoChevronBackOutline size={25} />
              </Box>
              <Box color={'#FFF'}>Form Memo (Edit)</Box>
              <Box>d</Box>
            </Box>

            <Box p={3} bg={'#FFF'}>
              {/* History Section */}
              {form.getFieldValue('status_Ememo') === 'draft' ? (
                // ✅ (ฟ) ถ้าเป็น Draft ให้แสดงส่วนนี้
                <></>
              ) : (
                // ❌ (น) ถ้าไม่ใช่ Draft ให้แสดงส่วนนี้
                <>
                  <Box
                    p={2}
                    border={'1px'}
                    borderColor="gray.300"
                    borderRadius="md"
                    bg={'#FFF'}
                    mt={3}
                  >
                    <Box position="relative" w="100%" mb={2}>
                      <Flex
                        bg="#0E5559"
                        color="white"
                        fontWeight="bold"
                        px={8}
                        py={1}
                        w="fit-content"
                        clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
                      >
                        <Box fontSize={'sm'}>History</Box>
                      </Flex>
                      <Box
                        position="absolute"
                        bottom="0"
                        left="0"
                        w="100%"
                        borderBottom="1px solid #E57373"
                      />
                    </Box>
                    <Collapse
                      size="small"
                      defaultActiveKey={['1']}
                      items={[
                        {
                          key: '1',
                          label: 'ประวัติเอกสาร',
                          children: (
                            <Box mt={3}>
                              <Table_History />
                            </Box>
                          ),
                        },
                      ]}
                    />
                  </Box>
                  <br />
                </>
              )}

              {/* ===== FORM START ===== */}
              <Form
                form={form}
                onFinish={onFinish}
                autoComplete="off"
                className="from-a"
              >
                {/* ---------------- TYPE 1 ---------------- */}
                {memotype === 'Memo-ขอปรับปรุงรายการโอนเงินผิดบัญชี' ? (
                  <>
                    <Box display="flex" gap={3}>
                      {form.getFieldValue('memoNo') && (
                        <Box flex="1">
                          <Form.Item label="Memo No" name="memoNo">
                            <Input disabled />
                          </Form.Item>
                        </Box>
                      )}
                      <Box flex="1">
                        <Form.Item
                          label="ประเภท"
                          name="typeId"
                          rules={[{ required: true }]}
                        >
                          <Select
                            placeholder="เลือกประเภท"
                            disabled
                            options={[
                              {
                                value: 1,
                                label: 'Memo-ขอปรับปรุงรายการโอนเงินผิดบัญชี',
                              },
                            ]}
                          />
                        </Form.Item>
                      </Box>
                    </Box>

                    <Box display="flex" gap={3}>
                      <Box flex="1">
                        <Form.Item label="วันที่ Memo" name="memoDate">
                          <DatePicker
                            format="DD/MM/YYYY"
                            style={{ width: '100%' }}
                          />
                        </Form.Item>
                      </Box>
                      <Box flex="1">
                        <Form.Item name="sla" label="SLA เอกสาร">
                          <Select>
                            <Select.Option value="Normal">Normal</Select.Option>
                            <Select.Option value="Urgent">Urgent</Select.Option>
                          </Select>
                        </Form.Item>
                      </Box>
                      <Box flex="1">
                        <Form.Item name="flash_type" label={'เลือกประเภท'}>
                          <Select>
                            <Select.Option value={'one'}>
                              ปรับปรุงการชำระเงินของลูกค้า - รายเดียวกัน
                            </Select.Option>
                            <Select.Option value={'two'}>
                              ปรับปรุงการชำระเงินของลูกค้า - คนละราย
                            </Select.Option>
                            <Select.Option value={'three'}>
                              ปรับปรุงการชำระเงินของลูกค้า - โอนคืน
                            </Select.Option>
                          </Select>
                        </Form.Item>
                      </Box>
                    </Box>

                    {/* ✅ TO LIST SECTION */}
                    <Box display="flex" gap={3}>
                      <Box w={'50%'}>
                        <Box display={'flex'} alignItems={'center'} mb={1}>
                          <Box
                            bg="#0E5559"
                            color="white"
                            p={1}
                            rounded={'md'}
                            display={'flex'}
                            px={2}
                          >
                            <FaUser size={18} />
                            <Box ml={2}>To [ : ]</Box>
                          </Box>
                        </Box>
                        <Form.List name="toList">
                          {(fields, { add, remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }) => (
                                <Space
                                  key={key}
                                  style={{ display: 'flex', marginBottom: 8 }}
                                  align="baseline"
                                >
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'name_en']}
                                    style={{ width: 160 }}
                                  >
                                    <Input placeholder="Name" />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: 160 }}
                                  >
                                    <Input placeholder="Position" />
                                  </Form.Item>
                                  {/* ✅ เพิ่ม Email */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'email']}
                                    style={{ width: 180 }}
                                  >
                                    <Input placeholder="Email" />
                                  </Form.Item>
                                  {fields.length > 0 && (
                                    <MinusCircleOutlined
                                      onClick={() => remove(name)}
                                    />
                                  )}
                                </Space>
                              ))}
                              {/* ปุ่ม Add (ถ้าต้องการให้เพิ่มคนได้) */}
                              <Form.Item>
                                <Button
                                  type="dashed"
                                  onClick={() => add()}
                                  block
                                  icon={<PlusOutlined />}
                                >
                                  Add To
                                </Button>
                              </Form.Item>
                            </>
                          )}
                        </Form.List>
                      </Box>

                      {/* ✅ CC LIST SECTION */}
                      <Box w={'50%'}>
                        <Box display={'flex'} alignItems={'center'} mb={1}>
                          <Box
                            bg="#0E5559"
                            color="white"
                            p={1}
                            rounded={'md'}
                            display={'flex'}
                            px={2}
                          >
                            <FaUser size={18} />
                            <Box ml={2}>CC [ : ]</Box>
                          </Box>
                        </Box>
                        <Form.List name="ccList">
                          {(fields, { add, remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }) => (
                                <Space
                                  key={key}
                                  style={{ display: 'flex', marginBottom: 8 }}
                                  align="baseline"
                                >
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'name_en']}
                                    style={{ width: 160 }}
                                  >
                                    <Input placeholder="Name" />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: 160 }}
                                  >
                                    <Input placeholder="Position" />
                                  </Form.Item>
                                  {/* ✅ เพิ่ม Email */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'email']}
                                    style={{ width: 180 }}
                                  >
                                    <Input placeholder="Email" />
                                  </Form.Item>
                                  <MinusCircleOutlined
                                    onClick={() => remove(name)}
                                  />
                                </Space>
                              ))}
                              <Form.Item>
                                <Button
                                  type="dashed"
                                  onClick={() => add()}
                                  block
                                  icon={<PlusOutlined />}
                                >
                                  Add CC
                                </Button>
                              </Form.Item>
                            </>
                          )}
                        </Form.List>
                      </Box>
                    </Box>

                    {/* Form Wrong/True Section */}
                    <Box display={'flex'} w={'100%'} gap={2}>
                      <Box w={'50%'}>
                        <Formworng
                          selecoptions={wrongSelected}
                          onChangeSelecoptions={setWrongSelected}
                        />
                      </Box>
                      <Box w={'50%'}>
                        {wrongSelected && (
                          <Formtrue
                            wrongSelected={wrongSelected}
                            trueSelecoptions={trueSelected}
                            onChangeTrueSelecoptions={setTrueSelected}
                          />
                        )}
                      </Box>
                    </Box>

                    {/* Reason & Attachments */}
                    <Box
                      p={2}
                      border={'1px'}
                      borderColor="gray.300"
                      borderRadius="md"
                      bg={'#FFF'}
                      my={3}
                    >
                      <Box>สาเหตุที่โอนผิด</Box>
                      <Form.Item
                        name={['extraData', 'reason']}
                        rules={[{ required: true }]}
                      >
                        <TextArea rows={4} />
                      </Form.Item>
                      {/* Attachments Uploaders */}
                      <Box w="100%" mb={6}>
                        <UploadImageBox
                          label="สำเนา Pay Slip"
                          fieldKey="bankSlip"
                          uploadFiles={uploadFiles}
                          setUploadFiles={setUploadFiles}
                          onRemoveExisting={handleRemoveExisting}
                        />
                        <UploadImageBox
                          label="สำเนาคำร้อง"
                          fieldKey="idCard"
                          uploadFiles={uploadFiles}
                          setUploadFiles={setUploadFiles}
                          onRemoveExisting={handleRemoveExisting}
                        />
                        <UploadImageBox
                          label="สำเนาบัญชีธนาคาร"
                          fieldKey="contract"
                          uploadFiles={uploadFiles}
                          setUploadFiles={setUploadFiles}
                          onRemoveExisting={handleRemoveExisting}
                        />
                        <UploadImageBox
                          label="เอกสารอื่น ๆ"
                          fieldKey="otherDoc"
                          uploadFiles={uploadFiles}
                          setUploadFiles={setUploadFiles}
                          onRemoveExisting={handleRemoveExisting}
                        />
                      </Box>
                    </Box>
                  </>
                ) : memotype === 'Memo-Free-Form' ? (
                  /* ---------------- TYPE 2: FreeFrom ---------------- */
                  <>
                    <Box
                      display={'flex'}
                      w={'100%'}
                      justifyContent={'space-between'}
                      gap={2}
                    >
                      <Box w={'33%'}>
                        <Form.Item
                          label="วันที่ Memo"
                          name="memoDate"
                          rules={[{ required: true, message: 'Please!' }]}
                        >
                          <DatePicker style={{ width: '100%' }} />
                        </Form.Item>
                      </Box>
                      <Box w={'33%'}>
                        <Form.Item
                          name={'sla'}
                          rules={[{ required: true }]}
                          label={'SLA เอกสาร'}
                        >
                          <Select placeholder="เลือกประเภท">
                            <Select.Option value={'Normal'}>
                              Normal
                            </Select.Option>
                            <Select.Option value={'Urgent'}>
                              Urgent
                            </Select.Option>
                          </Select>
                        </Form.Item>
                      </Box>
                      <Box w={'33%'}>
                        <Form.Item
                          name="companyName"
                          label="บริษัท"
                          rules={[{ required: true }]}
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
                      <Box>RE</Box>
                      <Form.Item name="reText">
                        <Input maxLength={200} />
                      </Form.Item>
                    </Box>

                    {/* ---------- TO CC(ทั้งหมด) ---------- */}
                    <Box
                      display={'flex'}
                      gap={4}
                      w={'100%'}
                      alignItems="flex-start"
                      mb={6}
                    >
                      {/* ==================== 1. TO LIST (ผู้เรียน/ถึง) ==================== */}
                      <Box w={'33%'}>
                        <Box display={'flex'} mb={2}>
                          <Box
                            bg="#0E5559"
                            color="white"
                            p={1}
                            rounded={'md'}
                            display={'flex'}
                            alignItems={'center'}
                            px={2}
                          >
                            <FaUser size={18} />
                            <Box ml={2}>To [ : ]</Box>
                          </Box>
                        </Box>

                        <Form.List name="toList">
                          {(fields, { remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }) => (
                                <Box
                                  key={key}
                                  style={{
                                    display: 'flex',
                                    gap: 6,
                                    alignItems: 'baseline',
                                    marginBottom: 8,
                                  }}
                                >
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'name_en']}
                                    style={{ width: '45%', marginBottom: 0 }}
                                  >
                                    <Input placeholder="Name" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: '45%', marginBottom: 0 }}
                                  >
                                    <Input placeholder="Position" readOnly />
                                  </Form.Item>

                                  {/* Hidden Fields */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'userID_Flow']}
                                    // style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'email']}
                                    style={{ display: 'none' }}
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
                                        color: 'red',
                                        cursor: 'pointer',
                                        fontSize: '18px',
                                      }}
                                    />
                                  )}
                                </Box>
                              ))}

                              {/* ปุ่ม Add To (ซ่อนเมื่อเปิด Search หรือมีข้อมูลแล้ว) */}
                              {fields.length === 0 && !showApprove && (
                                <Button
                                  bg={'#0E5559'}
                                  color={'#FFF'}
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
                                      onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                      }
                                      style={{
                                        borderTopRightRadius: 0,
                                        borderBottomRightRadius: 0,
                                      }}
                                    />
                                    <Button
                                      style={{
                                        backgroundColor: '#0E5559',
                                        color: 'white',
                                        borderTopLeftRadius: 0,
                                        borderBottomLeftRadius: 0,
                                      }}
                                      loading={searchLoading}
                                      onClick={() =>
                                        triggerSearch(searchTerm, 'approve')
                                      }
                                    >
                                      <FaSearch />
                                    </Button>
                                    <Button
                                      type="text"
                                      danger
                                      onClick={() => setShowApprove(false)}
                                    >
                                      ยกเลิก
                                    </Button>
                                  </Box>
                                </Box>
                              )}
                            </>
                          )}
                        </Form.List>
                      </Box>

                      {/* ==================== 2. REVIEW LIST (แก้ไขแล้ว) ==================== */}
                      <Box w={'33%'}>
                        <Box display={'flex'} mb={2}>
                          <Box
                            bg="#0E5559"
                            color="white"
                            p={1}
                            rounded={'md'}
                            display={'flex'}
                            alignItems={'center'}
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
                                    display: 'flex',
                                    gap: 6,
                                    alignItems: 'baseline',
                                    width: '100%',
                                    marginBottom: 8,
                                  }}
                                >
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'name_en']}
                                    style={{ width: '45%', marginBottom: 0 }}
                                  >
                                    <Input placeholder="Name" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: '45%', marginBottom: 0 }}
                                  >
                                    <Input placeholder="Position" readOnly />
                                  </Form.Item>

                                  {/* Hidden Fields */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'userID_Flow']}
                                    // style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'email']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>

                                  {/* ✅ แก้ไข: โชว์ปุ่มลบเสมอ ไม่ต้องเช็ค fields.length > 1 */}
                                  <MinusCircleOutlined
                                    onClick={() => remove(name)}
                                    style={{
                                      color: 'red',
                                      fontSize: '18px',
                                      cursor: 'pointer',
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
                                    bg={'#0E5559'}
                                    color={'#FFFF'}
                                    p={1}
                                    size={'sm'}
                                    onClick={() => {
                                      setShowReviewSearch(true);
                                      setSearchTerm('');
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
                                      onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                      }
                                      style={{
                                        borderTopRightRadius: 0,
                                        borderBottomRightRadius: 0,
                                      }}
                                    />
                                    <Button
                                      style={{
                                        backgroundColor: '#0E5559',
                                        color: 'white',
                                        borderTopLeftRadius: 0,
                                        borderBottomLeftRadius: 0,
                                      }}
                                      loading={searchLoading}
                                      onClick={() =>
                                        triggerSearch(searchTerm, 'review')
                                      }
                                    >
                                      <FaSearch />
                                    </Button>
                                    <Button
                                      type="text"
                                      danger
                                      onClick={() => setShowReviewSearch(false)}
                                    >
                                      ยกเลิก
                                    </Button>
                                  </Box>
                                </Box>
                              )}
                            </>
                          )}
                        </Form.List>
                      </Box>

                      {/* ==================== 3. CC LIST (แก้ไขแล้ว) ==================== */}
                      <Box w={'33%'}>
                        <Box display={'flex'} mb={2}>
                          <Box
                            bg="#0E5559"
                            color="white"
                            p={1}
                            rounded={'md'}
                            display={'flex'}
                            alignItems={'center'}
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
                                    display: 'flex',
                                    gap: 6,
                                    alignItems: 'baseline',
                                    width: '100%',
                                    marginBottom: 8,
                                  }}
                                >
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'name_en']}
                                    style={{ width: '45%', marginBottom: 0 }}
                                  >
                                    <Input placeholder="Name" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: '45%', marginBottom: 0 }}
                                  >
                                    <Input placeholder="Position" readOnly />
                                  </Form.Item>

                                  {/* Hidden Fields */}
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'userID_Flow']}
                                    // style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'email']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>

                                  {/* ✅ แก้ไข: โชว์ปุ่มลบเสมอ */}
                                  <MinusCircleOutlined
                                    onClick={() => remove(name)}
                                    style={{
                                      color: 'red',
                                      fontSize: '18px',
                                      cursor: 'pointer',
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
                                    bg={'#0E5559'}
                                    color={'#FFFF'}
                                    p={1}
                                    size={'sm'}
                                    // icon={<IoMdAddCircle size={20} />}
                                    onClick={() => {
                                      setShowCCSearch(true);
                                      setSearchTerm('');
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
                                      onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                      }
                                      style={{
                                        borderTopRightRadius: 0,
                                        borderBottomRightRadius: 0,
                                      }}
                                    />
                                    <Button
                                      style={{
                                        backgroundColor: '#0E5559',
                                        color: 'white',
                                        borderTopLeftRadius: 0,
                                        borderBottomLeftRadius: 0,
                                      }}
                                      loading={searchLoading}
                                      onClick={() =>
                                        triggerSearch(searchTerm, 'cc')
                                      }
                                    >
                                      <FaSearch />
                                    </Button>
                                    <Button
                                      type="text"
                                      danger
                                      onClick={() => setShowCCSearch(false)}
                                    >
                                      ยกเลิก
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
                      title="เลือกรายชื่อ Approve"
                      open={isModalOpen}
                      onCancel={() => setIsModalOpen(false)}
                      footer={[
                        <Button
                          key="close"
                          onClick={() => setIsModalOpen(false)}
                        >
                          ปิด
                        </Button>,
                      ]}
                    >
                      <List
                        itemLayout="horizontal"
                        dataSource={searchResult}
                        loading={loading}
                        renderItem={(item) => (
                          <List.Item
                            actions={[
                              <Button
                                type="primary"
                                ghost // ใช้ปุ่มแบบโปร่งให้ดูไม่หนักเกินไป
                                style={{
                                  borderColor: '#0E5559',
                                  color: '#0E5559',
                                  borderRadius: '20px', // ทำปุ่มมนๆ ให้เข้ากับ Avatar
                                  padding: '0 20px',
                                }}
                                onClick={() => handleSelectName(item)}
                              >
                                เลือก
                              </Button>,
                            ]}
                            style={{
                              padding: '16px',
                              borderBottom: '1px solid #f0f0f0',
                              transition: 'all 0.2s',
                              cursor: 'pointer',
                            }}
                            // เพิ่มลูกเล่นเวลาเอาเมาส์ชี้
                            onMouseEnter={(e) =>
                              (e.currentTarget.style.backgroundColor =
                                '#f9f9f9')
                            }
                            onMouseLeave={(e) =>
                              (e.currentTarget.style.backgroundColor =
                                'transparent')
                            }
                          >
                            <List.Item.Meta
                              // 1. ปรับ Avatar ให้สวย กลมมน และตัวอักษรอยู่ตรงกลางเป๊ะ
                              avatar={
                                <Avatar
                                  size={46} // ขยายใหญ่ขึ้นอีกนิดให้ดูเต็มตา
                                  style={{
                                    backgroundColor: '#6f42c1',
                                    fontSize: '24px',
                                    fontWeight: 'bold', // เพิ่มความหนาตัวอักษรให้ดูเด่น
                                    display: 'flex', // ใช้ flex เพื่อจัดกึ่งกลาง
                                    alignItems: 'center', // แนวตั้งกลาง
                                    justifyContent: 'center', // แนวนอนกลาง
                                    border: '2px solid #fff', // เพิ่มขอบขาวเล็กน้อยให้ดูมีมิติ
                                    boxShadow: '0 2px 8px rgba(0,0,0,0.1)', // เพิ่มเงาจางๆ
                                  }}
                                >
                                  {item.EUserName ? (
                                    item.EUserName.charAt(0).toUpperCase()
                                  ) : (
                                    <UserOutlined />
                                  )}
                                </Avatar>
                              }
                              // 2. ปรับชื่อให้ดูโปร่ง สบายตา แต่ยังชิดกันแบบพอดี
                              title={
                                <div
                                  onClick={() => handleSelectName(item)}
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    justifyContent: 'center', // จัดให้อยู่กึ่งกลางแนวตั้งเทียบกับ Avatar
                                    height: '100%',
                                    cursor: 'pointer',
                                  }}
                                >
                                  {/* ชื่ออังกฤษ: ตัวหนา สีเข้ม ใหญ่ชัดเจน */}
                                  <Text
                                    style={{
                                      fontSize: '17px',
                                      fontWeight: 700,
                                      color: '#2c3e50',
                                      lineHeight: '1.2', // ระยะห่างบรรทัดพอดีๆ ไม่ชิดเกินไป
                                      marginBottom: '2px', // เว้นระยะห่างจากชื่อไทยนิดเดียว
                                    }}
                                  >
                                    {item.EUserName || '-'}
                                  </Text>

                                  {/* ชื่อไทย: สีเทา ตัวเล็กลงนิดหน่อย */}
                                  <Text
                                    style={{
                                      fontSize: '14px',
                                      color: '#7f8c8d',
                                      fontWeight: 400,
                                      lineHeight: '1',
                                    }}
                                  >
                                    {item.TUserName || '-'}
                                  </Text>
                                </div>
                              }
                              // 3. ปรับส่วนข้อมูล ID/Email ให้ดูเป็นระเบียบ
                              description={
                                <div
                                  style={{
                                    alignItems: 'center',
                                    gap: 16, // เว้นระยะห่างระหว่างกลุ่มข้อมูลให้ชัดเจน
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  {/* ID Group */}
                                  <Box display={'none'}>
                                    <Text
                                      style={{
                                        fontSize: '13px',
                                        color: '#666',
                                      }}
                                    >
                                      ID:
                                      <span
                                        style={{
                                          fontWeight: 600,
                                          color: '#333',
                                        }}
                                      >
                                        {item.UserID || '-'}
                                      </span>
                                    </Text>
                                  </Box>

                                  {/* ID Group */}
                                  <div>
                                    <Text
                                      style={{
                                        fontSize: '13px',
                                        color: '#666',
                                      }}
                                    >
                                      Position:
                                      <span
                                        style={{
                                          fontWeight: 600,
                                          color: '#333',
                                        }}
                                      >
                                        {item.Position || '-'}
                                      </span>
                                    </Text>
                                  </div>

                                  {/* Email Group - มีเส้นคั่นบางๆ ถ้ามีข้อมูล */}
                                  {item.EmailName && (
                                    <>
                                      <div
                                        style={{
                                          display: 'flex',
                                          alignItems: 'center',
                                          gap: 6,
                                        }}
                                      >
                                        <MailOutlined
                                          style={{
                                            color: '#0E5559',
                                            fontSize: '14px',
                                          }}
                                        />
                                        <Text
                                          style={{
                                            fontSize: '13px',
                                            color: '#666',
                                          }}
                                        >
                                          {item.EmailName}
                                        </Text>
                                      </div>
                                    </>
                                  )}
                                </div>
                              }
                            />
                          </List.Item>
                        )}
                      />
                    </Modal>

                    {/* EDITOR SECTION */}
                    <Box mt={4}>
                      <Onlineword
                        key={id || 'editor'}
                        value={editorContent}
                        onChange={(newContent) => setEditorContent(newContent)}
                        onPageChange={(pages) => setTotalPages(pages)}
                      />
                    </Box>

                    {/* ATTACHMENTS FOR FREEFROM */}
                    <Box
                      p={4}
                      border={'1px'}
                      borderColor="gray.300"
                      borderRadius="md"
                      bg={'#FFF'}
                      mt={4}
                    >
                      <Box fontWeight="bold" mb={2}>
                        ไฟล์แนบ
                      </Box>
                      <Box w="100%">
                        <UploadImageBox
                          label="ไฟล์แนบ"
                          fieldKey="otherDoc"
                          uploadFiles={uploadFiles}
                          setUploadFiles={setUploadFiles}
                          onRemoveExisting={handleRemoveExisting}
                        />
                      </Box>
                    </Box>
                  </>
                ) : null}

                {/* Submit Button */}
                <Box textAlign={'end'} mt={5}>
                  <Form.Item label={null}>
                    <Button
                      isLoading={saving}
                      bg={'#103533'}
                      color={'#FFF'}
                      type="submit"
                      _hover={{ bg: '#103533' }}
                    >
                      Save
                    </Button>
                  </Form.Item>
                </Box>
              </Form>
            </Box>
          </Box>
        </>
      )}
    </>
  );
};

export default UpdateForm_Memo;
