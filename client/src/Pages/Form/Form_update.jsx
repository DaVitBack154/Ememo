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
  Typography,
  Button as AntButton,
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
import { FaUser, FaSearch, FaUserFriends } from 'react-icons/fa';
import { IoMdAddCircle, IoMdCloseCircle } from 'react-icons/io';
import { MdEmail } from 'react-icons/md';

const { Text } = Typography;
const { TextArea } = Input;

import Table_History from '../Table/table_history';
import UploadImageBox from './upload';
import Formworng from './Formworng';
import Formtrue from './Form_true';
import Onlineword from '../Abount/onlineword';

// Setup dayjs
dayjs.extend(utc);

// ================== HELPERS ==================

// eslint-disable-next-line react-refresh/only-export-components
const A = (v) => (Array.isArray(v) ? v : []);
const trim = (s) => String(s ?? '').trim();

// 1. Helper สำหรับสร้าง String (ใช้กับ toText ตอน Save)
const formatToString = (list) => {
  return A(list)
    .map((item) => {
      if (typeof item === 'object') {
        const name = trim(item?.name_en);
        const pos = trim(item?.position);
        const email = trim(item?.email);
        const id = trim(item?.userID_Flow || item?.empId);
        const shortName = trim(item?.shortName); // ✅ เพิ่ม shortName

        return name
          ? `${name}${pos ? ',' + pos : ''}${email ? ',' + email : ''}${
              id ? ',' + id : ''
            }${shortName ? ',' + shortName : ''}`
          : '';
      }
      return trim(item);
    })
    .filter(Boolean);
};

// 2. Helper สำหรับสร้าง JSON Object + No (ใช้กับ ccText, reviewText ตอน Save)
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
          shortName: trim(item?.shortName), // ✅ เพิ่ม shortName
          userID_Flow: item.userID_Flow || item.empId || null,
        };
      }
      return {
        no: index + 1,
        name: trim(item),
        position: '',
        email: '',
        shortName: '',
        userID_Flow: null,
      };
    });
};

// 3. Helper แปลง String เป็น Array (ใช้ตอน Load toText)
const parseToTextToArray = (str) => {
  if (!str) return [];
  const parts = str.split(',').map((s) => s.trim());
  const result = [];
  let i = 0;
  while (i < parts.length) {
    const name = parts[i];
    if (!name) break;
    const position = parts[i + 1] || '';
    const email = parts[i + 2] || '';
    const id = parts[i + 3] || '';
    const shortName = parts[i + 4] || ''; // ✅ เพิ่ม shortName
    result.push({
      name_en: name,
      position: position,
      email: email,
      userID_Flow: id,
      shortName: shortName, // ✅ เพิ่ม shortName
    });
    i += 5; // ✅ แก้เป็น 5 เพราะเพิ่ม shortName
  }
  return result;
};

