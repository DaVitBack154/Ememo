import { Box, Flex, Avatar } from '@chakra-ui/react';
import { Menu } from 'antd';
import { useState } from 'react';
import { RiPieChart2Fill } from 'react-icons/ri';
import { FaEdit } from 'react-icons/fa';
import {
  AppstoreOutlined,
  MailOutlined,
  SettingOutlined,
} from '@ant-design/icons';

const Navbar = () => {
  const items = [
    {
      label: 'Dashboard',
      key: 'mail',
      icon: <MailOutlined />,
    },
    {
      label: 'Navigation Two',
      key: 'app',
      icon: <AppstoreOutlined />,
    },
    {
      label: 'Navigation Thgo',
      key: 'app1',
      icon: <AppstoreOutlined />,
    },
    {
      label: 'Navigation Twffo',
      key: 'app2',
      icon: <AppstoreOutlined />,
    },
  ];

  const [current, setCurrent] = useState('homepage');
  const onClick = (e) => {
    console.log('click ', e);
    setCurrent(e.key);
  };

  return (
    <Box bg="#FFF" color="black" p={2} boxShadow="sm">
      <Box display={'flex'} alignItems={'center'}>
        <Box
          display={'flex'}
          justifyContent={'center'}
          alignItems={'center'}
          w={'10%'}
        >
          <Box ml={2}>
            <img src="./euser.png" alt="" width={30} />
          </Box>
          <Box>
            <Box fontWeight={'bold'} fontSize={'lg'}>
              &nbsp;- Memo
            </Box>
          </Box>
        </Box>

        <Box w={'90%'} ml={10} display={'flex'} alignItems={'center'}>
          <Box w={'80%'}>
            <Menu
              onClick={onClick}
              selectedKeys={[current]}
              mode="horizontal"
              items={items}
            />
          </Box>

          <Box
            w={'20%'}
            display={'flex'}
            justifyContent={'start'}
            alignItems={'center'}
          >
            <Avatar fontSize={'sm'} />
            <Box ml={2}>
              <Box>Waruen Wanwanich</Box>
              <Box>Programmer</Box>
            </Box>
            <Box ml={5}>Logout</Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default Navbar;
