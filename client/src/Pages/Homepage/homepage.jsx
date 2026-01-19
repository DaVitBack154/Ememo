import { Box, Grid, Text, Flex, Icon, Button, Spinner } from '@chakra-ui/react';
import { MdEditDocument } from 'react-icons/md';
import { IoTimeSharp } from 'react-icons/io5';
import { FaDatabase } from 'react-icons/fa6';
import { FaCheckCircle } from 'react-icons/fa';
import { IoMdPie } from 'react-icons/io';
import TableEmemo from '../Table/table_ememo';
import { IoAddCircle } from 'react-icons/io5';
import { NavLink } from 'react-router-dom';
// import { useEffect, useState } from 'react';
// import axiosConfig from '../../utils/axiosConfig';
import { Progress } from 'antd';
import CountCard from '../../Components/countCard';
import EsgCard from '../../Components/esgCard';
import Manual from '../../Components/manual';

const HomePage = () => {
  return (
    <>
      <CountCard mode="useronly" />

      {/* <EsgCard /> */}
      {/* <Manual /> */}
      {/* <Box display={'flex'} gap={2}>
        <Box w={'33%'}>
          <Box bg={'#FFFF'}>Revew</Box>
        </Box>
        <Box w={'33%'}>
          <Box bg={'#FFFF'}>cc</Box>
        </Box>
        <Box w={'33%'}>
          <Box bg={'#FFFF'}>Approve</Box>
        </Box>
      </Box> */}

      {/* Recent Orders Table */}
      <Box
        bg="white"
        // p={4}
        mt={5}
        borderRadius="xl"
        boxShadow="0px 4px 20px rgba(0, 0, 0, 0.05)" // เงาที่นุ่มนวล
        // display="flex"
        // justifyContent="space-between"
        // alignItems="center"
        // gap={4}
        border="1px solid"
        borderColor="gray.100"
      >
        <Box overflowX="auto">
          <TableEmemo mode="useronly" />
        </Box>
      </Box>
    </>
  );
};

export default HomePage;