// 4. Helper แปลง JSON String เป็น Array (Legacy support)
const parseJsonToArray = (jsonStr) => {
  try {
    const arr = JSON.parse(jsonStr || '[]');
    return Array.isArray(arr)
      ? arr.map((item) => ({
          name_en: item.name,
          position: item.position,
          email: item.email,
          userID_Flow: item.userID_Flow || item.empId || null,
          shortName: item.shortName || item.short_name || '', // ✅ เพิ่ม shortName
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

  // Search states
  const [showApprove, setShowApprove] = useState(false);
  const [showReviewSearch, setShowReviewSearch] = useState(false);
  const [showCCSearch, setShowCCSearch] = useState(false);
  const [currentMode, setCurrentMode] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchResult, setSearchResult] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  // ✅ เพิ่ม State สำหรับเก็บ Position ที่ user เลือก (key = UserID)
  const [selectedPositions, setSelectedPositions] = useState({});

  // attachments
  const [attachments, setAttachments] = useState([]);
  console.log(attachments);
  const [removeAttachmentIds, setRemoveAttachmentIds] = useState([]);
  const [uploadFiles, setUploadFiles] = useState({
    idCard: [],
    bankSlip: [],
    contract: [],
    otherDoc: [],
  });

  const [statusCC, setStatusCC] = useState('');
  const [statusApp, setStatusApp] = useState('');

  const FILE_TYPE_MAP = {
    idCard: 'id_card',
    bankSlip: 'bank_slip',
    contract: 'contract',
    otherDoc: 'other',
  };

  const [wrongSelected, setWrongSelected] = useState(null);
  const [trueSelected, setTrueSelected] = useState(null);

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

        let extraObj = {};
        try {
          extraObj =
            typeof memo.extraData === 'string'
              ? JSON.parse(memo.extraData || '{}') || {}
              : memo.extraData || {};
        } catch {
          extraObj = {};
        }

        if (extraObj.detail) setEditorContent(extraObj.detail);
        if (extraObj.totalPages) setTotalPages(extraObj.totalPages);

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

        const memoDate = memo?.memoDate
          ? dayjs.utc(memo.memoDate).local()
          : null;

        // ✅ LISTS MAPPING (รองรับทั้ง Participants และ Legacy)
        const toListObj = parseToTextToArray(memo?.toText);

        let reviewListObj = [];
        let ccListObj = [];

        // 1. ลองดึงจาก Participants (ระบบใหม่)
        if (Array.isArray(memo.participants) && memo.participants.length > 0) {
          reviewListObj = memo.participants
            .filter((p) => p.role === 'Reviewer')
            .map((p) => ({
              name_en: p.name,
              position: p.position,
              email: p.email,
              userID_Flow: p.userId || p.userID_Flow,
              shortName: p.shortName, // ✅ เพิ่ม shortName
            }));
          ccListObj = memo.participants
            .filter((p) => p.role === 'CC')
            .map((p) => ({
              name_en: p.name,
              position: p.position,
              email: p.email,
              userID_Flow: p.userId || p.userID_Flow,
              shortName: p.shortName, // ✅ เพิ่ม shortName
            }));
        }
        // 2. ถ้าไม่มี ให้ใช้ Legacy JSON (ระบบเก่า)
        else {
          reviewListObj = parseJsonToArray(memo?.reviewText);
          ccListObj = parseJsonToArray(memo?.ccText);
        }

        // Attachments
        const attachmentsArr = Array.isArray(memo.attachments)
          ? memo.attachments
          : [];
        setAttachments(attachmentsArr);
        setRemoveAttachmentIds([]);

        const FILE_BASE_URL = `${import.meta.env.VITE_REACT_APP_API}/public`;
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
          extraData: { reason: extraObj.reason },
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

  // ================= SEARCH FUNCTIONS =================
  const onSearch = async (value) => {
    if (!value) {
      message.warning('กรุณากรอกชื่อก่อนค้นหา');
      return;
    }
    setSearchLoading(true);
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
            defaultPositions[item.UserID] = item.Position || '';
          }
        });
        setSelectedPositions(defaultPositions);

        setIsModalOpen(true);
      } else {
        message.warning('ไม่พบข้อมูลรายชื่อนี้');
        setSearchResult([]);
      }
    } catch (error) {
      console.error('Error:', error);
      message.error('ไม่สามารถเชื่อมต่อ API ได้');
    } finally {
      setSearchLoading(false);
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
    return item.Position || '';
  };

  const handleSelectName = (item) => {
    // ✅ ใช้ position ที่ user เลือกจาก dropdown (ถ้ามี)
    const selectedPos = getPositionValue(item);

    const newPerson = {
      name_en: item.EUserName || '',
      name_th: item.TUserName || '',
      position: selectedPos,
      email: item.EmailName || '',
      userID_Flow: item.UserID || '',
      shortName: item.ShortName || '',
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
    setSelectedPositions({}); // ✅ Reset selected positions
  };

  const triggerSearch = (term, mode) => {
    setCurrentMode(mode);
    onSearch(term);
  };

  // ================= SUBMIT DATA =================
  const onFinish = async (values) => {
    console.log('✅ onFinish values:', values);
    try {
      setSaving(true);
      const fd = new FormData();
      const currentTitle = values.title || memotype;

      // 1. toText -> String (Name,Pos,Email)
      const toTextStringArr = formatToString(values.toList);
      fd.append('toText', toTextStringArr.join(', '));

      // 2. ccText, reviewText -> JSON String (ส่งไป Backend, เดี๋ยว Backend แปลงลง table participants เอง)
      const ccJsonData = formatToJSON(values.ccList);
      const reviewJsonData = formatToJSON(values.reviewList);
      fd.append('ccText', JSON.stringify(ccJsonData));
      fd.append('reviewText', JSON.stringify(reviewJsonData));

      // 3. relation_userID
      const getAllIds = (list) =>
        A(list)
          .map((item) => item?.userID_Flow)
          .filter((id) => id && String(id).trim() !== '');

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

      let extra = { ...(values.extraData || {}) };

      if (currentTitle === 'Memo-Free-Form') {
        if (editorContent) {
          extra.detail = editorContent;
          extra.totalPages = totalPages;
        }
      } else if (currentTitle === 'Memo-ขอปรับปรุงรายการโอนเงินผิดบัญชี') {
        if (wrongSelected) {
          const acc = wrongSelected.AccountingData?.[0] || {};
          Object.assign(extra, {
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
          });
        }
        if (trueSelected) {
          Object.assign(extra, {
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
          });
        }
      }

      if (extra.amount != null) {
        const n = Number(String(extra.amount).replace(/,/g, ''));
        extra.amount = isNaN(n) ? null : n;
      }
      fd.append('extraData', JSON.stringify(extra));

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
              {/* History Section - แสดงเมื่อมี memoNo เท่านั้น */}
              {form.getFieldValue('memoNo') && (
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

                    {/* ✅ TO LIST SECTION (With Search) */}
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
                          {(fields, { remove }) => (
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
                              {/* Search Box To */}
                              {fields.length === 0 && !showApprove && (
                                <Form.Item>
                                  <AntButton
                                    type="dashed"
                                    onClick={() => setShowApprove(true)}
                                    block
                                    icon={<PlusOutlined />}
                                  >
                                    Add To
                                  </AntButton>
                                </Form.Item>
                              )}
                              {showApprove && fields.length === 0 && (
                                <Box mb={2} display="flex">
                                  <Input
                                    placeholder="ค้นหา To..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                      setSearchTerm(e.target.value)
                                    }
                                    onPressEnter={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      triggerSearch(searchTerm, 'approve');
                                    }}
                                  />
                                  <AntButton
                                    style={{
                                      backgroundColor: '#0E5559',
                                      color: 'white',
                                    }}
                                    loading={searchLoading}
                                    onClick={() =>
                                      triggerSearch(searchTerm, 'approve')
                                    }
                                  >
                                    <FaSearch />
                                  </AntButton>
                                  <AntButton
                                    type="text"
                                    danger
                                    onClick={() => setShowApprove(false)}
                                  >
                                    ยกเลิก
                                  </AntButton>
                                </Box>
                              )}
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
                          {(fields, { remove }) => (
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
                              {fields.length < 3 && !showCCSearch && (
                                <Form.Item>
                                  <AntButton
                                    type="dashed"
                                    onClick={() => {
                                      setShowCCSearch(true);
                                      setSearchTerm('');
                                    }}
                                    block
                                    icon={<PlusOutlined />}
                                  >
                                    Add CC
                                  </AntButton>
                                </Form.Item>
                              )}
                              {showCCSearch && (
                                <Box mb={2} display="flex">
                                  <Input
                                    placeholder="ค้นหา CC..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                      setSearchTerm(e.target.value)
                                    }
                                    onPressEnter={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      triggerSearch(searchTerm, 'cc');
                                    }}
                                  />
                                  <AntButton
                                    style={{
                                      backgroundColor: '#0E5559',
                                      color: 'white',
                                    }}
                                    loading={searchLoading}
                                    onClick={() =>
                                      triggerSearch(searchTerm, 'cc')
                                    }
                                  >
                                    <FaSearch />
                                  </AntButton>
                                  <AntButton
                                    type="text"
                                    danger
                                    onClick={() => setShowCCSearch(false)}
                                  >
                                    ยกเลิก
                                  </AntButton>
                                </Box>
                              )}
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
                      <Box>Subject</Box>
                      <Form.Item name="reText">
                        <Input maxLength={200} />
                      </Form.Item>
                    </Box>

                    {/* ---------- TO CC REVIEW ---------- */}
                    <Box
                      display={'flex'}
                      gap={4}
                      w={'100%'}
                      alignItems="flex-start"
                      mb={6}
                    >
                      {/* 1. TO LIST */}
                      <Box w={'33%'}>
                        <Box display={'flex'} mb={2}>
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
                                    style={{ width: '45%' }}
                                  >
                                    <Input placeholder="Name" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: '45%' }}
                                  >
                                    <Input placeholder="Position" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'userID_Flow']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  {fields.length > 0 && (
                                    <MinusCircleOutlined
                                      onClick={() => {
                                        remove(name);
                                        setShowApprove(false); // Reset เพื่อให้ปุ่ม Add กลับมา
                                      }}
                                      style={{
                                        color: 'red',
                                        fontSize: '18px',
                                        cursor: 'pointer',
                                      }}
                                    />
                                  )}
                                </Box>
                              ))}
                              {fields.length === 0 && !showApprove && (
                                <Form.Item>
                                  <AntButton
                                    type="dashed"
                                    block
                                    bg={'#0E5559'}
                                    color={'#FFF'}
                                    size={'sm'}
                                    onClick={() => setShowApprove(true)}
                                  >
                                    <IoMdAddCircle size={24} />
                                  </AntButton>
                                </Form.Item>
                              )}
                              {showApprove && fields.length === 0 && (
                                <Box mb={2} display="flex">
                                  <Input
                                    placeholder="ค้นหา To..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                      setSearchTerm(e.target.value)
                                    }
                                    onPressEnter={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      triggerSearch(searchTerm, 'approve');
                                    }}
                                  />
                                  <AntButton
                                    style={{
                                      backgroundColor: '#0E5559',
                                      color: 'white',
                                    }}
                                    loading={searchLoading}
                                    onClick={() =>
                                      triggerSearch(searchTerm, 'approve')
                                    }
                                  >
                                    <FaSearch />
                                  </AntButton>
                                  <AntButton
                                    type="text"
                                    danger
                                    onClick={() => setShowApprove(false)}
                                  >
                                    <IoMdCloseCircle size={26} />
                                  </AntButton>
                                </Box>
                              )}
                            </>
                          )}
                        </Form.List>
                      </Box>

                      {/* 2. REVIEW LIST */}
                      <Box w={'33%'}>
                        <Box display={'flex'} mb={2}>
                          <Box
                            bg="#0E5559"
                            color="white"
                            p={1}
                            rounded={'md'}
                            display={'flex'}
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
                                    marginBottom: 8,
                                  }}
                                >
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'name_en']}
                                    style={{ width: '45%' }}
                                  >
                                    <Input placeholder="Name" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: '45%' }}
                                  >
                                    <Input placeholder="Position" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'userID_Flow']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'shortName']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <MinusCircleOutlined
                                    onClick={() => {
                                      remove(name);
                                      setShowReviewSearch(false); // Reset เพื่อให้ปุ่ม Add กลับมา
                                    }}
                                    style={{
                                      color: 'red',
                                      fontSize: '18px',
                                      cursor: 'pointer',
                                    }}
                                  />
                                </Box>
                              ))}
                              {fields.length < 3 && !showReviewSearch && (
                                <Form.Item>
                                  <AntButton
                                    type="dashed"
                                    block
                                    bg={'#0E5559'}
                                    color={'#FFF'}
                                    size={'sm'}
                                    onClick={() => {
                                      setShowReviewSearch(true);
                                      setSearchTerm('');
                                    }}
                                  >
                                    <IoMdAddCircle size={24} />
                                  </AntButton>
                                </Form.Item>
                              )}
                              {showReviewSearch && (
                                <Box mb={2} display="flex">
                                  <Input
                                    placeholder="ค้นหา Reviewer..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                      setSearchTerm(e.target.value)
                                    }
                                    onPressEnter={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      triggerSearch(searchTerm, 'review');
                                    }}
                                  />
                                  <AntButton
                                    style={{
                                      backgroundColor: '#0E5559',
                                      color: 'white',
                                    }}
                                    loading={searchLoading}
                                    onClick={() =>
                                      triggerSearch(searchTerm, 'review')
                                    }
                                  >
                                    <FaSearch />
                                  </AntButton>
                                  <AntButton
                                    type="text"
                                    danger
                                    onClick={() => setShowReviewSearch(false)}
                                  >
                                    <IoMdCloseCircle size={26} />
                                  </AntButton>
                                </Box>
                              )}
                            </>
                          )}
                        </Form.List>
                      </Box>

                      {/* 3. CC LIST */}
                      <Box w={'33%'}>
                        <Box display={'flex'} mb={2}>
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
                                    style={{ width: '45%' }}
                                  >
                                    <Input placeholder="Name" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'position']}
                                    style={{ width: '45%' }}
                                  >
                                    <Input placeholder="Position" readOnly />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'userID_Flow']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <Form.Item
                                    {...restField}
                                    name={[name, 'shortName']}
                                    style={{ display: 'none' }}
                                  >
                                    <Input />
                                  </Form.Item>
                                  <MinusCircleOutlined
                                    onClick={() => {
                                      remove(name);
                                      setShowCCSearch(false); // Reset เพื่อให้ปุ่ม Add กลับมา
                                    }}
                                    style={{
                                      color: 'red',
                                      fontSize: '18px',
                                      cursor: 'pointer',
                                    }}
                                  />
                                </Box>
                              ))}
                              {fields.length < 3 && !showCCSearch && (
                                <Form.Item>
                                  <AntButton
                                    type="dashed"
                                    block
                                    bg={'#0E5559'}
                                    color={'#FFF'}
                                    size={'sm'}
                                    onClick={() => {
                                      setShowCCSearch(true);
                                      setSearchTerm('');
                                    }}
                                  >
                                    <IoMdAddCircle size={24} />
                                  </AntButton>
                                </Form.Item>
                              )}
                              {showCCSearch && (
                                <Box mb={2} display="flex">
                                  <Input
                                    placeholder="ค้นหา CC..."
                                    value={searchTerm}
                                    onChange={(e) =>
                                      setSearchTerm(e.target.value)
                                    }
                                    onPressEnter={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      triggerSearch(searchTerm, 'cc');
                                    }}
                                  />
                                  <AntButton
                                    style={{
                                      backgroundColor: '#0E5559',
                                      color: 'white',
                                    }}
                                    loading={searchLoading}
                                    onClick={() =>
                                      triggerSearch(searchTerm, 'cc')
                                    }
                                  >
                                    <FaSearch />
                                  </AntButton>
                                  <AntButton
                                    type="text"
                                    danger
                                    onClick={() => setShowCCSearch(false)}
                                  >
                                    <IoMdCloseCircle size={26} />
                                  </AntButton>
                                </Box>
                              )}
                            </>
                          )}
                        </Form.List>
                      </Box>
                    </Box>

                    {/* Modal แสดงผลการค้นหา */}
                    <Modal
                      title={
                        <Box display="flex" alignItems="center" gap={2}>
                          <UserOutlined
                            style={{ fontSize: '18px', color: '#0E5559' }}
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
                          maxHeight: '60vh',
                          overflowY: 'auto',
                          padding: '12px 16px',
                        },
                      }}
                    >
                      <List
                        itemLayout="horizontal"
                        dataSource={searchResult}
                        loading={searchLoading}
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
                              bg: '#f8fffe',
                              borderColor: '#0E5559',
                              boxShadow: '0 2px 8px rgba(14, 85, 89, 0.12)',
                            }}
                            transition="all 0.15s ease"
                          >
                            <Flex alignItems="center" gap={3}>
                              {/* Avatar */}
                              <Avatar
                                size={42}
                                style={{
                                  backgroundColor: '#0E5559',
                                  fontSize: '18px',
                                  fontWeight: 'bold',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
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
                                    fontSize: '15px',
                                    fontWeight: 600,
                                    color: '#1a1a1a',
                                    lineHeight: 1.4,
                                    display: 'block',
                                  }}
                                >
                                  {item.EUserName || '-'}
                                </Box>
                                {/* ชื่อไทย - แยกบรรทัด */}
                                <Box
                                  style={{
                                    fontSize: '13px',
                                    color: '#666',
                                    lineHeight: 1.4,
                                    marginTop: '4px',
                                    display: 'block',
                                  }}
                                >
                                  {item.TUserName || '-'}
                                </Box>
                                {/* ตำแหน่ง */}
                                <Box mt={1}>
                                  {Array.isArray(item.Position) &&
                                  item.Position.length > 1 ? (
                                    <Select
                                      size="small"
                                      style={{
                                        width: '100%',
                                        maxWidth: '360px',
                                      }}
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
                                        fontSize: '12px',
                                        color: '#0E5559',
                                        fontWeight: 500,
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                      }}
                                    >
                                      <FaUserFriends
                                        style={{ marginRight: '4px' }}
                                        size={18}
                                      />
                                      {Array.isArray(item.Position)
                                        ? item.Position[0] || '-'
                                        : item.Position || '-'}
                                    </Text>
                                  )}
                                </Box>
                                {/* Email */}
                                {item.EmailName && (
                                  <Text
                                    style={{
                                      fontSize: '11px',
                                      color: '#888',
                                      marginTop: '4px',
                                    }}
                                  >
                                    <MdEmail
                                      style={{
                                        marginRight: '8px',
                                        display: 'inline-block',
                                        verticalAlign: 'middle',
                                      }}
                                      size={18}
                                    />
                                    {item.EmailName}
                                  </Text>
                                )}
                              </Box>

                              {/* Select Button */}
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
                                _hover={{ bg: '#0a3d40' }}
                                onClick={() => handleSelectName(item)}
                              >
                                เลือก
                              </Button>
                            </Flex>
                          </Box>
                        )}
                      />
                    </Modal>

                    <Box mt={4}>
                      <Onlineword
                        key={id || 'editor'}
                        value={editorContent}
                        onChange={(newContent) => setEditorContent(newContent)}
                        onPageChange={(pages) => setTotalPages(pages)}
                      />
                    </Box>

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
