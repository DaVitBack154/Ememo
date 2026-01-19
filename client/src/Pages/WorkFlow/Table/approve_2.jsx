import { Box, Button, useMediaQuery } from '@chakra-ui/react';
import { FaUserEdit } from 'react-icons/fa';
import { ConfigProvider, Table, Modal, Form, Input, Select } from 'antd';
import { MdEdit } from 'react-icons/md';
import { useEffect, useState } from 'react';
import { IoAddCircleSharp } from 'react-icons/io5';
import axiosConfig from '../../../utils/axiosConfig';

const Approve_2 = () => {
  const [isMobile] = useMediaQuery('(max-width: 768px)');
  const [isModalOpen, setIsModalOpen] = useState(false);
  // const showModal = () => setIsModalOpen(true);
  const handleOk = () => setIsModalOpen(false);
  const handleCancel = () => setIsModalOpen(false);
  const [approvefinaldata, setApprovefinalData] = useState([]);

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
          const filtered = rows.filter((item) => item.TypeRole === 'Approve');
          console.log('filtered Review:', filtered);

          setApprovefinalData(filtered);
        }
      } catch (error) {
        console.log('API ERROR:', error.response?.data || error.message);
      }
    };

    datareview();
  }, []);

  const onFinish = (values) => {
    console.log('Success:', values);
  };

  const columns = [
    // {
    //   title: 'No',
    //   dataIndex: 'No',
    //   key: 'No',
    //   align: 'center',
    //   width: isMobile ? 35 : 56,
    // },
    // { title: 'UserID', dataIndex: 'UserID', key: 'UserID', ellipsis: true }, // เดิมใช้ Name -> เปลี่ยนเป็น UserID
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
    // {
    //   title: 'EmailName',
    //   dataIndex: 'EmailName',
    //   key: 'EmailName',
    //   ellipsis: true,
    // },
    // {
    //   title: 'Status',
    //   dataIndex: 'Status',
    //   key: 'Status',
    //   align: 'center',
    //   width: isMobile ? 50 : 100,
    // },
    // {
    //   title: '',
    //   key: 'actions',
    //   fixed: 'right',
    //   align: 'center',
    //   width: isMobile ? 44 : 56,
    //   render: (_, record) => (
    //     <Button
    //       background="#FFF3DC"
    //       color="#FDB528"
    //       p={0}
    //       size="sm"
    //       rounded="10px"
    //       border="1px"
    //       onClick={() => showModal(record.FormID ?? record.UserID)} // ใช้ UserID ถ้าไม่มี RefID
    //     >
    //       <MdEdit size={isMobile ? 14 : 18} />
    //     </Button>
    //   ),
    // },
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
                  Approve Hight-Level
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
              dataSource={approvefinaldata}
              size="small"
              rowKey={(row) => row.FlowID}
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
              <Form.Item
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
              </Form.Item>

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

export default Approve_2;
