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
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import { useParams } from 'react-router-dom';
import axiosConfig from '../../utils/axiosConfig';
import { Box, Spinner, Button } from '@chakra-ui/react';
import { MdUpload } from 'react-icons/md';
import Swal from 'sweetalert2';
import { IoChevronBackOutline } from 'react-icons/io5';
import { MdDelete } from 'react-icons/md';
const { TextArea } = Input;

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

const arrayToCsv = (arr) =>
  (Array.isArray(arr) ? arr : [])
    .map(String)
    .map((s) => s.trim())
    .filter(Boolean)
    .join(',');

const UpdateForm_Memo = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { id } = useParams();

  // UI states
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // attachments
  const [attachments, setAttachments] = useState([]); // from backend
  const [removeAttachmentIds, setRemoveAttachmentIds] = useState([]); // to delete
  const [fileList, setFileList] = useState([]); // new files to upload (Upload component)
  const [refDoc, setRefDoc] = useState(null); // radio mirror

  // ===== Upload config (no auto upload) =====
  const uploadProps = {
    multiple: true,
    beforeUpload: () => false, // don't upload automatically
    onRemove: (file) => {
      setFileList((prev) => prev.filter((f) => f.uid !== file.uid));
    },
    onChange: ({ fileList: fl }) => {
      setFileList(fl);
    },
    fileList,
    maxCount: 10,
  };

  const handleDeleteAttachment = async (att) => {
    const result = await Swal.fire({
      title: 'ต้องการลบไฟล์หรือไม่?',
      html: `
      ต้องการลบไฟล์<br>
      <b>${att.filename}</b><br>
      การลบนี้จะลบทั้งในระบบและไฟล์จริงทันที
    `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ลบทันที',
      cancelButtonText: 'ยกเลิก',
      confirmButtonColor: '#d33',
    });

    if (!result.isConfirmed) return; // กดยกเลิก

    try {
      Swal.fire({
        title: 'กำลังลบไฟล์...',
        allowOutsideClick: false,
        didOpen: () => Swal.showLoading(),
      });

      await axiosConfig.delete(`/memo/${id}/attachments/${att.id}`);

      // เอาออกจาก state
      setAttachments((prev) => prev.filter((x) => x.id !== att.id));

      Swal.fire({
        icon: 'success',
        title: 'ลบไฟล์เรียบร้อยแล้ว',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      Swal.fire({
        icon: 'error',
        title: 'ลบไฟล์ไม่สำเร็จ',
        text: error?.response?.data?.msg || error.message,
      });
    }
  };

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
        const memoDate = memo?.memoDate
          ? dayjs.utc(memo.memoDate).local()
          : null;
        const transferDate = extraObj?.transferDate
          ? dayjs.utc(extraObj.transferDate).local()
          : null;

        // to/cc lists (display-only)
        const toArr = csvToArray(memo?.toText);
        const ccArr = csvToArray(memo?.ccText);
        // setToList(toArr);
        // setCcList(ccArr);

        // attachments
        setAttachments(Array.isArray(memo.attachments) ? memo.attachments : []);
        setRemoveAttachmentIds([]);

        // mirror refDocument to radio
        setRefDoc(memo?.refDocument || extraObj?.refDoc || null);

        // set form
        form.setFieldsValue({
          id: memo.id,
          memoNo: memo.memoNo,
          typeId: memo.typeId,
          title: memo.title,
          sla: memo.sla,
          companyName: memo.companyName, // keep code: com1/com2/com3/com4
          memoDate,

          // display-only via Form.List
          toList: toArr,
          ccList: ccArr,

          reText: memo.reText,
          id_card: memo.id_card,
          refDocument: memo.refDocument || extraObj?.refDoc || null,

          // extraData mapped
          extraData: {
            wrongAccNo: extraObj.wrongAccNo,
            wrongAccName: extraObj.wrongAccName,
            wrongNumberBank: extraObj.wrongNumberBank,
            wrongBankName: extraObj.wrongBankName,
            wrongNameBank: extraObj.wrongNameBank,

            correctAccNo: extraObj.correctAccNo,
            correctAccName: extraObj.correctAccName,
            correctNumberBank: extraObj.correctNumberBank,
            correctBankName: extraObj.correctBankName,
            correctNameBank: extraObj.correctNameBank,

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

      const fd = new FormData();

      // to/cc ส่งเป็น CSV เดียว
      const toCsv = arrayToCsv(values?.toList);
      const ccCsv = arrayToCsv(values?.ccList);
      if (toCsv) fd.append('toText', toCsv);
      if (ccCsv) fd.append('ccText', ccCsv);

      // top-level fields
      if (values.typeId != null) fd.append('typeId', String(values.typeId));
      if (values.memoDate)
        fd.append('memoDate', values.memoDate.format('YYYY-MM-DD'));
      if (values.title != null) fd.append('title', values.title);
      if (values.sla != null) fd.append('sla', values.sla);
      if (values.companyName != null)
        fd.append('companyName', values.companyName);
      if (values.reText != null) fd.append('reText', values.reText);
      if (values.id_card != null) fd.append('id_card', values.id_card);
      if (values.refDocument != null)
        fd.append('refDocument', values.refDocument);

      // extraData
      const extra = { ...(values.extraData || {}) };
      if (
        extra.transferDate &&
        typeof extra.transferDate?.toDate === 'function'
      ) {
        extra.transferDate = extra.transferDate.toDate().toISOString();
      }
      if (extra.amount != null) {
        const n = Number(String(extra.amount).replace(/,/g, ''));
        extra.amount = isNaN(n) ? null : n;
      }
      fd.append('extraData', JSON.stringify(extra));

      // remove attachments → ส่งเป็น CSV เดียว
      if (
        Array.isArray(removeAttachmentIds) &&
        removeAttachmentIds.length > 0
      ) {
        fd.append('removeAttachmentIds', removeAttachmentIds.join(','));
      }

      // new files
      (fileList || []).forEach((f) => {
        if (f?.originFileObj) {
          fd.append('files', f.originFileObj, f.name || f.originFileObj.name);
        }
      });

      // ============ ✅ UPDATE CALL ============
      const { data } = await axiosConfig.put(`/updatememo/${id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (!data?.status) {
        message.error(data?.msg || 'อัปเดตไม่สำเร็จ');
        return;
      }

      const updatedMemo = data?.data?.memo;
      const updatedAttachments = updatedMemo?.attachments || [];

      // ✅ แสดง Swal โหลดก่อน redirect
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

      // ✅ พาไปหน้า Preview พร้อมส่ง memo + attachments
      navigate(`/preview/${updatedMemo.id}`, {
        state: {
          memo: updatedMemo,
          attachments: updatedAttachments,
        },
      });
    } catch (err) {
      console.error(err);
      message.error(
        err?.response?.data?.msg || err.message || 'บันทึกไม่สำเร็จ'
      );
    } finally {
      setSaving(false);
    }
  };

  const attCols = [
    {
      title: 'File',
      dataIndex: 'filename',
      key: 'filename',
      render: (v, r) => {
        const fileUrl = `http://localhost:2170/public${r.path}`; // backend เสิร์ฟ /files/*
        return (
          <Space direction="vertical" size={0}>
            <a
              href={fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontWeight: 500, fontSize: '13px' }}
            >
              {v}
            </a>
            {/* <Tag color="blue">{(r.sizeBytes || 0).toLocaleString()} bytes</Tag> */}
          </Space>
        );
      },
    },
    {
      title: '',
      key: 'rm',
      width: 140,
      align: 'center',
      render: (_, r) => (
        <Button
          colorScheme="red"
          size="small"
          onClick={() => handleDeleteAttachment(r)}
          p={1}
        >
          <MdDelete size={20} />
        </Button>
      ),
    },
  ];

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

                  <Box display="flex" gap={3} mt={2}>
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
                          options={[
                            {
                              value: 1,
                              label: 'Memo-ขอปรับปรุงรายการโอนเงินผิดบัญชี',
                            },
                            {
                              value: 2,
                              label: 'Memo-ขออนุมัติเปิดบัญชีลูกค้า',
                            },
                            { value: 3, label: 'Memo-ขออนุมัติต่างๆ' },
                            { value: 4, label: 'Memo-อื่นๆ' },
                          ]}
                          allowClear
                        />
                      </Form.Item>
                    </Box>
                  </Box>

                  {/* ===== Header Fields ===== */}
                  <Form.Item
                    label="วันที่ Memo"
                    name="memoDate"
                    rules={[
                      { required: true, message: 'กรุณาเลือกวันที่ Memo' },
                    ]}
                  >
                    <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
                  </Form.Item>

                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        name="sla"
                        label="SLA เอกสาร"
                        rules={[{ required: true, message: 'กรุณาเลือก SLA' }]}
                      >
                        <Select placeholder="เลือกประเภท">
                          <Select.Option value="Normal">Normal</Select.Option>
                          <Select.Option value="Urgent">Urgent</Select.Option>
                        </Select>
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        name="companyName"
                        label="บริษัท"
                        rules={[
                          { required: true, message: 'กรุณาเลือกบริษัท' },
                        ]}
                      >
                        {/* keep code: com1/com2/com3/com4 */}
                        <Select placeholder="เลือกบริษัท">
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
                        </Select>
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
                                      style={{ color: '#DC2626' }}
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
                      {/* <Form.Item label="CC">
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

                                <MinusCircleOutlined
                                  style={{ color: '#DC2626' }}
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
                              </Space>
                            ))}
                          </>
                        )}
                      </Form.List>
                    </Form.Item> */}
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
                                      style={{ color: '#DC2626' }}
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

                  <Form.Item
                    label="RE"
                    name="reText"
                    rules={[{ required: true, message: 'กรุณากรอก RE' }]}
                  >
                    <Input />
                  </Form.Item>

                  <Box mt={2} maxW="500px">
                    <Form.Item
                      label="หมายเลขบัตรประชาชนลูกค้า"
                      name="id_card"
                      rules={[
                        { required: true, message: 'กรุณากรอกเลขบัตรประชาชน' },
                        { len: 13, message: 'เลขบัตรต้องยาว 13 หลัก' },
                      ]}
                    >
                      <Input maxLength={13} />
                    </Form.Item>
                  </Box>

                  <Divider />

                  {/* //// โอนผิด //// */}
                  <Box mt={2} fontWeight="bold">
                    บัญชีที่ลูกค้าโอนผิด
                  </Box>
                  <Box mt={2} display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีสินเชื่อ"
                        name={['extraData', 'wrongAccNo']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณากรอกเลขที่บัญชีสินเชื่อ',
                          },
                        ]}
                      >
                        <Input />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ชื่อบัญชีสินเชื่อ"
                        name={['extraData', 'wrongAccName']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณากรอกชื่อบัญชีสินเชื่อ',
                          },
                        ]}
                      >
                        <Input />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีธนาคาร"
                        name={['extraData', 'wrongNumberBank']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณากรอกเลขที่บัญชีธนาคาร',
                          },
                        ]}
                      >
                        <Input />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ธนาคาร"
                        name={['extraData', 'wrongBankName']}
                        rules={[{ required: true, message: 'กรุณาระบุธนาคาร' }]}
                      >
                        <Input placeholder="เช่น ไทยพาณิชย์ / กสิกรไทย" />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box maxW="500px">
                    <Form.Item
                      label="ชื่อบัญชีธนาคาร"
                      name={['extraData', 'wrongNameBank']}
                      rules={[
                        {
                          required: true,
                          message: 'กรุณาเลือกชื่อบัญชีธนาคาร',
                        },
                      ]}
                    >
                      <Select placeholder="เลือก">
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
                      </Select>
                    </Form.Item>
                  </Box>

                  <Divider />

                  {/* //// โอนถูก //// */}
                  <Box mt={2} fontWeight="bold">
                    บัญชีรับชำระที่ถูกต้อง
                  </Box>
                  <Box mt={2} display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีสินเชื่อ"
                        name={['extraData', 'correctAccNo']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณากรอกเลขที่บัญชีสินเชื่อ',
                          },
                        ]}
                      >
                        <Input />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ชื่อบัญชีสินเชื่อ"
                        name={['extraData', 'correctAccName']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณากรอกชื่อบัญชีสินเชื่อ',
                          },
                        ]}
                      >
                        <Input />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="เลขที่บัญชีธนาคาร"
                        name={['extraData', 'correctNumberBank']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณากรอกเลขที่บัญชีธนาคาร',
                          },
                        ]}
                      >
                        <Input />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="ธนาคาร"
                        name={['extraData', 'correctBankName']}
                        rules={[{ required: true, message: 'กรุณาระบุธนาคาร' }]}
                      >
                        <Input placeholder="เช่น ไทยพาณิชย์ / กสิกรไทย" />
                      </Form.Item>
                    </Box>
                  </Box>

                  <Box maxW="500px">
                    <Form.Item
                      label="ชื่อบัญชีธนาคาร"
                      name={['extraData', 'correctNameBank']}
                      rules={[
                        {
                          required: true,
                          message: 'กรุณาเลือกชื่อบัญชีธนาคาร',
                        },
                      ]}
                    >
                      <Select placeholder="เลือก">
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
                      </Select>
                    </Form.Item>
                  </Box>

                  {/* amount & transferDate */}
                  <Box display="flex" gap={3}>
                    <Box flex="1">
                      <Form.Item
                        label="จำนวนเงินที่โอน"
                        name={['extraData', 'amount']}
                        rules={[
                          { required: true, message: 'กรุณากรอกจำนวนเงิน' },
                        ]}
                        normalize={(v) => {
                          if (v === '' || v == null) return undefined;

                          // ลบ comma ออกก่อน
                          const cleaned = String(v).replace(/,/g, '');

                          // ถ้าเป็น ".", "53.", "1.", ระหว่างกำลังพิมพ์
                          if (cleaned === '.' || cleaned.endsWith('.'))
                            return cleaned;

                          const num = Number(cleaned);
                          return isNaN(num) ? undefined : num;
                        }}
                      >
                        <Input
                          placeholder="เช่น 53,450.75"
                          inputMode="decimal"
                          onChange={(e) => {
                            const v = e.target.value;

                            // --- 1) ลบ comma ก่อน format ---
                            const cleaned = v.replace(/,/g, '');

                            // --- 2) กัน NaN ระหว่างพิมพ์ ---
                            if (
                              cleaned === '' ||
                              cleaned === '.' ||
                              cleaned.endsWith('.')
                            ) {
                              e.target.value = cleaned;
                              return;
                            }

                            // --- 3) Format ตัวเลข ---
                            const parts = cleaned.split('.');
                            let formatted = Number(parts[0]).toLocaleString(
                              'en-US'
                            );
                            if (parts.length > 1) formatted += '.' + parts[1];

                            e.target.value = formatted;
                          }}
                        />
                      </Form.Item>
                    </Box>
                    <Box flex="1">
                      <Form.Item
                        label="วันที่ทำรายการโอน"
                        name={['extraData', 'transferDate']}
                        rules={[
                          {
                            required: true,
                            message: 'กรุณาเลือกวันที่ทำรายการโอน',
                          },
                        ]}
                      >
                        <DatePicker
                          style={{ width: '100%' }}
                          format="DD/MM/YYYY"
                        />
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
                  <Form.Item
                    name="refDocument"
                    label="สิ่งที่แนบมาด้วย"
                    rules={[
                      { required: true, message: 'กรุณาเลือกเอกสารอ้างอิง' },
                    ]}
                  >
                    <Radio.Group
                      onChange={(e) => setRefDoc(e.target.value)}
                      value={refDoc}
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
                    ไฟล์แนบเดิม
                  </Box>
                  <Table
                    size="small"
                    rowKey="id"
                    dataSource={attachments}
                    columns={attCols}
                    pagination={false}
                    locale={{ emptyText: 'ไม่มีไฟล์แนบ' }}
                    style={{ marginBottom: 16 }}
                  />

                  {/* upload new files */}
                  <Box
                    w="100%"
                    border="1px"
                    borderColor="gray.300"
                    borderRadius="md"
                    bg="#FFF"
                    p={10}
                    textAlign="center"
                    mb={6}
                  >
                    <Upload {...uploadProps}>
                      <Button
                        p={2}
                        size="middle"
                        icon={<UploadOutlined />}
                        bg="#E6E7FF"
                        color="#767BFF"
                      >
                        <MdUpload size={23} />
                      </Button>
                      <Box mt={2}>Upload Files ไม่เกิน 10 Files</Box>
                    </Upload>
                  </Box>
                </Box>
                {/* //ส่วน requestor */}

                {/* <Button onClick={() => navigate(-1)}>ย้อนกลับ</Button> */}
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
              </Form>
            </Box>
          </Box>
        </>
      )}
    </>
  );
};

export default UpdateForm_Memo;
