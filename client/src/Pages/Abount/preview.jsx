import { useEffect, useState, useMemo } from 'react';
import {
  Box,
  Button,
  Text,
  Divider,
  Spinner,
  VStack,
  HStack,
  Flex,
} from '@chakra-ui/react';
import { useLocation, useParams, useNavigate, NavLink } from 'react-router-dom';
import axiosConfig from '../../utils/axiosConfig';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import { FaFile } from 'react-icons/fa6';
import { IoIosApps } from 'react-icons/io';
import { MdModeEdit } from 'react-icons/md';
import Swal from 'sweetalert2';
import { useSelector } from 'react-redux';
import { IoDocumentAttach } from 'react-icons/io5';
import { Drawer, Form, Input, Checkbox } from 'antd';
import { IoArrowBackCircle } from 'react-icons/io5';
import { FaHistory } from 'react-icons/fa';
import Table_History from '../Table/table_history';
import { FaCheck } from 'react-icons/fa';
import { MdCancel } from 'react-icons/md';
import { RiEdit2Fill } from 'react-icons/ri';
import FileDocument from '../../Components/filedocument';
const { TextArea } = Input;
import { IoIosSend } from 'react-icons/io';
import { keyframes } from '@emotion/react';
import { FaCircleCheck } from 'react-icons/fa6';
import SendButton from '../../Components/SendButton';
import { RiHome5Fill } from 'react-icons/ri';
import { MdEditSquare } from 'react-icons/md';

