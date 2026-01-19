import { Box, Text, Flex, Icon } from "@chakra-ui/react";
import { FaMoneyBillWave, FaCoins } from "react-icons/fa";
import { GiReceiveMoney } from "react-icons/gi";

const CostSavingsCard = ({ totalPages = 0 }) => {
  // Constants for calculation
  const SHEETS_PER_REAM = 500;
  const COST_PER_REAM = 150; // THB

  // Calculate savings
  const savings = (totalPages / SHEETS_PER_REAM) * COST_PER_REAM;

  return (
    <Box
      borderRadius="2xl"
      bgGradient="linear(to-r, #fff9c4, #fff176)"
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
            <Box fontSize="md" fontWeight="bold" color="#F57F17">
              Cost Savings
            </Box>
            <Box fontSize="xs" color="gray.600" mt={1}>
              Estimated money saved
            </Box>
          </Box>

          {/* ✨ Display Amount ✨ */}
          <Flex align="baseline" mt={1}>
            <Text
              fontSize="4xl"
              fontWeight="800"
              color={"#F57F17"}
              lineHeight="1"
            >
              {savings.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>

            <Flex align="center" color="#FBC02D" opacity={0.8} ml={4}>
              <Icon as={FaCoins} w={5} h={5} mr={1} />
              <Text fontSize="lg" fontWeight="bold" ml={2}>
                THB
              </Text>
            </Flex>
          </Flex>

          <Box textAlign={"start"} mt={2}>
            {/* <Icon as={FaCoins} w={3} h={3} color="#FBC02D" mr={1} /> */}
            <Text fontSize="xs" color="gray.600">
              คำนวณจากกระดาษ A4
            </Text>
            <Text fontSize="xs" color="gray.600">
              (1 รีม 500 แผ่น ≈ {COST_PER_REAM} บาท)
            </Text>
          </Box>
        </Box>

        {/* Background Icon */}
        <Box mt={4} mr={4} opacity={0.15}>
          <Icon as={GiReceiveMoney} w={28} h={28} color="#F57F17" />
        </Box>
      </Box>

      {/* Decorative accent */}
      <Box
        position="absolute"
        top={0}
        right={0}
        w="80px"
        h="80px"
        bgGradient="linear(to-br, #FBC02D, transparent)"
        borderBottomLeftRadius="full"
        opacity={0.3}
      />
    </Box>
  );
};

export default CostSavingsCard;
