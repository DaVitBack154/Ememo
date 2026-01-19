import { Box, Text, Flex, Icon } from "@chakra-ui/react";
import { FaFileAlt, FaCheckCircle } from "react-icons/fa";
import { HiDocumentCheck } from "react-icons/hi2";

const CompletedMemosCard = ({ completedCount = 0 }) => {
  return (
    <Box
      borderRadius="2xl"
      bgGradient="linear(to-r, #e8f5e9, #c8e6c9)" // Green gradient for completed/success
      overflow="hidden"
      boxShadow="rgba(0, 0, 0, 0.16) 0px 1px 4px"
      transition="all 0.3s"
      _hover={{ boxShadow: "md", transform: "translateY(-2px)" }}
      w="100%"
      position="relative"
    >
      <Box
        display={"flex"}
        justifyContent={"space-between"}
        alignItems={"center"}
        h="100%"
      >
        <Box p={4} ml={2}>
          {/* Header */}
          <Box lineHeight="1.2" mb={2}>
            <Box fontSize="md" fontWeight="bold" color="#2E7D32">
              Completed Memo
            </Box>
            <Box fontSize="xs" color="gray.600" mt={1}>
              จำนวน Memo ที่ดำเนินการเสร็จสิ้น
            </Box>
          </Box>

          {/* ✨ Display Count ✨ */}
          <Flex align="baseline" mt={1}>
            {/* Large Number */}
            <Text
              fontSize="4xl"
              fontWeight="800"
              color={"#2E7D32"}
              lineHeight="1"
            >
              {completedCount.toLocaleString()}
            </Text>

            {/* Unit/Icon */}
            <Flex align="center" color="#2E7D32" opacity={0.8} ml={4}>
              <Icon as={FaFileAlt} w={5} h={5} mr={1} />
              <Text fontSize="lg" fontWeight="bold">
                รายการ
              </Text>
            </Flex>
          </Flex>
          {/* ✨ End Display ✨ */}

          <Flex align="center" mt={2}>
            <Icon as={FaCheckCircle} w={3} h={3} color="#43A047" mr={1} />
            <Text fontSize="xs" color="gray.600">
              เอกสารที่ได้รับการอนุมัติเรียบร้อยแล้ว
            </Text>
          </Flex>
        </Box>

        {/* Background Icon */}
        <Box mt={4} mr={4} opacity={0.15}>
          <Icon as={HiDocumentCheck} w={28} h={28} color="#2E7D32" />
        </Box>
      </Box>

      {/* Decorative accent */}
      <Box
        position="absolute"
        top={0}
        right={0}
        w="80px"
        h="80px"
        bgGradient="linear(to-br, #66BB6A, transparent)"
        borderBottomLeftRadius="full"
        opacity={0.3}
      />
    </Box>
  );
};

export default CompletedMemosCard;