export default function Preview() {
  const { id } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();
  const [memo, setMemo] = useState(state?.memo || null);
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(false);
  const account = useSelector((state) => state.account);
  let role = account?.profile?.Role || '';

  const [form] = Form.useForm();
  const [openhistoryDocument, setOpenhistoryDocument] = useState(false);
  const [openfrom, setOpenfrom] = useState(false);
  const [openfile, setOpenfile] = useState(false);
  const [ccactionbtn, setccactionbtn] = useState('');
  const [approveactionbtn, setapproveactionbtn] = useState('');
  const [userbtn, setuserbtn] = useState('');

  const showDrawerHistory = () => {
    setOpenhistoryDocument(true);
  };
  const openFromDrawer = () => {
    setOpenfrom(true);
  };

  const openFileDrawer = () => {
    setOpenfile(true);
  };
  const onClose = () => {
    setOpenhistoryDocument(false);
    setOpenfrom(false);
    setOpenfile(false);
  };

  // โหลดข้อมูลใหม่ถ้าไม่มี state
  useEffect(() => {
    if (!id) return; // ไม่มี id ไม่ต้องทำอะไร
    (async () => {
      setLoading(true);
      try {
        console.log('fetching with id:', id);
        const { data } = await axiosConfig.get(`/getmemo_id/${id}`);
        console.log('data', data);
        if (data?.status) {
          setMemo(data.data);
          // setAttachments(data.data.attachments || []);
        }
      } catch (err) {
        console.error('fetch error', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);
  const fromText = memo?.fromText || '';
  const [enName = '', thName = ''] = fromText.split(',');

  function toExtraObject(extraData) {
    if (!extraData) return {};
    let v = extraData;

    try {
      if (typeof v === 'string') v = JSON.parse(v);
      // ถ้ายังเป็น string อยู่ (กรณีมี \" แบบในรูป) ให้ parse อีกรอบ
      if (typeof v === 'string') v = JSON.parse(v);
    } catch (e) {
      console.warn('extraData parse error:', e, extraData);
      return {};
    }

    return v && typeof v === 'object' ? v : {};
  }
  const extra = useMemo(
    () => toExtraObject(memo?.extraData),
    [memo?.extraData]
  );

  if (loading || !memo) {
    return (
      <Box textAlign="center" py={20}>
        <Spinner size="xl" />
        <Text mt={3}>กำลังโหลดข้อมูล...</Text>
      </Box>
    );
  }

  // ฟังชั่นแปลงเงินบาท
  function thaiBahtText(amount) {
    if (amount == null || amount === '') return '-';

    // 1. แยกจำนวนเต็ม และ ทศนิยม ออกจากกัน
    const number = parseFloat(amount).toFixed(2);
    const [integerPart, decimalPart] = number.split('.');

    const digits = [
      '',
      'หนึ่ง',
      'สอง',
      'สาม',
      'สี่',
      'ห้า',
      'หก',
      'เจ็ด',
      'แปด',
      'เก้า',
    ];
    const units = ['', 'สิบ', 'ร้อย', 'พัน', 'หมื่น', 'แสน', 'ล้าน'];

    function readNumber(num) {
      let text = '';
      const len = num.length;
      for (let i = 0; i < len; i++) {
        const digit = parseInt(num.charAt(i));
        if (digit === 0) continue;

        if (i === len - 1 && digit === 1 && len > 1) {
          text += 'เอ็ด';
        } else if (i === len - 2 && digit === 2) {
          text += 'ยี่';
        } else if (i === len - 2 && digit === 1) {
          text += '';
        } else {
          text += digits[digit];
        }
        text += units[len - i - 1];
      }
      return text;
    }

    // 2. แปลงส่วนจำนวนเต็ม (บาท)
    let bahtText = '';
    const parts = [];
    let num = integerPart;
    while (num.length > 0) {
      const section = num.slice(-6);
      num = num.slice(0, -6);
      parts.unshift(section);
    }

    for (let i = 0; i < parts.length; i++) {
      const sectionText = readNumber(parts[i]);
      if (sectionText !== '') {
        bahtText += sectionText + (i < parts.length - 1 ? 'ล้าน' : '');
      }
    }

    if (bahtText === '') bahtText = 'ศูนย์'; // กรณี 0.xx บาท
    bahtText += 'บาท';

    // 3. จัดการส่วนสตางค์ (Satang Logic)
    const satangVal = parseInt(decimalPart); // แปลง "00" -> 0, "20" -> 20, "01" -> 1

    if (satangVal === 0) {
      // กรณีไม่มีเศษสตางค์
      bahtText += 'ถ้วน';
    } else {
      // กรณีมีเศษสตางค์ ให้เรียก readNumber ซ้ำอีกรอบโดยใช้ค่าสตางค์
      // แปลงเป็น String อีกครั้งเพื่อตัดเลข 0 นำหน้า (เช่น "01" -> 1 -> "1") เพื่อให้อ่าน "หนึ่ง" ไม่ใช่ "เอ็ด"
      bahtText += readNumber(satangVal.toString()) + 'สตางค์';
    }

    return bahtText;
  }

  //ฟังชั่นวันที่ภาษาไทย
  function formatThaiDate(dateString) {
    if (!dateString) return '-';

    const date = new Date(dateString);
    if (isNaN(date)) return '-';

    const months = [
      'มกราคม',
      'กุมภาพันธ์',
      'มีนาคม',
      'เมษายน',
      'พฤษภาคม',
      'มิถุนายน',
      'กรกฎาคม',
      'สิงหาคม',
      'กันยายน',
      'ตุลาคม',
      'พฤศจิกายน',
      'ธันวาคม',
    ];

    const day = date.getDate();
    const month = months[date.getMonth()];
    const year = date.getFullYear() + 543; // แปลงเป็น พ.ศ.

    return `วันที่ ${day} ${month} ${year}`;
  }

  //ถ้าคลิกปุ่ม Draft จะอัพเดท statusเป็น draft ไม่ได้เลข
  const handleDraft = async () => {
    try {
      setSubmitting(true); // 🟡 ปิดปุ่มระหว่างทำงาน

      const result = await Swal.fire({
        title: 'ยืนยันการบันทึกเป็น Draft?',
        text: 'คุณต้องการบันทึกเมโมฉบับนี้เป็นฉบับร่างหรือไม่',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#103533',
        cancelButtonColor: '#dc2626',
        allowOutsideClick: false, // ❌ ห้ามคลิกข้างนอก
        allowEscapeKey: false, // ❌ ห้าม ESC
        allowEnterKey: false, // ❌ ห้าม Enter กดยืนยัน
      });

      // ❌ ถ้าไม่กดยืนยัน ให้เปิดปุ่มกลับ แล้ว return ออก
      if (!result.isConfirmed) {
        setSubmitting(false);
        return;
      }

      const res = await axiosConfig.put(`/update_typeMemo/${id}`, {
        typesent: 'draft',
      });

      if (res.data?.status) {
        await Swal.fire({
          icon: 'success',
          text: 'บันทึกเมโมเป็น Draft เรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false,
        });
        navigate('/homepage');
      } else {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: res.data?.msg || 'ไม่สามารถบันทึก Draft ได้',
        });
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: err.response?.data?.msg || err.message,
      });
    } finally {
      // ✅ เปิดปุ่มกลับไม่ว่าจะสำเร็จหรือ error
      setSubmitting(false);
    }
  };

  //ถ้าคลิกปุ่ม Sent จะอัพเดท statusเป็น Pending_review และได้เลข Run
  const handleSentFlow = async () => {
    if (submitting) return;

    // ✅ 1. เปลี่ยนจาก const เป็น let เพื่อให้เปลี่ยนค่าได้
    let companyCodeToSend = memo?.companyName;

    // ✅ 2. แก้ Logic การแปลงค่า
    // ถ้าเป็น CFAA ให้ "กำหนดค่าใหม่" (=) เป็น CFAM
    if (companyCodeToSend === 'CFAA') {
      companyCodeToSend = 'CFAM';
    }

    // เช็กว่ามีค่าไหม
    if (!companyCodeToSend) {
      Swal.fire({
        icon: 'warning',
        title: 'กรุณาเลือกบริษัท',
        text: 'ไม่พบข้อมูลบริษัท (Company Code)',
      });
      return;
    }

    Swal.fire({
      title: 'ยืนยันการส่งเพื่อขออนุมัติ?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'ยืนยันส่ง',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#0E4A4F',
      cancelButtonColor: '#dc2626',
    }).then(async (result) => {
      if (!result.isConfirmed) return;

      try {
        const res = await axiosConfig.put(`/update_typeMemo/${id}`, {
          typesent: 'sent',
          companyCode: companyCodeToSend, // ส่งค่าที่แปลงแล้ว (CFAM) ไป
        });

        if (res.data?.status) {
          Swal.fire({
            icon: 'success',
            text: 'ส่งเพื่ออนุมัติเรียบร้อย',
            timer: 1500,
            showConfirmButton: false,
            willClose: () => navigate('/homepage'),
          });
        } else {
          Swal.fire({
            icon: 'error',
            title: 'เกิดข้อผิดพลาด',
            text: res.data?.msg || 'Backend ตีกลับ',
          });
        }
      } catch (err) {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: err.response?.data?.msg || err.message,
        });
      } finally {
        setSubmitting(false);
      }
    });
  };

  const handleAction = async (actionType, formValues, actionValue) => {
    try {
      setSubmitting(true);

      const result = await Swal.fire({
        title: 'ยืนยันข้อมูลถูกต้อง',
        text: 'ต้องการดำเนินการต่อหรือไม่?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'ยืนยัน',
        cancelButtonText: 'ยกเลิก',
        confirmButtonColor: '#103533',
        cancelButtonColor: '#dc2626',
      });

      if (!result.isConfirmed) {
        setSubmitting(false);
        return;
      }

      const name = account?.profile?.EUserName || '';
      const payload = {};
      let redirectPath = '';

      // -----------------------------
      // CC ACTION
      // -----------------------------
      if (actionType === 'cc') {
        const status_FromCC = actionValue || formValues?.status_cc;

        payload.status_cc = status_FromCC;
        payload.name_cc = name;

        if (formValues?.remark_cc) {
          payload.remark_cc = formValues.remark_cc;
        }

        if (status_FromCC === 'Accept')
          payload.status_Ememo = 'Pending_approve';
        if (status_FromCC === 'Revert') payload.status_Ememo = 'Return';
        if (status_FromCC === 'Reject') payload.status_Ememo = 'Rejected';

        redirectPath = '/cc';
      }

      // -----------------------------
      // APPROVE ACTION
      // -----------------------------
      if (actionType === 'approve') {
        // ดึงค่าปุ่มที่กด (Approve / Revert / Reject)
        const status_fromApprove = actionValue || formValues?.status_approve;

        payload.status_approve = status_fromApprove;
        payload.name_approve = name;

        if (formValues?.remark_approve) {
          payload.remark_approve = formValues.remark_approve;
        }

        if (status_fromApprove === 'Approve') {
          payload.status_Ememo = 'Completed';
        } else if (status_fromApprove === 'Revert') {
          payload.status_Ememo = 'Return';
        } else if (status_fromApprove === 'Reject') {
          payload.status_Ememo = 'Rejected';
        }

        redirectPath = '/approve';
      }

      // -----------------------------
      // User ACTION
      // -----------------------------
      if (actionType === 'user') {
        const status_FromUser = actionValue; // เช่น Editfrom
        payload.status_Ememo = status_FromUser; // ← ตรงนี้สำคัญ
        if (formValues?.remark_user) {
          payload.remark_user = formValues.remark_user;
        }
        if (status_FromUser === 'Editfrom') payload.status_Ememo = 'Pending_cc';
        redirectPath = '/homepage';
      }

      // -----------------------------
      // SEND TO API
      // -----------------------------
      const res = await axiosConfig.put(`/updatememo/${id}`, payload);

      if (res.data?.status) {
        await Swal.fire({
          icon: 'success',
          text: 'บันทึกข้อมูลเรียบร้อยแล้ว',
          timer: 1500,
          showConfirmButton: false,
        });
        navigate(redirectPath);
      } else {
        Swal.fire({
          icon: 'error',
          title: 'เกิดข้อผิดพลาด',
          text: res.data?.msg || 'ไม่สามารถบันทึกได้',
        });
      }
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'เกิดข้อผิดพลาด',
        text: err.response?.data?.msg || err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const onFinish = (values) => {
    // cc flow
    if (role === 'cc') {
      handleAction('cc', values, ccactionbtn); // ส่งค่า action จริงๆ
      return;
    }

    // approve flow
    if (role === 'approver') {
      handleAction('approve', values, approveactionbtn);
    }

    // user remark
    if (role === 'user') {
      handleAction('user', values, userbtn);
    }
  };

  // Animation เดิม
  const fly1 = keyframes`
  from { transform: translateY(0.1em); }
  to { transform: translateY(-0.1em); }
`;

  return (
    <Box
      className="print-wrap" // หุ้มรอบนอก
      bg="gray.50"
      minH="100vh"
      p={5}
      display="flex"
      justifyContent="center"
      alignItems="start"
    >
      {/* ===== ปุ่มหัวกระดาษ ===== */}
      <Box
        className="no-print" // ซ่อนเวลา print
        position="fixed" // ล็อคตำแหน่งให้อยู่กับที่ของหน้าจอ
        top="100px" // ระยะห่างจากขอบบนหน้าจอ (ปรับตัวเลขนี้ให้พอดีกับ Navbar ของคุณ)
        left="20px" // ระยะห่างจากขอบซ้าย
        zIndex={999} // ให้ลอยอยู่เหนือเนื้อหาเอกสาร
      >
        {/* //ปุ่ม หน้าหลัก และ ประวัติเอกสาร*/}
        {role === 'user' ? (
          <>
            <Box
              p={2}
              border="1px"
              borderColor="gray.300"
              borderRadius="md"
              bg="#FFF"
              mr={4}
              w={'190px'}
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
              <Box display={'flex'} justifyContent={'start'}>
                <NavLink to="/homepage">
                  {/* <Button
                    bg="#103533"
                    color="white"
                    _hover={{ bg: '#0E4A4F' }}
                    size="sm"
                    display="flex"
                  >
                    <Box color="gray.300">
                      <RiHome5Fill size={20} />
                    </Box>
                    <Box ml={2}>หน้าหลัก</Box>
                  </Button> */}
                  <SendButton
                    bg="#0E5559"
                    color="white"
                    icon={<RiHome5Fill size={20} />}
                    w={'100px'}
                  >
                    <Box as="span">Home</Box>
                  </SendButton>
                </NavLink>
              </Box>
            </Box>
          </>
        ) : role === 'cc' ? (
          <>
            <Box
              p={2}
              border="1px"
              borderColor="gray.300"
              borderRadius="md"
              bg="#FFF"
              mr={4}
              w={'190px'}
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
                    bg="#0E5559"
                    color="white"
                    icon={<RiHome5Fill size={20} />}
                    w={'100px'}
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
                      w={'100px'}
                    >
                      <Box as="span">History</Box>
                    </SendButton>
                  </Box>
                )}
              </Box>
            </Box>
          </>
        ) : role === 'approver' ? (
          <>
            <Box
              p={2}
              border="1px"
              borderColor="gray.300"
              borderRadius="md"
              bg="#FFF"
              mr={4}
              w={'190px'}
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
                  {/* <Button
                    bg="#103533"
                    color="white"
                    _hover={{ bg: '#0E4A4F' }}
                    size="sm"
                    display="flex"
                  >
                    <Box color="gray.300">
                      <IoArrowBackCircle size={24} />
                    </Box>
                  </Button> */}
                  <SendButton
                    bg="#0E5559"
                    color="white"
                    icon={<RiHome5Fill size={20} />}
                    w={'100px'}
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
                      w={'100px'}
                    >
                      <Box as="span">History</Box>
                    </SendButton>
                  </Box>
                )}
              </Box>
            </Box>
          </>
        ) : (
          <></>
        )}

        {/* ในส่วนของ user ปุ่มแก้ไขเอกสาร draft send*/}
        {role === 'user' ? (
          <>
            <Box
              p={2}
              border="1px"
              borderColor="gray.300"
              borderRadius="md"
              bg="#FFF"
              mr={4}
              w={'190px'}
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
                {memo?.status_Ememo === 'Completed' ? (
                  <>
                    <Box mt={2} mr={3}>
                      {memo?.status_Ememo && (
                        <Button
                          bg="#103533"
                          color="white"
                          _hover={{ bg: '#0E4A4F' }}
                          size={'sm'}
                          display={'flex'}
                          w={'130px'}
                          disabled
                        >
                          <Box color={'gray.300'}>
                            <FaCheck size={18} />
                          </Box>
                          <Box ml={2} fontSize={'small'}>
                            Completed
                          </Box>
                        </Button>
                      )}
                    </Box>
                  </>
                ) : (
                  <>
                    {/* //ปุ่ม แก้ไขเอกสาร*/}
                    <Box mt={3}>
                      <NavLink to={`/update_form/${id}`}>
                        <SendButton
                          bg="#0E5559"
                          color="white"
                          icon={<MdModeEdit size={20} />}
                          w={'100px'}
                        >
                          <Box as="span">Edit</Box>
                        </SendButton>
                      </NavLink>
                    </Box>
                  </>
                )}

                {/* //ปุ่ม Draft */}
                <Box mt={3}>
                  {!memo?.status_Ememo && (
                    // <Button
                    //   bg="#103533"
                    //   color="white"
                    //   onClick={handleDraft}
                    //   isDisabled={submitting}
                    //   _hover={{ bg: '#0E4A4F' }}
                    //   size={'sm'}
                    //   display={'flex'}
                    //   w={'130px'}
                    // >
                    //   <Box color={'gray.300'}>
                    //     <IoDocument size={18} />
                    //   </Box>
                    //   <Box fontSize={'small'} ml={2}>
                    //     Draft
                    //   </Box>
                    // </Button>
                    <SendButton
                      onClick={handleDraft}
                      isDisabled={submitting}
                      bg="#0E5559"
                      color="white"
                      icon={<FaFile size={20} />}
                      w={'100px'}
                    >
                      <Box as="span">Draft</Box>
                    </SendButton>
                  )}
                </Box>

                {/* //ปุ่ม ส่งเอกสารตาม flow ไม่มีเลข*/}
                {/* ก้อนที่ 1: ไม่มีเลข Memo */}
                {!memo?.memoNo && (
                  // <Button
                  //   onClick={handleSentFlow}
                  //   isDisabled={submitting}
                  //   bg="#0E5559"
                  //   color="white"
                  //   size={'sm'}
                  //   borderRadius="10px"
                  //   overflow="hidden"
                  //   transition="all 0.2s"
                  //   sx={{
                  //     '& span': {
                  //       display: 'block',
                  //       marginLeft: '0.3em',
                  //       transition: 'all 0.3s ease-in-out',
                  //     },
                  //     '& svg': {
                  //       display: 'block',
                  //       transformOrigin: 'center center',
                  //       transition: 'transform 0.3s ease-in-out',
                  //     },
                  //     '&:hover:not(:disabled)': {
                  //       bg: '#0E5559',
                  //       '& .svg-wrapper': {
                  //         animation: `${fly1} 0.6s ease-in-out infinite alternate`,
                  //       },
                  //       '& svg': {
                  //         // ✅ Animation หมุนและขยายไอคอน React Icon
                  //         transform:
                  //           'translateX(1.2em) rotate(45deg) scale(1.1)',
                  //       },
                  //       '& span': {
                  //         transform: 'translateX(5em)',
                  //       },
                  //     },
                  //     '&:active': {
                  //       transform: 'scale(0.95)',
                  //     },
                  //   }}
                  //   _disabled={{
                  //     bg: 'gray.300',
                  //     cursor: 'not-allowed',
                  //     opacity: 0.7,
                  //     _hover: { bg: 'gray.300' },
                  //   }}
                  // >
                  //   <Box className="svg-wrapper-1">
                  //     <Box className="svg-wrapper">
                  //       {/* ✅ 2. ใส่ React Icon แทน SVG เดิม */}
                  //       <IoIosSend size={24} />
                  //     </Box>
                  //   </Box>

                  //   <Box as="span">Send</Box>
                  // </Button>
                  <Box mt={3}>
                    <SendButton
                      onClick={handleSentFlow}
                      isDisabled={submitting}
                      bg="#0E5559"
                      color="white"
                      icon={<IoIosSend size={24} />}
                      w={'100px'}
                    >
                      <Box as="span">Send</Box>
                    </SendButton>
                  </Box>
                )}
                {/* //ปุ่ม ส่งเอกสารอีกรอบเวลาถูก return */}
                {/* ก้อนที่ 2: มีเลข Memo แล้ว และ สถานะถูกต้อง */}
                {memo?.memoNo &&
                  (memo?.status_Ememo === 'Return' ||
                    memo?.status_Ememo === 'Editfrom') && (
                    <Button
                      isDisabled={submitting}
                      bg="#0E5559"
                      color="white"
                      size={'sm'}
                      borderRadius="10px"
                      overflow="hidden"
                      transition="all 0.2s"
                      sx={{
                        '& span': {
                          display: 'block',
                          marginLeft: '0.3em',
                          transition: 'all 0.3s ease-in-out',
                        },
                        '& svg': {
                          display: 'block',
                          transformOrigin: 'center center',
                          transition: 'transform 0.3s ease-in-out',
                        },
                        '&:hover:not(:disabled)': {
                          bg: '#0E5559',
                          '& .svg-wrapper': {
                            animation: `${fly1} 0.6s ease-in-out infinite alternate`,
                          },
                          '& svg': {
                            // ✅ Animation หมุนและขยายไอคอน React Icon
                            transform:
                              'translateX(1.2em) rotate(45deg) scale(1.1)',
                          },
                          '& span': {
                            transform: 'translateX(5em)',
                          },
                        },
                        '&:active': {
                          transform: 'scale(0.95)',
                        },
                      }}
                      _disabled={{
                        bg: 'gray.300',
                        cursor: 'not-allowed',
                        opacity: 0.7,
                        _hover: { bg: 'gray.300' },
                      }}
                      onClick={() => {
                        setuserbtn('Editfrom');
                        openFromDrawer();
                      }}
                    >
                      <Box className="svg-wrapper-1">
                        <Box className="svg-wrapper">
                          {/* ✅ 2. ใส่ React Icon แทน SVG เดิม */}
                          <IoIosSend size={24} />
                        </Box>
                      </Box>

                      <Box as="span">Send</Box>
                    </Button>
                  )}

                {/* //ปุ่ม print */}
                {/* <Box mt={2}>
                  <Button
                    bg="#103533"
                    color="white"
                    onClick={handlePrint}
                    _hover={{ bg: '#0E4A4F' }}
                    size="sm"
                    w={'130px'}
                  >
                    🖨️ พิมพ์
                  </Button>
                </Box> */}
              </Box>
            </Box>
          </>
        ) : (
          <></>
        )}

        {/* //ปุ่ม action cc*/}
        {role === 'cc' && (
          <>
            {/* ถ้าสำเร็จแล้วโชแค่นี้ */}
            {memo?.status_Ememo === 'Completed' ? (
              <>
                <Box mt={2} mr={3}>
                  {memo?.status_Ememo && (
                    <Button
                      bg="#103533"
                      color="white"
                      _hover={{ bg: '#0E4A4F' }}
                      size={'sm'}
                      display={'flex'}
                      w={'130px'}
                      disabled
                    >
                      <Box color={'gray.300'}>
                        <FaCheck size={18} />
                      </Box>
                      <Box ml={2} fontSize={'small'}>
                        Completed
                      </Box>
                    </Button>
                  )}
                </Box>
              </>
            ) : (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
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
                  {/* Accept (no remark) */}
                  <Box mt={4}>
                    {memo?.status_Ememo && (
                      // <Button
                      //   bg="#103533"
                      //   color="white"
                      //   _hover={{ bg: '#0E4A4F' }}
                      //   size={'sm'}
                      //   display={'flex'}
                      //   w={'130px'}
                      //   onClick={() => {
                      //     handleAction('cc', null, 'Accept');
                      //   }}
                      // >
                      //   <Box color={'gray.300'}>
                      //     <FaCircleCheck size={18} />
                      //   </Box>
                      //   <Box ml={2} fontSize={'small'}>
                      //     Accept
                      //   </Box>
                      // </Button>
                      <SendButton
                        onClick={() => {
                          handleAction('cc', null, 'Accept');
                        }}
                        isDisabled={submitting}
                        bg="#0E4A4F"
                        color="white"
                        icon={<FaCircleCheck size={20} />}
                        w={'100px'}
                      >
                        <Box as="span">Accept</Box>
                      </SendButton>
                    )}
                  </Box>
                  {/* Revert (need remark) */}
                  <Box mt={4}>
                    {memo?.status_Ememo && (
                      <Box>
                        {/* <Button
                          bg="#103533"
                          color="white"
                          _hover={{ bg: '#0E4A4F' }}
                          size={'sm'}
                          display={'flex'}
                          w={'130px'}
                          onClick={() => {
                            setccactionbtn('Revert');
                            openFromDrawer();
                          }}
                        >
                          <Box color={'gray.300'}>
                            <RiEdit2Fill size={18} />
                          </Box>
                          <Box ml={2} fontSize={'small'}>
                            Revert
                          </Box>
                        </Button> */}
                        <SendButton
                          onClick={() => {
                            setccactionbtn('Revert');
                            openFromDrawer();
                          }}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<MdEditSquare size={18} />}
                          w={'100px'}
                        >
                          <Box as="span">Revert</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                  {/* Reject (need remark) */}
                  <Box mt={4}>
                    {memo?.status_Ememo && (
                      <Box>
                        {/* <Button
                          bg="#103533"
                          color="white"
                          _hover={{ bg: '#0E4A4F' }}
                          size={'sm'}
                          display={'flex'}
                          w={'130px'}
                          onClick={() => {
                            setccactionbtn('Reject');
                            openFromDrawer();
                          }}
                        >
                          <Box color={'gray.300'}>
                            <MdCancel size={18} />
                          </Box>
                          <Box ml={2} fontSize={'small'}>
                            Reject
                          </Box>
                        </Button> */}
                        <SendButton
                          onClick={() => {
                            setccactionbtn('Reject');
                            openFromDrawer();
                          }}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<MdCancel size={20} />}
                          w={'100px'}
                        >
                          <Box as="span">Reject</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
              </>
            )}
          </>
        )}

        {/* //ปุ่ม action approver*/}
        {role === 'approver' && (
          <>
            {memo?.status_Ememo === 'Completed' ? (
              <>
                <Box mt={2} mr={3}>
                  {memo?.status_Ememo && (
                    <Button
                      bg="#103533"
                      color="white"
                      _hover={{ bg: '#0E4A4F' }}
                      size={'sm'}
                      display={'flex'}
                      w={'130px'}
                      disabled
                    >
                      <Box color={'gray.300'}>
                        <FaCheck size={18} />
                      </Box>
                      <Box ml={2} fontSize={'small'}>
                        Completed
                      </Box>
                    </Button>
                  )}
                </Box>
              </>
            ) : (
              <>
                <Box
                  p={2}
                  border="1px"
                  borderColor="gray.300"
                  borderRadius="md"
                  bg="#FFF"
                  mr={4}
                  w={'190px'}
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
                  {/* Approve (no remark) */}
                  <Box mt={2}>
                    {memo?.status_Ememo && (
                      <Box>
                        {/* <Button
                          bg="#103533"
                          color="white"
                          _hover={{ bg: '#0E4A4F' }}
                          size={'sm'}
                          display={'flex'}
                          w={'130px'}
                          onClick={() => {
                            handleAction('approve', null, 'Approve');
                          }}
                        >
                          <Box color={'gray.300'}>
                            <FaCheck size={18} />
                          </Box>
                          <Box ml={2} fontSize={'small'}>
                            Approve
                          </Box>
                        </Button> */}
                        <SendButton
                          onClick={() => {
                            handleAction('approve', null, 'Approve');
                          }}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<FaCircleCheck size={18} />}
                          w={'100px'}
                        >
                          <Box as="span">Approve</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                  {/* Revert (need remark) */}
                  <Box mt={2}>
                    {memo?.status_Ememo && (
                      <Box>
                        {/* <Button
                          bg="#103533"
                          color="white"
                          _hover={{ bg: '#0E4A4F' }}
                          size={'sm'}
                          display={'flex'}
                          w={'130px'}
                          onClick={() => {
                            setapproveactionbtn('Revert');
                            openFromDrawer();
                          }}
                        >
                          <Box color={'gray.300'}>
                            <RiEdit2Fill size={18} />
                          </Box>
                          <Box ml={2} fontSize={'small'}>
                            Revert
                          </Box>
                        </Button> */}
                        <SendButton
                          onClick={() => {
                            setapproveactionbtn('Revert');
                            openFromDrawer();
                          }}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<MdEditSquare size={18} />}
                          w={'100px'}
                        >
                          <Box as="span">Revert</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                  {/* Reject (need remark) */}
                  <Box mt={2} mr={3}>
                    {memo?.status_Ememo && (
                      <Box>
                        {/* <Button
                          bg="#103533"
                          color="white"
                          _hover={{ bg: '#0E4A4F' }}
                          size={'sm'}
                          display={'flex'}
                          w={'130px'}
                          onClick={() => {
                            setapproveactionbtn('Reject');
                            openFromDrawer();
                          }}
                        >
                          <Box color={'gray.300'}>
                            <MdCancel size={18} />
                          </Box>
                          <Box ml={2} fontSize={'small'}>
                            Reject
                          </Box>
                        </Button> */}
                        <SendButton
                          onClick={() => {
                            setapproveactionbtn('Reject');
                            openFromDrawer();
                          }}
                          isDisabled={submitting}
                          bg="#0E4A4F"
                          color="white"
                          icon={<MdCancel size={20} />}
                          w={'100px'}
                        >
                          <Box as="span">Reject</Box>
                        </SendButton>
                      </Box>
                    )}
                  </Box>
                </Box>
              </>
            )}
          </>
        )}

        {/* //ปุ่มเอกสารแนบ */}
        {memo.memoNo && (
          <Box
            p={2}
            border="1px"
            borderColor="gray.300"
            borderRadius="md"
            bg="#FFF"
            mr={4}
            w={'190px'}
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
                _hover={{ bg: '#d0a766' }}
                size={'sm'}
                display={'flex'}
                onClick={openFileDrawer}
              >
                <Box>
                  <IoDocumentAttach size={18} />
                </Box>
                <Box ml={2} fontSize={'small'}>
                  Ref/File
                </Box>
              </Button>
            </Box>
          </Box>
        )}
      </Box>
      {/* ===== ปุ่มหัวกระดาษ ===== */}
      <Box
        className="print-sheet" // แผ่นกระดาษ
        bg="white"
        w="210mm"
        h="297mm" // ใช้ h คงที่แทน minH
        p="15mm" // ใช้ mm ให้ตรงกับ @page
        boxShadow="lg"
        borderRadius="md"
        fontFamily="THSarabunNew, sans-serif"
        overflow="hidden"
      >
        {/* ===== Header ===== */}
        <HStack justify="space-between" mb={3}>
          <Text fontWeight="bold">INTERNAL MEMORANDUM</Text>
          {extra.wrongCompanyID === 'CFAA' ||
          extra.wrongCompanyID === 'CFAM' ? (
            <img src="/cfam.png" alt="CFAM Logo" width="100px" />
          ) : extra.wrongCompanyID === 'RWAY' ? (
            <>
              <img src="/rway.png" alt="" width={'120px'} />
            </>
          ) : (
            <img src="/chase.png" alt="" width={'120px'} />
          )}
        </HStack>

        {/* <Divider mb={4} /> */}

        {/* ===== TO FROM CC ===== */}
        <VStack
          align="start"
          spacing={1}
          fontSize={'13px'}
          fontFamily="THSarabunNew, sans-serif"
        >
          <Box display={'flex'} w={'100%'}>
            <Box w={'7%'}>Date</Box>
            <Box w={'93%'}>
              : {dayjs(memo.memoDate).locale('th').format('DD MMMM YYYY')}
            </Box>
          </Box>
          <Box display={'flex'} w={'100%'}>
            <Box w={'7%'}>Ref</Box>
            {memo?.status_Ememo == null && memo?.memoNo == null ? (
              <Box w={'93%'}>: </Box>
            ) : memo?.status_Ememo === 'draft' && memo?.memoNo == null ? (
              <Box w={'93%'}>: Draft</Box>
            ) : memo?.memoNo ? (
              <Box w={'93%'}>: {memo.memoNo}</Box>
            ) : (
              <></>
            )}
          </Box>
          <Box display={'flex'} w={'100%'}>
            <Box w={'7%'}>To</Box>
            {/* <Box w={'93%'}>: {memo.toText?.replace(/[;,]/g, ' ')}</Box> */}
            <Box w={'93%'}>
              : {memo.toText?.replace(/[;,]\s*(.+)/, ' ($1)')}
            </Box>
          </Box>
          <Box display={'flex'} w={'100%'}>
            <Box w={'7%'}>From</Box>
            <Box w={'93%'}>: {enName}</Box>
          </Box>
          <Box display={'flex'} w={'100%'}>
            <Box w={'7%'}>CC</Box>
            {/* <Box w={'93%'}>: {memo.ccText?.replace(/[;,]/g, ' ')}</Box> */}
            <Box w={'93%'}>
              : {memo.ccText?.replace(/[;,]\s*(.+)/, ' ($1)')}
            </Box>
          </Box>
          <Box display={'flex'} mb={2} w={'100%'}>
            <Box w={'7%'}>RE</Box>
            <Box w={'93%'}>
              : ขอปรับปรุงรายการชำระเงินของลูกค้าตามสัญญาสินเชื่อเลขที่&nbsp;
              {extra.correctAccNo ?? '-'}
            </Box>
          </Box>

          {/* <Text>
            <b>SLA</b> {memo.sla}
          </Text> */}
        </VStack>
        {/* ===== TO FROM CC ===== */}
        <Divider mb={5} />
        {/* =====  เนื่องจากลูกค้าสัญญาสินเชื่อเช่าซื้อเลขที่ ===== */}
        <Box
          align="start"
          spacing={1}
          fontSize={'13px'}
          fontFamily="THSarabunNew, sans-serif"
        >
          &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
          เนื่องจาก&nbsp;<b>คุณ{extra?.correctAccName ?? '-'}</b>&nbsp;
          หมายเลขบัตรประจำตัวประชาชน &nbsp;
          <b>{extra.collec_idCard ?? '-'}</b>&nbsp;
          ซึ่งเป็นลูกค้าตามสัญญาสินเชื่อเลขที่&nbsp;
          <b>{extra?.correctAccNo ?? '-'}</b>&nbsp; ได้ชำระเงินผิดบัญชี
          โดยมีรายละเอียดดังต่อไปนี้
          {/* ลูกค้าสัญญาสินเชื่อเช่าซื้อเลขที่  ชื่อบัญชี &nbsp;
           หมายเลขบัตรประจำตัวประชาชน
          &nbsp;
          <b>{extra.collec_idCard ?? '-'}</b>&nbsp;ได้ชำระเงินผิดบัญชี
          โดยมีรายละเอียดดังต่อไปนี้ */}
        </Box>
        {/* =====  เนื่องจากลูกค้าสัญญาสินเชื่อเช่าซื้อเลขที่ ===== */}
        {/* ===== ExtraData ส่วนตาราง ===== */}
        <Box mt={4} fontFamily="THSarabunNew, sans-serif">
          <table
            style={{
              borderCollapse: 'collapse',
              width: '100%',
              border: '1px solid #000',
              fontSize: '13px',
            }}
          >
            <tbody>
              {/* ==== บัญชีที่ลูกค้าโอนผิด ==== */}
              <tr>
                <td
                  rowSpan={5}
                  style={{
                    border: '1px solid #000',
                    // fontWeight: 'bold',
                    textAlign: 'center',
                    padding: '6px',
                    // background: '#f9f9f9',
                    verticalAlign: 'middle',
                    width: '25%',
                  }}
                >
                  บัญชีที่ลูกค้าโอนผิด
                </td>
                <td
                  style={{
                    border: '1px solid #000',
                    padding: '6px',
                    width: '25%',
                  }}
                >
                  เลขที่บัญชีสินเชื่อ
                </td>
                <td
                  style={{
                    border: '1px solid #000',
                    padding: '6px',
                    width: '50%',
                  }}
                >
                  {extra.wrongAccNo ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  ชื่อบัญชีสินเชื่อ
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.wrongAccName ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  เลขที่บัญชีธนาคาร
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.wrongNumberBank ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  ธนาคาร
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.wrongBankName ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  ชื่อบัญชีธนาคาร
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.wrongNameBank ?? '-'}
                </td>
              </tr>

              {/* ==== บัญชีรับชำระที่ถูกต้อง ==== */}
              <tr>
                <td
                  rowSpan={5}
                  style={{
                    border: '1px solid #000',
                    // fontWeight: 'bold',
                    textAlign: 'center',
                    padding: '6px',
                    // background: '#f9f9f9',
                    verticalAlign: 'middle',
                  }}
                >
                  บัญชีรับชำระที่ถูกต้อง
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  เลขที่บัญชีสินเชื่อ
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.correctAccNo ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  ชื่อบัญชีสินเชื่อ
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.correctAccName ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  เลขที่บัญชีธนาคาร
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.correctNumberBank ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  ธนาคาร
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.correctBankName ?? '-'}
                </td>
              </tr>
              <tr>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  ชื่อบัญชีธนาคาร
                </td>
                <td style={{ border: '1px solid #000', padding: '6px' }}>
                  {extra.correctNameBank ?? '-'}
                </td>
              </tr>

              {/* ==== จำนวนเงินที่โอน ==== */}
              <tr>
                <td
                  style={{
                    border: '1px solid #000',
                    // fontWeight: 'bold',
                    textAlign: 'center',
                    padding: '6px',
                  }}
                >
                  จำนวนเงินที่โอน
                </td>
                <td
                  style={{
                    border: '1px solid #000',
                    padding: '6px',
                    textAlign: 'center',
                  }}
                >
                  {extra.amount
                    ? Number(extra.amount).toLocaleString('th-TH', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    : '-'}
                </td>
                <td
                  style={{
                    border: '1px solid #000',
                    padding: '6px',
                    textAlign: 'left',
                  }}
                >
                  {/* {extra.amountText ?? 'สองพันสองร้อยบาทห้าสิบสตางค์'} */}
                  {thaiBahtText(extra.amount) ?? '-'}
                </td>
              </tr>

              {/* ==== วันที่ทำรายการโอน ==== */}
              <tr>
                <td
                  style={{
                    border: '1px solid #000',
                    // fontWeight: 'bold',
                    textAlign: 'center',
                    padding: '6px',
                  }}
                >
                  วันที่ทำรายการโอน
                </td>
                <td
                  colSpan={2}
                  style={{
                    border: '1px solid #000',
                    padding: '6px',
                    textAlign: 'start',
                  }}
                >
                  {/* {extra.transferDate ?? '-'} */}
                  {formatThaiDate(extra.transferDate) ?? '-'}
                </td>
              </tr>
            </tbody>
          </table>
        </Box>
        {/* ===== ExtraData ส่วนตาราง===== */}
        <Box fontFamily="THSarabunNew, sans-serif" fontSize={'13px'}>
          <Box mt={4}>
            <Box>
              <b>สาเหตุที่โอนผิด</b>
              &nbsp;: {extra.reason ?? '-'}
            </Box>
          </Box>
        </Box>

        {/* ===== Attachments ===== */}
        <Box my={4}>
          <Box
            fontWeight="bold"
            fontFamily="THSarabunNew, sans-serif"
            fontSize="13px"
          >
            สิ่งที่แนบมาด้วย :
          </Box>

          <Box mt={1}>
            {(() => {
              // 1. ดึงไฟล์ออกมา และกัน error กรณีไม่มีไฟล์
              const files = memo?.attachments || [];

              // 2. ฟังก์ชันเช็คว่ามีไฟล์ประเภทนี้หรือไม่ (return true/false)
              const hasType = (type) => files.some((f) => f.type === type);

              // 3. กำหนดตัวแปรเช็คแต่ละประเภท
              const hasBankSlip = hasType('bank_slip'); // เช็ค Pay Slip
              const hasIdCard = hasType('id_card'); // เช็ค บัตรประชาชน
              const hasBankDoc = hasType('contract'); // เช็ค หน้าสมุดบัญชี (ถ้าใช้ type อื่นแก้ตรงนี้ได้เลย)

              return (
                <>
                  {/* กรณีมีไฟล์ Pay Slip */}
                  {hasBankSlip && (
                    // <Checkbox
                    //   isChecked
                    //   isReadOnly
                    //   defaultChecked
                    //   colorScheme="gray"
                    // >
                    //   <Box fontSize="13px">
                    //     สำเนา Pay Slip/E-Slip ยืนยันชำระเงิน
                    //   </Box>
                    // </Checkbox>
                    <Checkbox defaultChecked disabled>
                      สำเนา Pay Slip/E-Slip ยืนยันชำระเงิน
                    </Checkbox>
                  )}

                  {/* กรณีมีไฟล์ บัตรประชาชน */}
                  {hasIdCard && (
                    // <Checkbox
                    //   isChecked
                    //   isReadOnly
                    //   colorScheme="green"
                    //   defaultChecked
                    // >
                    //   สำเนาคำร้องพร้อมสำเนาบัตรประชาชน
                    // </Checkbox>
                    <Checkbox defaultChecked disabled>
                      สำเนาคำร้องพร้อมสำเนาบัตรประชาชน
                    </Checkbox>
                  )}

                  {/* กรณีมีไฟล์ สมุดบัญชี/สัญญา */}
                  {hasBankDoc && (
                    // <Checkbox
                    //   isChecked
                    //   isReadOnly
                    //   colorScheme="green"
                    //   defaultChecked
                    // >
                    //   สำเนาบัญชีธนาคาร
                    // </Checkbox>
                    <Checkbox defaultChecked disabled>
                      สำเนาบัญชีธนาคาร
                    </Checkbox>
                  )}

                  {/* (Optional) กรณีไม่เจอไฟล์อะไรเลย */}
                  {!hasBankSlip && !hasIdCard && !hasBankDoc && (
                    <Box color="gray.400">- ไม่มีเอกสารแนบ -</Box>
                  )}
                </>
              );
            })()}
          </Box>
          {/* <Box>
            {(() => {
              const files = memo?.attachments || [];

              // ฟังก์ชันตัดนามสกุลออก
              const getBaseName = (name) =>
                name?.replace(/\.[^/.]+$/, '') || '';

              return files.length > 0 ? (
                <Flex wrap="wrap" gap={2}>
                  {files.map((item) => (
                    <Box
                      key={item.id}
                      px={2}
                      py={1}
                      fontSize="12px"
                      borderRadius="full"
                      bg="gray.100"
                      border="1px solid"
                      borderColor="gray.300"
                      maxW="260px"
                      whiteSpace="nowrap"
                      textOverflow="ellipsis"
                      overflow="hidden"
                    >
                      {getBaseName(item.filename)}
                    </Box>
                  ))}
                </Flex>
              ) : (
                <Text fontSize="12px" color="gray.400">
                  ไม่มีไฟล์แนบ
                </Text>
              );
            })()}
          </Box> */}
        </Box>
        {/* ===== Attachments ===== */}
        <br />
        {/* ===== Footer  ===== */}
        <VStack align="stretch" spacing={3}>
          <Box w="full" fontFamily="THSarabunNew, sans-serif" fontSize={'13px'}>
            <Box>
              {/* &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;จึงเรียนมาเพื่อพิจารณาอนุมัติ */}
              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;จึงเรียนมาเพื่อพิจารณาอนุมัติการปรับปรุงจำนวนเงินดังกล่าวเข้าบัญชีลูกหนี้ให้ถูกต้อง
            </Box>
            <br />
            <br />
            <HStack align="start" justify="space-between" w="full" px={8}>
              <VStack spacing={0} w="45%" align="center">
                <Box lineHeight="1" mb="1px">
                  {thName}
                </Box>
                <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
                <Box lineHeight="1.5" mt="2px">
                  ({thName})
                </Box>
                <Box lineHeight="1.5">ผู้เตรียมและนำเสนอ</Box>
              </VStack>
              <VStack spacing={0} w="45%" align="center">
                <Text lineHeight="1" mb="1px">
                  {memo?.status_approve == 'Approve' ? (
                    <>
                      <Box>(approver)</Box>
                    </>
                  ) : (
                    <>
                      <Box>&nbsp;</Box>
                    </>
                  )}

                  {/* {memo?.status_approve == 'Approve' ? (
                    <>
                      {memo?.toText?.split(/[,;]/)[0]?.trim() === 'cc' ? (
                        <Box>(cc)</Box>
                      ) : memo?.toText?.split(/[,;]/)[0]?.trim() ===
                        'approver' ? (
                        <Box>(approver)</Box>
                      ) : (
                        <></>
                      )}
                    </>
                  ) : (
                    <>
                      <Box>&nbsp;</Box>
                    </>
                  )} */}
                </Text>
                <Box borderTop="1px solid #000" w="80%" mx="auto" mt={1} />
                <Text lineHeight="1.1" mt="2px">
                  <Box>(approver)</Box>
                  {/* {memo?.toText?.split(/[,;]/)[0]?.trim() === 'approver' ? (
                    <Box>(approver)</Box>
                  ) : memo?.toText?.split(/[,;]/)[0]?.trim() === 'approver' ? (
                    <Box>(approver)</Box>
                  ) : (
                    <></>
                  )} */}
                </Text>
                <Text lineHeight="1.1">ผู้อนุมัติ</Text>
              </VStack>
            </HStack>
          </Box>
        </VStack>
        {/* ===== Footer  ===== */}

        {/* <Button print  /> */}

        {/* <Button print  /> */}
      </Box>

      <Drawer
        title="ประวัติเอกสาร"
        closable={{ 'aria-label': 'Close Button' }}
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
              {role === 'approver' ? (
                <>
                  {/* APPROVE STEP */}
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
                        Status Approve :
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
              ) : role === 'cc' ? (
                <>
                  {/* CC STEP */}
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
                        Status CC:{' '}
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
              ) : role === 'user' ? (
                <>
                  {/* User STEP */}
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
                          message: 'กรุณาใส่สิ่งที่แก้หรือ คอมเม้นที่แก้ไป',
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
              ) : (
                <></>
              )}

              {/* {memo?.status_cc == 'Accept' ? (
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
                        Status :{' '}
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
              ) : (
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
                        Status CC :{' '}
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
              )} */}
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
    </Box>
  );
}
