import { Box } from '@chakra-ui/react';

const Countprove = () => {
  return (
    <>
      <Box>
        <Box p={4}>
          <Box display={'flex'} w={'100%'} gap={2}>
            <Box w={'25%'} bg={'#FFF'}>
              <Box>ทั้งหมด</Box>
            </Box>
            <Box w={'25%'} bg={'#FFF'}>
              <Box>รออนุมัติ</Box>
            </Box>
            <Box w={'25%'} bg={'#FFF'}>
              <Box>อนุมัติ</Box>
            </Box>
            <Box w={'25%'} bg={'#FFF'}>
              <Box>ไม่อนุมัติ</Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
};

export default Countprove;
