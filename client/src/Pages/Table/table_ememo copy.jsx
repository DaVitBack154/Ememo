// import { Space, Table, Tag } from 'antd';
// import { NavLink } from 'react-router-dom';
// import { Box, Grid, Text, Flex, Icon, Button } from '@chakra-ui/react';
// import { FaEdit } from 'react-icons/fa';
// import { MdEdit } from 'react-icons/md';
// import { useMediaQuery } from '@chakra-ui/react';

// const columns = [
//   {
//     title: (
//       <>
//         <Box display={'flex'} justifyContent={'center'} alignItems={'center'}>
//           <Box p={1}>
//             <MdEdit size={18} />
//           </Box>
//         </Box>
//       </>
//     ),
//     dataIndex: '',
//     width: 50,
//     render: (_, record) => (
//       <NavLink to={'/update-borrow/' + record.id}>
//         <Button
//           background={'#FFF3DC'}
//           color={'#FDB528'}
//           fontWeight={'bold'}
//           p={0}
//           size="sm"
//           rounded={'10px'}
//           border={'1px'}
//         >
//           <FaEdit size={18} />
//         </Button>
//       </NavLink>
//     ),
//   },
//   {
//     title: 'Title',
//     dataIndex: 'title',
//     key: 'title',
//     render: (text) => <a>{text}</a>,
//   },
//   {
//     title: 'Description',
//     dataIndex: 'Description',
//     key: 'Description',
//   },
//   {
//     title: 'Date',
//     dataIndex: 'Date',
//     key: 'Date',
//   },
//   {
//     title: 'Status',
//     dataIndex: 'Status',
//     key: 'Status',
//   },
// ];
// const data = [
//   {
//     key: '1',
//     title: 'ซื้อคอร์สออนไลน์',
//     Description:
//       'ซื้อคอร์สออนไลน์เกี่ยวกับการพัฒนาเว็บแอปพลิเคชัน เพื่อเพิ่มทักษะและความรู้ในด้านนี้ และนำไปใช้ในงานหรือโปรเจคต่างๆ',
//     Date: '2023-01-01',
//     Status: 'Success',
//   },
//   {
//     key: '2',
//     title: 'ซื้อ ssl ให้กับเว็บไซต์',
//     Description:
//       'ซื้อ ssl ให้กับเว็บไซต์เพื่อเพิ่มความปลอดภัยในการรับส่งข้อมูล และสร้างความเชื่อมั่นให้กับผู้ใช้งาน',
//     Date: '2023-01-01',
//     Status: 'Process',
//   },
// ];

// const TableEmemo = () => {
//   const [isMobile] = useMediaQuery('(max-width: 768px)');
//   return (
//     <Box fontSize={isMobile ? '9px' : 'md'} p={2}>
//       <Table columns={columns} dataSource={data} size="small" bordered />
//     </Box>
//   );
// };

// export default TableEmemo;

// import { Box, Button, Spinner } from '@chakra-ui/react';
// import { Space, Table, message } from 'antd';
// import { IoDocumentAttach } from 'react-icons/io5';
// import { useSelector } from 'react-redux';
// import axiosConfig from '../../utils/axiosConfig';
// import { useState, useEffect } from 'react';
// import { useParams } from 'react-router-dom';
// import dayjs from 'dayjs';

// const Table_History = () => {
//   const account = useSelector((state) => state.account);
//   const [loading, setLoading] = useState(false);
//   const [memoData, setMemoData] = useState([]);
//   const { id } = useParams();

//   let role = account?.profile?.Role;
//   console.log(role);

//   // useEffect(() => {
//   //   const init = async () => {
//   //     setLoading(true);
//   //     try {
//   //       if (!id) {
//   //         message.error('ไม่มี id ในลิงก์');
//   //         return;
//   //       }
//   //       const { data } = await axiosConfig.get(`/getlogmemo/${id}`);
//   //       console.log('dataกกก', data);

