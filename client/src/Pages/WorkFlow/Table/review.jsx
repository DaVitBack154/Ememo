import { Box, Button, useMediaQuery } from '@chakra-ui/react';
import { FaUserEdit } from 'react-icons/fa';
import { ConfigProvider, Table, Modal, Form, Input } from 'antd';
// import { MdEdit } from 'react-icons/md';
import { useEffect, useState } from 'react';
// import { IoAddCircleSharp } from 'react-icons/io5';
import axiosConfig from '../../../utils/axiosConfig';

const ReviewUser = () => {
  const [isMobile] = useMediaQuery('(max-width: 768px)');
  const [isModalOpen, setIsModalOpen] = useState(false);
  // const [selectedId, setSelectedId] = useState(null);
  // const showModal = (id) => {
  //   console.log('เลือกแถวที่มี ID:', id, selectedId);
  //   setSelectedId(id);
  //   setIsModalOpen(true);
  // };
  const handleOk = () => setIsModalOpen(false);
  const handleCancel = () => setIsModalOpen(false);
  const [reviewdata, setReviewData] = useState([]);

  useEffect(() => {
    const datareview = async () => {
      try {
        const res = await axiosConfig.get('/form/get-form-workflow');
        console.log('raw response:', res);
        if (res.status) {
          // ดึงแถวข้อมูลให้ถูก path และกัน null/undefined
          const rows = Array.isArray(res?.data?.data) ? res.data.data : [];
          console.log('rows:', rows);

          // กรองเฉพาะ TypeRole === 'Review'
          const filtered = rows.filter((item) => item.TypeRole === 'Review');
          console.log('filtered Review:', filtered);

          setReviewData(filtered);
        }
      } catch (error) {
        console.log('API ERROR:', error.response?.data || error.message);
      }
    };

    datareview();
  }, []);
  // useEffect(() => {
  //   const datareview = async () => {
  //     try {
  //       const res = await axiosConfig.get('/form/get-form-workflow');
  //       console.log('raw response:', res);

  //       // ✅ ตรวจสอบให้แน่ชัดว่า API ส่งค่า status เป็น "True"
  //       if (res?.data?.status === 'True') {
  //         // ✅ ดึงข้อมูลใน path ที่ถูกต้อง และป้องกัน null/undefined
  //         const rows = Array.isArray(res.data.data) ? res.data.data : [];
  //         console.log('rows:', rows);

  //         // ✅ กรองเฉพาะ TypeRole === 'Review'
  //         const filtered = rows.filter(
  //           (item) => item.TypeRole?.toLowerCase() === 'review'
  //         );
  //         console.log('filtered Review:', filtered);

  //         // ✅ เซ็ตค่า state
  //         setReviewData(filtered);
  //       } else {
  //         console.warn('Unexpected status:', res?.data?.status);
  //       }
  //     } catch (error) {
  //       console.error('API ERROR:', error.response?.data || error.message);
  //     }
  //   };

  //   datareview();
  // }, []);

  const onFinish = (values) => {
    console.log('Success:', values);
  };

  const columns = [
    {
      title: 'TUserName',
      dataIndex: 'TUserName',
      key: 'TUserName',
      ellipsis: true,
    },
    {
      title: 'Position',
      dataIndex: 'Position',
      key: 'Position',
      ellipsis: true,
    },
    {
      title: 'Form',
      dataIndex: 'FormID',
      key: 'FormID',
      ellipsis: true,
      render: (FormID) => {
        if (FormID === 32) {
          return 'แบบฟอร์มโอนเงินผิดบัญชี';
        } else if (FormID === 33) {
          return 'แบบฟอร์มร้องเรียนทั่วไป';
        } else if (FormID === 34) {
          return 'แบบฟอร์มรายงานผลตรวจสอบ';
        } else {
          return `ฟอร์มหมายเลข ${FormID}`; // default
        }
      },
    },
  ];
  return (
    <>
      <ConfigProvider
        theme={{
          token: { fontSize: isMobile ? 12 : 14 },
          components: {
            Table: {
              fontSize: isMobile ? 11 : 14,
              cellPaddingBlockSM: isMobile ? 4 : 8,
              cellPaddingInlineSM: isMobile ? 4 : 12,
              headerBg: '#fafafa',
            },
          },
        }}
      >
        <Box mt={5} ml={1}>
          <Box display="flex" alignItems="center">
            <Box w={'50%'}>
              <Button size={'small'} p={2} bg={'#E6E7FF'} color={'#767BFF'}>
                <FaUserEdit size={isMobile ? 18 : 20} />
                <Box ml={2} fontSize={isMobile ? 'xs' : 'sm'}>
                  Review
                </Box>
              </Button>
            </Box>
            <Box w={'50%'} textAlign={'end'}>
              {/* <Button
                size={'small'}
                p={1}
                bg={'#E6E7FF'}
                color={'#767BFF'}
                onClick={showModal}
              >
                <IoAddCircleSharp size={28} />
              </Button> */}
            </Box>
          </Box>
          <Box mt={2} sx={{ overflowX: 'auto' }}>
            <Table
              columns={columns}
              dataSource={reviewdata}
              rowKey={(row) => row.FlowID}
              size="small"
              bordered
            />
          </Box>
        </Box>
      </ConfigProvider>

      <Modal
        title="Detail"
        closable={{ 'aria-label': 'Custom Close Button' }}
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
        footer={null}
      >
        <>
          <Box>
            <Form onFinish={onFinish} autoComplete="off">
              <Form.Item
                label="Name"
                name="username"
                rules={[
                  { required: true, message: 'Please input your username!' },
                ]}
              >
                <Input />
              </Form.Item>
              <Form.Item
                label="Email"
                name="username"
                rules={[
                  { required: true, message: 'Please input your username!' },
                ]}
              >
                <Input />
              </Form.Item>
              {/* <Form.Item
                name={'status'}
                rules={[
                  {
                    required: true,
                    message: 'Please choise',
                  },
                ]}
                label={'Status'}
              >
                <Select className="" placeholder="Status">
                  <Select.Option value={'com1'}>Active</Select.Option>
                  <Select.Option value={'com2'}>Delete</Select.Option>
                  <Select.Option value={'com2'}>Other</Select.Option>
                </Select>
              </Form.Item> */}

              <Box textAlign={'end'}>
                <Form.Item label={null}>
                  <Button
                    bg={'#103533'}
                    color={'#FFF'}
                    htmlType="submit"
                    _hover={{
                      bg: '#103533',
                    }}
                    size={'sm'}
                  >
                    Save
                  </Button>
                </Form.Item>
              </Box>
            </Form>
          </Box>
        </>
      </Modal>
    </>
  );
};

export default ReviewUser;
