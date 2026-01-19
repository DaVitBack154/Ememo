import { Box, Text, Flex, Icon, VStack, Image } from '@chakra-ui/react';
import { FiChevronRight, FiBookOpen } from 'react-icons/fi';

const Manual = () => {
  return (
    <Box role="group">
      <Box
        as="button"
        w={'100%'}
        p={2}
        borderRadius="xl"
        position="relative"
        overflow="hidden"
        // boxShadow="rgba(149, 157, 165, 0.1) 0px 8px 24px"
        // border="1px solid"
        // borderColor="gray.100"
        transition="all 0.3s ease"
        _hover={{ shadow: 'md', transform: 'translateY(-2px)' }}
      >
        {/* แถบสีด้านข้าง (Accent Line) สไตล์เดียวกับ Card อื่นๆ */}
        {/* <Box
          position="absolute"
          left={0}
          top="50%"
          transform="translateY(-50%)"
          h="50%"
          w="5px"
          bgGradient="linear(to-b, teal.300, green.300)"
          borderRadius="full"
        /> */}

        <Flex justify="space-between" align="center" h="full">
          {/* ฝั่งข้อความ */}
          <VStack align="start" spacing={0} pl={2} zIndex={1}>
            <Text fontSize="12px" fontWeight="bold" color={'gray.400'}>
              Guide Document
            </Text>
            <Text fontSize="sm" fontWeight="bold" color="#FFF">
              คู่มือการใช้งาน
            </Text>
            <Flex
              align="center"
              mt={1}
              color="teal.300"
              fontSize="xs"
              fontWeight="medium"
            >
              คลิกอ่านต่อ <Icon as={FiChevronRight} ml={1} />
            </Flex>
          </VStack>

          {/* ฝั่งรูปภาพ 3D เอกสาร */}
          <Box
            position="relative"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            {/* วงกลมพื้นหลังจางๆ */}
            <Box
              position="absolute"
              w="70px"
              h="70px"
              bg="teal.50"
              borderRadius="full"
              zIndex={0}
              opacity={0.6}
              transition="all 0.4s ease"
              _groupHover={{ transform: 'scale(1.3)', bg: 'teal.100' }}
            />

            <Image
              src="https://cdn3d.iconscout.com/3d/premium/thumb/document-5596350-4665471.png"
              alt="Manual Document"
              width="80px"
              zIndex={1}
              transition="all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)"
              _groupHover={{ transform: 'rotate(-5deg) scale(1.1)' }}
              fallback={<Icon as={FiBookOpen} size="40px" color="teal.300" />}
            />
          </Box>
        </Flex>
      </Box>
    </Box>
  );
};

export default Manual;