//   //       if (data?.status) {
//   //         setMemoData(data.data); // ✅ โดนตัวนี้
//   //       }
//   //     } catch (err) {
//   //       console.error('fetch error', err);
//   //     } finally {
//   //       setLoading(false);
//   //     }
//   //   };

//   //   init();
//   // }, []);
//   useEffect(() => {
//     const init = async () => {
//       setLoading(true);
//       try {
//         if (!id) {
//           message.error('ไม่มี id ในลิงก์');
//           return;
//         }

//         const { data } = await axiosConfig.get(`/getlogmemo/${id}`);
//         console.log('log data >>>', data);

//         if (data?.status && Array.isArray(data.data)) {
//           const filtered = data.data.filter((item) => {
//             const hasNameApprove = item?.name_approve?.trim();
//             const isPendingApprove = item?.status_Ememo === 'pending_approve';
//             return hasNameApprove || isPendingApprove; // ✅ ใช้ OR
//           });

//           setMemoData(filtered);
//         }
//       } catch (err) {
//         console.error('fetch error', err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     init();
//   }, [id]);

//   const columns = [
//     // {
//     //   title: 'Name',
//     //   dataIndex: 'name_approve',
//     //   key: 'name_approve',
//     // },
//     {
//       title: 'Remark Approve',
//       dataIndex: 'remark_approve',
//       key: 'remark_approve',
//       width: 500,
//     },
//     // {
//     //   title: 'Name',
//     //   dataIndex: 'name_approve',
//     //   key: 'name_approve',
//     // },
//     {
//       title: 'Remark User',
//       dataIndex: 'remark_user',
//       key: 'remark_user',
//       width: 500,
//     },
//     {
//       title: 'Date',
//       dataIndex: 'createdAt',
//       key: 'createdAt',
//       width: 120,
//       align: 'center',
//       render: (_, record) => {
//         return <>{dayjs(record.createdAt).format('DD/MM/YYYY')}</>;
//       },
//     },
//     {
//       title: 'Requestor',
//       dataIndex: 'fromText',
//       key: 'fromText',
//       width: 120,
//       align: 'center',
//     },

//     // ...(role === 'approver'
//     //   ? [
//     //       {
//     //         title: 'Requestor',
//     //         dataIndex: 'fromText',
//     //         key: 'fromText',
//     //         width: 120,
//     //         align: 'center',
//     //       },
//     //     ]
//     //   : [
//     //       {
//     //         title: 'Approver',
//     //         dataIndex: 'name_approve',
//     //         key: 'name_approve',
//     //         width: 120,
//     //         align: 'center',
//     //       },
//     //     ]),
//     {
//       title: 'Status Ememo',
//       dataIndex: 'status_Ememo',
//       key: 'status_Ememo',
//       width: 120,
//       align: 'center',
//     },
//     {
//       title: 'Status Approve',
//       dataIndex: 'status_approve',
//       key: 'status_approve',
//       width: 120,
//       align: 'center',
//     },
//     {
//       title: 'Approver',
//       dataIndex: 'name_approve',
//       key: 'name_approve',
//       width: 120,
//       align: 'center',
//     },
//     // ...(role === 'approver'
//     //   ? [
//     //       {
//     //         title: 'Status Ememo',
//     //         dataIndex: 'status_Ememo',
//     //         key: 'status_Ememo',
//     //         width: 120,
//     //         align: 'center',
//     //       },
//     //     ]
//     //   : [
//     //       {
//     //         title: 'Status Approve',
//     //         dataIndex: 'status_approve',
//     //         key: 'status_approve',
//     //         width: 120,
//     //         align: 'center',
//     //       },
//     //     ]),
//   ];

//   return (
//     <>
//       {loading ? (
//         <Spinner />
//       ) : (
//         <>
//           <Box>
//             <Table
//               rowKey={id}
//               columns={columns}
//               dataSource={memoData}
//               size="small"
//               bordered
//             />
//           </Box>
//         </>
//       )}
//     </>
//   );
// };

// export default Table_History;
