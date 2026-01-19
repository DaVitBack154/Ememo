import { useEffect, useState } from 'react';
import {
  Form,
  Input,
  DatePicker,
  Select,
  message,
  Upload,
  Radio,
  Space,
  Divider,
  Table,
  Tag,
} from 'antd';

import { MinusCircleOutlined, UploadOutlined } from '@ant-design/icons';
import { useNavigate, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
// import utc from 'dayjs/plugin/utc';
import axiosConfig from '../../utils/axiosConfig';
import { Box, Spinner, Button, Flex, VStack } from '@chakra-ui/react';
import { MdUpload } from 'react-icons/md';
import Swal from 'sweetalert2';
import { IoChevronBackOutline } from 'react-icons/io5';
import { IoDocument } from 'react-icons/io5';
import Table_History from '../Table/table_history';
const { TextArea } = Input;
import { useSelector } from 'react-redux';

// ---------- helpers ----------
const csvToArray = (v) =>
  !v
    ? []
    : Array.isArray(v)
    ? v.filter(Boolean).map(String)
    : String(v)
        .split(/[,;]+/)
        .map((s) => s.trim())
        .filter(Boolean);

// const arrayToCsv = (arr) =>
//   (Array.isArray(arr) ? arr : [])
//     .map(String)
//     .map((s) => s.trim())
//     .filter(Boolean)
//     .join(',');

const Approve_Form = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { id } = useParams();

  // UI states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // attachments
  const [attachments, setAttachments] = useState([]); // from backend
  // const [removeAttachmentIds, setRemoveAttachmentIds] = useState([]);
  // const [fileList, setFileList] = useState([]); // new files to upload (Upload component)
  const [refDoc, setRefDoc] = useState(null); // radio mirror
  const account = useSelector((state) => state.account);
  // ===== Upload config (no auto upload) =====
  // const uploadProps = {
  //   multiple: true,
  //   beforeUpload: () => false, // don't upload automatically
  //   onRemove: (file) => {
  //     setFileList((prev) => prev.filter((f) => f.uid !== file.uid));
  //   },
  //   onChange: ({ fileList: fl }) => {
  //     setFileList(fl);
  //   },
  //   fileList,
  //   maxCount: 10,
  // };

  // const handleDeleteAttachment = async (att) => {
  //   const result = await Swal.fire({
  //     title: 'ต้องการลบไฟล์หรือไม่?',
  //     html: `
  //     ต้องการลบไฟล์<br>
  //     <b>${att.filename}</b><br>
  //     การลบนี้จะลบทั้งในระบบและไฟล์จริงทันที
  //   `,
  //     icon: 'warning',
  //     showCancelButton: true,
  //     confirmButtonText: 'ลบทันที',
  //     cancelButtonText: 'ยกเลิก',
  //     confirmButtonColor: '#d33',
  //   });

  //   if (!result.isConfirmed) return; // กดยกเลิก

  //   try {
  //     Swal.fire({
  //       title: 'กำลังลบไฟล์...',
  //       allowOutsideClick: false,
  //       didOpen: () => Swal.showLoading(),
  //     });

  //     await axiosConfig.delete(`/memo/${id}/attachments/${att.id}`);

  //     // เอาออกจาก state
  //     setAttachments((prev) => prev.filter((x) => x.id !== att.id));

  //     Swal.fire({
  //       icon: 'success',
  //       title: 'ลบไฟล์เรียบร้อยแล้ว',
  //       timer: 1500,
  //       showConfirmButton: false,
  //     });
  //   } catch (error) {
  //     Swal.fire({
  //       icon: 'error',
  //       title: 'ลบไฟล์ไม่สำเร็จ',
  //       text: error?.response?.data?.msg || error.message,
  //     });
  //   }
  // };
  const BANK_NAME_MAP = {
    chase: 'บริษัท เชฎฐ์ เอเชีย จำกัด (มหาชน)',
    courd: 'บริษัท คอร์ทส์ เม็กก้าสโตร์ (ประเทศไทย)',
    rway: 'บริษัท รีโซลูชั่น เวย์ จำกัด',
    cfam: 'บริษัท บริหารสินทรัพย์ ซีเอฟ เอเชีย จำกัด',
  };

  const CompanyData = {
    com1: 'บริษัท เชฎฐ์ เอเชีย จำกัด (มหาชน)',
    com2: 'บริษัท คอร์ทส์ เม็กก้าสโตร์ (ประเทศไทย)',
    com3: 'บริษัท รีโซลูชั่น เวย์ จำกัด',
    com4: 'บริษัท บริหารสินทรัพย์ ซีเอฟ เอเชีย จำกัด',
  };

  // const FORM_MAP = {
  //   MEMO_01: { typeId: 1, title: 'Memo-จ่ายเงินผิดบัญชี' },
  //   MEMO_02: { typeId: 2, title: 'Memo-ขออนุมัติเปิดบัญชี' },
  //   MEMO_03: { typeId: 3, title: 'Memo-ขออนุมัติทั่วไป' },
  //   MEMO_04: { typeId: 4, title: 'Memo-อื่นๆ' },
  // };
  // ===== Fetch memo by id =====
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

        // parse extraData JSON
        let extraObj = {};
        try {
          extraObj =
            typeof memo.extraData === 'string'
              ? JSON.parse(memo.extraData || '{}') || {}
              : memo.extraData || {};
        } catch {
          extraObj = {};
        }

        // date: UTC → local
        // const memoDate = memo?.memoDate
        //   ? dayjs.utc(memo.memoDate).local()
        //   : null;
        const memoDate = memo?.memoDate
          ? dayjs.utc(memo.memoDate).local().format('DD/MM/YYYY') // ✅ แปลง format
          : null;

        const transferDate = extraObj?.transferDate
          ? dayjs.utc(extraObj.transferDate).local().format('DD/MM/YYYY') // ✅ แปลง format
          : null;

        // to/cc lists (display-only)
        const toArr = csvToArray(memo?.toText);
        const ccArr = csvToArray(memo?.ccText);
        // setToList(toArr);
        // setCcList(ccArr);

        // attachments
        setAttachments(Array.isArray(memo.attachments) ? memo.attachments : []);
        // setRemoveAttachmentIds([]);

        // mirror refDocument to radio
        setRefDoc(memo?.refDocument || extraObj?.refDoc || null);

        // ดึงข้อมูลจาก FORM_MAP
        // const formConfig =
        //   Object.values(FORM_MAP).find((f) => f.typeId === memo.typeId) || {};

        // set form
        form.setFieldsValue({
          id: memo.id,
          memoNo: memo.memoNo,
          typeId: memo.typeId,
          title: memo.title,
          sla: memo.sla,
          // companyName: memo.companyName,
          companyName: CompanyData[memo.companyName] || memo.companyName,
          memoDate: memoDate,

          // display-only via Form.List
          toList: toArr,
          ccList: ccArr,

          reText: memo.reText,
          id_card: memo.id_card,
          refDocument: memo.refDocument || extraObj?.refDoc || null,
          status_approve: memo.status_approve,
          name_approve: memo.name_approve,
          // remark_approve: memo.remark_approve,

          // extraData mapped
          extraData: {
            wrongAccNo: extraObj.wrongAccNo,
            wrongAccName: extraObj.wrongAccName,
            wrongNumberBank: extraObj.wrongNumberBank,
            wrongBankName: extraObj.wrongBankName,
            wrongNameBank:
              BANK_NAME_MAP[extraObj.wrongNameBank] || extraObj.wrongNameBank,

            correctAccNo: extraObj.correctAccNo,
            correctAccName: extraObj.correctAccName,
            correctNumberBank: extraObj.correctNumberBank,
            correctBankName: extraObj.correctBankName,
            correctNameBank:
              BANK_NAME_MAP[extraObj.correctNameBank] ||
              extraObj.correctNameBank,

            amount: extraObj.amount,
            transferDate: transferDate,
            reason: extraObj.reason,
            refDoc: extraObj.refDoc || memo.refDocument || null,
          },
        });
      } catch (err) {
        console.error(err);
        message.error(
          err?.response?.data?.msg || err.message || 'โหลดข้อมูลล้มเหลว'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMemo();
  }, [id, form]);

  // keep extraData.refDoc sync with refDocument (radio)
  useEffect(() => {
    const v = refDoc;
    if (!v) return;
    const current = form.getFieldValue(['extraData', 'refDoc']);
    if (v !== current) {
      const old = form.getFieldValue('extraData') || {};
      form.setFieldsValue({ extraData: { ...old, refDoc: v } });
    }
  }, [refDoc, form]);

  // ===== Submit (PUT /updatememo/:id) =====
  const onFinish = async (values) => {
    try {
      setSaving(true);

      // ✅ ดึงชื่อจาก redux

      const nameapprove = account?.profile?.EUserName || '';

      // ✅ เตรียม payload เบื้องต้น
      const payload = {
        status_approve: values.status_approve,
        remark_approve: values.remark_approve,
        name_approve: nameapprove,
      };

      // // ✅ ถ้า Approver เลือก Issue → เพิ่ม status_Ememo = "Revert"
      if (values.status_approve === 'Issue') {
        payload.status_Ememo = 'Revert';
      } else if (values.status_approve === 'Approve') {
        payload.status_Ememo = 'Approved';
      }

      const { data } = await axiosConfig.put(`/updatememo/${id}`, payload);

      if (!data?.status) {
        message.error(data?.msg || 'อัปเดตไม่สำเร็จ');
        return;
      }

      // const updatedMemo = data?.data?.memo;

      await Swal.fire({
        icon: 'success',
        title: 'Update ข้อมูลสำเร็จ',
        showConfirmButton: false,
        timer: 1500,
        timerProgressBar: true,
        didOpen: () => {
          Swal.showLoading();
        },
      });

      navigate(`/approve`);
    } catch (err) {
      console.error(err);
      message.error(
        err?.response?.data?.msg || err.message || 'บันทึกไม่สำเร็จ'
      );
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
            <Box
              bg={'#103533'}
              p={2}
              rounded={'5px'}
              display={'flex'}
              justifyContent={'space-between'}
            >
              <Box
                color={'#FFF'}
                cursor={'pointer'}
                onClick={() => navigate(-1)}
              >
                <IoChevronBackOutline size={25} />
              </Box>
              <Box color={'#FFF'}>Form Memo</Box>
              <Box>d</Box>
            </Box>
            <Box p={3} bg={'#FFF'}>
              <Form form={form} onFinish={onFinish} autoComplete="off">
                {/* //ส่วน requestor */}
                <Box
                  p={2}
                  border={'1px'}
                  borderColor="gray.300"
                  borderRadius="md"
                  bg={'#FFF'}
                >
                  <Box position="relative" w="100%" mb={3}>
                    {/* แถบหัวข้อ */}
                    <Box display={'flex'} justifyContent={'space-between'}>
                      <Flex
                        bg="#0E5559" // สีพื้นหลังหัวข้อ (เขียวเข้ม)
                        color="white"
                        fontWeight="bold"
                        px={8}
                        py={1}
                        w="fit-content"
                        clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)" // ทำเอียงด้านขวา
                      >
                        <Box fontSize={'sm'}>Requestor</Box>
                      </Flex>
                      <Box
                        bg="#FFF"
                        color="white"
                        display="flex"
                        justifyContent="center"
                        alignItems="center"
                        p={1}
                        cursor="pointer"
                        rounded="4px"
                        onClick={() => navigate(`/preview/${id}`)}
                        _hover={{ bg: '#0C4A4D' }}
                        boxShadow={
                          'rgba(0, 0, 0, 0.02) 0px 1px 3px 0px, rgba(27, 31, 35, 0.15) 0px 0px 0px 1px;'
                        }
                        position={'relative'}
                        top={'-4px'}
                      >
                        <Box>
                          <img src="/pdf.png" alt="PDF" width="25px" />
                        </Box>
                      </Box>
                    </Box>
                    {/* เส้นแดงใต้ทั้งหมด */}
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>

                  <Box display="flex" gap={3}>
                    {form.getFieldValue('memoNo') && (
                      <Box flex="1">
                        <Form.Item label="Memo No" name="memoNo">
                          <Input readOnly />
                        </Form.Item>
                      </Box>
                    )}
                    <Box flex="1">
                      <Form.Item label="ประเภท" name="title">
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  {/* ===== Header Fields ===== */}
                  <Form.Item label="วันที่ Memo" name="memoDate">
                    {/* <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" /> */}
                    <Input readOnly />
                  </Form.Item>

                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item name="sla" label="SLA เอกสาร">
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item name="companyName" label="บริษัท">
                        {/* keep code: com1/com2/com3/com4 */}
                        {/* <Select placeholder="เลือกบริษัท">
                          <Select.Option value="com1">
                            บริษัท เชฎฐ์ เอเชีย จำกัด (มหาชน)
                          </Select.Option>
                          <Select.Option value="com2">
                            บริษัท คอร์ทส์ เม็กก้าสโตร์ (ประเทศไทย)
                          </Select.Option>
                          <Select.Option value="com3">
                            บริษัท รีโซลูชั่น เวย์ จำกัด
                          </Select.Option>
                          <Select.Option value="com4">
                            บริษัท บริหารสินทรัพย์ ซีเอฟ เอเชีย จำกัด
                          </Select.Option>
                        </Select> */}
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  {/* ===== TO / CC (display-only from workflow) ===== */}
                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item label="To">
                        <Form.List name="toList" initialValue={[]}>
                          {(fields, { remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }) => (
                                <Space
                                  key={key}
                                  align="baseline"
                                  style={{
                                    display: 'flex',
                                    width: '100%',
                                    marginBottom: 8,
                                  }}
                                >
                                  <Form.Item
                                    {...restField}
                                    name={name}
                                    style={{ flex: 1 }}
                                  >
                                    <Input readOnly />
                                  </Form.Item>

                                  {/* ✅ ถ้ามีมากกว่า 1 คน ถึงจะโชว์ปุ่มลบ */}
                                  {fields.length > 1 && (
                                    <MinusCircleOutlined
                                      style={{
                                        color: '#DC2626',
                                        display: 'none',
                                      }}
                                      onClick={() => {
                                        if (fields.length <= 1) {
                                          message.warning(
                                            'ต้องมีผู้รับ To อย่างน้อย 1 คน'
                                          );
                                          return;
                                        }
                                        remove(name);
                                      }}
                                    />
                                  )}
                                </Space>
                              ))}
                            </>
                          )}
                        </Form.List>
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item label="CC">
                        <Form.List name="ccList" initialValue={[]}>
                          {(fields, { remove }) => (
                            <>
                              {fields.map(({ key, name, ...restField }) => (
                                <Space
                                  key={key}
                                  align="baseline"
                                  style={{
                                    display: 'flex',
                                    width: '100%',
                                    marginBottom: 8,
                                  }}
                                >
                                  <Form.Item
                                    {...restField}
                                    name={name}
                                    style={{ flex: 1 }}
                                  >
                                    <Input readOnly />
                                  </Form.Item>

                                  {/* ✅ ถ้ามีมากกว่า 1 คน ถึงจะโชว์ปุ่มลบ */}
                                  {fields.length > 1 && (
                                    <MinusCircleOutlined
                                      style={{
                                        color: '#DC2626',
                                        display: 'none',
                                      }}
                                      onClick={() => {
                                        if (fields.length <= 1) {
                                          message.warning(
                                            'ต้องมีผู้รับ CC อย่างน้อย 1 คน'
                                          );
                                          return;
                                        }
                                        remove(name);
                                      }}
                                    />
                                  )}
                                </Space>
                              ))}
                            </>
                          )}
                        </Form.List>
                      </Form.Item>
                    </Box>
                  </Box>

                  <Form.Item label="RE" name="reText">
                    <Input readOnly />
                  </Form.Item>

                  <Box mt={2} maxW="500px">
                    <Form.Item label="หมายเลขบัตรประชาชนลูกค้า" name="id_card">
                      <Input readOnly />
                    </Form.Item>
                  </Box>

                  {/* <Divider /> */}
                  <hr />

                  {/* //// โอนผิด //// */}
                  <Box mt={2} fontWeight="bold">
                    บัญชีที่ลูกค้าโอนผิด
                  </Box>
                  <Box mt={2} display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีสินเชื่อ"
                        name={['extraData', 'wrongAccNo']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ชื่อบัญชีสินเชื่อ"
                        name={['extraData', 'wrongAccName']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีธนาคาร"
                        name={['extraData', 'wrongNumberBank']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ธนาคาร"
                        name={['extraData', 'wrongBankName']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box maxW="500px">
                    <Form.Item
                      label="ชื่อบัญชีธนาคาร"
                      name={['extraData', 'wrongNameBank']}
                    >
                      <Input readOnly />
                    </Form.Item>
                  </Box>

                  {/* <Divider /> */}
                  <hr />

                  {/* //// โอนถูก //// */}
                  <Box mt={2} fontWeight="bold">
                    บัญชีรับชำระที่ถูกต้อง
                  </Box>
                  <Box mt={2} display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีสินเชื่อ"
                        name={['extraData', 'correctAccNo']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ชื่อบัญชีสินเชื่อ"
                        name={['extraData', 'correctAccName']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีธนาคาร"
                        name={['extraData', 'correctNumberBank']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ธนาคาร"
                        name={['extraData', 'correctBankName']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box maxW="500px">
                    <Form.Item
                      label="ชื่อบัญชีธนาคาร"
                      name={['extraData', 'correctNameBank']}
                    >
                      {/* <Select placeholder="เลือก">
                        <Select.Option value="chase">
                          บริษัท เชฎฐ์ เอเชีย จำกัด (มหาชน)
                        </Select.Option>
                        <Select.Option value="courd">
                          บริษัท คอร์ทส์ เม็กก้าสโตร์ (ประเทศไทย)
                        </Select.Option>
                        <Select.Option value="rway">
                          บริษัท รีโซลูชั่น เวย์ จำกัด
                        </Select.Option>
                        <Select.Option value="cfam">
                          บริษัท บริหารสินทรัพย์ ซีเอฟ เอเชีย จำกัด
                        </Select.Option>
                      </Select> */}
                      <Input readOnly />
                    </Form.Item>
                  </Box>

                  {/* amount & transferDate */}
                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="จำนวนเงินที่โอน"
                        name={['extraData', 'amount']}

                        // normalize={(v) => {
                        //   if (v === '' || v == null) return undefined;

                        //   // ลบ comma ออกก่อน
                        //   const cleaned = String(v).replace(/,/g, '');

                        //   // ถ้าเป็น ".", "53.", "1.", ระหว่างกำลังพิมพ์
                        //   if (cleaned === '.' || cleaned.endsWith('.'))
                        //     return cleaned;

                        //   const num = Number(cleaned);
                        //   return isNaN(num) ? undefined : num;
                        // }}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="วันที่ทำรายการโอน"
                        name={['extraData', 'transferDate']}
                      >
                        <Input readOnly />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Form.Item
                    name={['extraData', 'reason']}
                    label="สาเหตุที่โอนผิด"
                    rules={[{ required: true, message: 'กรุณากรอกสาเหตุ' }]}
                  >
                    <TextArea rows={4} placeholder="สาเหตุที่โอนผิด" />
                  </Form.Item>

                  {/* ref docs */}
                  <Form.Item name="refDocument" label="สิ่งที่แนบมาด้วย">
                    <Radio.Group
                      value={refDoc}
                      onChange={(e) => setRefDoc(e.target.value)}
                      style={{
                        pointerEvents: 'none', // ❗ ห้ามคลิก
                        opacity: 0.85, // ✅ ให้ดูเป็น readonly
                        cursor: 'not-allowed',
                      }}
                    >
                      <Radio value="rf_1">สำเนาสัญญาสินเชื่อ</Radio>
                      <Radio value="rf_2">สำเนาใบ Pay-in Slip</Radio>
                      <Radio value="rf_3">สำเนา Eslip ยืนยันชำระเงิน</Radio>
                    </Radio.Group>
                  </Form.Item>

                  {/* sync extraData.refDoc */}
                  <Form.Item noStyle shouldUpdate>
                    {({ getFieldValue, setFieldsValue }) => {
                      const v = getFieldValue('refDocument');
                      const current = getFieldValue(['extraData', 'refDoc']);
                      if (v && v !== current) {
                        setTimeout(() => {
                          setFieldsValue({
                            extraData: {
                              ...(getFieldValue('extraData') || {}),
                              refDoc: v,
                            },
                          });
                        }, 0);
                      }
                      return null;
                    }}
                  </Form.Item>

                  {/* attachments (existing) */}
                  <Divider />
                  <Box fontWeight="bold" mb={2}>
                    ไฟล์แนบ
                  </Box>

                  {/* Attachment List */}
                  {attachments?.length > 0 ? (
                    <VStack spacing={3} w="100%">
                      {attachments.map((item) => {
                        const fileUrl = `http://localhost:2170/public${item.path}`;
                        return (
                          <Flex
                            key={item.id}
                            w="100%"
                            align="center"
                            justify="space-between"
                            p={2}
                            border="1px solid #E2E8F0"
                            rounded="md"
                            _hover={{ bg: '#F8FAFC' }}
                            bg={'gray.50'}
                          >
                            {/* LEFT */}
                            <Flex align="center" gap={3}>
                              <Box>
                                <img src="/pdf.png" width="25px" />
                              </Box>

                              <a
                                href={fileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ fontWeight: 500, fontSize: '13px' }}
                              >
                                {item.filename}
                              </a>
                            </Flex>

                            {/* RIGHT – DELETE */}
                            {/* <Button
                              size="sm"
                              bg="#F1F5F9"
                              _hover={{ bg: '#E2E8F0' }}
                              onClick={() => handleDeleteAttachment(item)}
                              p={2}
                            >
                              <MdDelete size={18} color="#555" />
                            </Button> */}
                          </Flex>
                        );
                      })}
                    </VStack>
                  ) : (
                    // <Box textAlign="center" color="gray.500" py={3}>
                    //   ไม่มีไฟล์แนบ
                    // </Box>
                    <></>
                  )}

                  {/* <Button onClick={() => navigate(-1)}>ย้อนกลับ</Button> */}
                </Box>
                {/* //ส่วน requestor */}

                {/* //ส่วน Approve */}
                <Box
                  p={2}
                  border={'1px'}
                  borderColor="gray.300"
                  borderRadius="md"
                  bg={'#FFF'}
                  mt={3}
                >
                  <Box position="relative" w="100%" mb={1}>
                    {/* แถบหัวข้อ */}
                    <Flex
                      bg="#0E5559" // สีพื้นหลังหัวข้อ (เขียวเข้ม)
                      color="white"
                      fontWeight="bold"
                      px={8}
                      py={1}
                      w="fit-content"
                      clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)" // ทำเอียงด้านขวา
                    >
                      <Box fontSize={'sm'}>Approve</Box>
                    </Flex>

                    {/* เส้นแดงใต้ทั้งหมด */}
                    <Box
                      position="absolute"
                      bottom="0"
                      left="0"
                      w="100%"
                      borderBottom="1px solid #E57373"
                    />
                  </Box>
                  {/* ถ้า Remak review เป็นค่าว่าง ก็ไม่ต้องโช ประวัติถ้ามี ค่าค่อยโช */}
                  {form.getFieldValue('status_approve') && (
                    <Box mt={3}>
                      <Table_History />
                    </Box>
                  )}

                  {/* ถ้า Remak review เป็นค่าว่าง ก็ไม่ต้องโช ประวัติถ้ามี ค่าค่อยโช */}
                  <Box mt={3}>
                    <Form.Item
                      name={'status_approve'}
                      rules={[
                        {
                          required: true,
                          message: 'Please choise',
                        },
                      ]}
                      label={'Status'}
                    >
                      <Select
                        className=""
                        placeholder="choise status"
                        // onChange={handleChange}
                      >
                        <Select.Option value={'Issue'}>Issue</Select.Option>
                        <Select.Option value={'Approve'}>Approve</Select.Option>
                        <Select.Option value={'Reject'}>Reject</Select.Option>
                      </Select>
                    </Form.Item>
                  </Box>
                  <Box>Remark</Box>
                  <Form.Item name={'remark_approve'}>
                    <TextArea rows={4} placeholder="Remark" />
                  </Form.Item>
                  <Box textAlign={'end'}>
                    <Form.Item label={null}>
                      <Button
                        isLoading={saving}
                        bg={'#103533'}
                        color={'#FFF'}
                        type="submit"
                        _hover={{
                          bg: '#103533',
                        }}
                      >
                        Save
                      </Button>
                    </Form.Item>
                  </Box>
                </Box>
                {/* //ส่วน Approve */}
              </Form>
            </Box>
          </Box>
        </>
      )}
    </>
  );
};

export default Approve_Form;
