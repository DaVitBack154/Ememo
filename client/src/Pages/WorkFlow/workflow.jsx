import { useEffect, useMemo, useState } from "react";
import {
  Box,
  Flex,
  Icon,
  HStack,
  Text,
  Divider,
  VStack,
  Stack,
} from "@chakra-ui/react";
import { Form, Select, Spin } from "antd";
import { MdEdit, MdEmail, MdPerson } from "react-icons/md";
import { FaCheckCircle, FaUserFriends } from "react-icons/fa";
import axiosConfig from "../../utils/axiosConfig";

const WorkFlow = () => {
  const [loading, setLoading] = useState(false);
  const [workflow, setWorkflow] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await axiosConfig.get("/getworkflow_userid");
        if (res?.data?.status || res?.data?.staus === "True") {
          const doc = Array.isArray(res.data.data) ? res.data.data[0] : null;
          setWorkflow(doc);
        }
      } catch (err) {
        console.error("API ERROR:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // จัดกลุ่มข้อมูลตาม Role เพื่อลดการแสดงหัวข้อซ้ำซ้อน
  const groupedFlows = useMemo(() => {
    if (!Array.isArray(workflow?.flows)) return {};

    return workflow.flows.reduce((acc, curr) => {
      const role = curr.role?.toLowerCase() || "other";
      if (!acc[role]) acc[role] = [];
      acc[role].push(curr);
      return acc;
    }, {});
  }, [workflow]);

  const rolesOrder = ["approver", "review", "cc"];

  const getRoleTheme = (role) => {
    if (role === "approver")
      return {
        color: "#0E5559",
        icon: FaCheckCircle,
        label: "Approver",
      };
    if (role === "review")
      return { color: "#0E5559", icon: MdEdit, label: "Reviewer" };
    if (role === "cc")
      return { color: "#0E5559", icon: FaUserFriends, label: "CC" };
    return { color: "#0E5559", icon: MdPerson, label: role };
  };

  return (
    <Box bg="#FFF" p={5} rounded="12px" shadow="sm" border="1px solid #E2E8F0">
      {/* Header */}
      <Box position="relative" w="100%" mb={4}>
        <Flex
          bg="#0E5559"
          color="white"
          fontWeight="bold"
          px={6}
          py={1}
          w="fit-content"
          clipPath="polygon(0 0, 85% 0, 100% 100%, 0% 100%)"
        >
          <Box>WorkFlow</Box>
        </Flex>
        <Divider borderColor="#E57373" borderBottomWidth="1.5px" opacity={1} />
      </Box>

      {/* Select Box - ปรับให้ยืดสุด */}
      <Box mb={4} mt={2}>
        <Form.Item name={"standard"} style={{ marginBottom: 0 }}>
          <Select
            defaultValue="Standard"
            style={{ width: "100%" }} // ยืดสุด 100% ของ Container
          >
            <Select.Option value={"Standard"}>Standard</Select.Option>
          </Select>
        </Form.Item>
      </Box>

      {loading ? (
        <Flex justify="center" p={5}>
          <Spin size="small" />
        </Flex>
      ) : Object.keys(groupedFlows).length > 0 ? (
        <VStack align="stretch" spacing={4}>
          {rolesOrder.map((roleKey) => {
            const members = groupedFlows[roleKey];
            if (!members) return null;
            const theme = getRoleTheme(roleKey);

            return (
              <Box key={roleKey}>
                {/* Role Group Header */}
                <HStack
                  mb={2}
                  spacing={2}
                  borderBottom="1px solid"
                  borderColor="gray.100"
                  pb={1}
                >
                  <Icon as={theme.icon} boxSize={4} color={theme.color} />
                  <Text fontWeight="bold" color={theme.color} fontSize="sm">
                    {theme.label} ({members.length})
                  </Text>
                </HStack>

                {/* Member List */}
                <VStack align="stretch" spacing={1}>
                  {members.map((item, idx) => (
                    <Box
                      key={idx}
                      p={2}
                      bg={idx % 2 === 0 ? "gray.50" : "white"}
                      rounded="md"
                      fontSize="xs"
                    >
                      <Stack
                        direction={{ base: "column", md: "row" }}
                        spacing={{ base: 1, md: 6 }}
                      >
                        <HStack flex={1}>
                          <Text color="gray.500" w="40px">
                            Name:
                          </Text>
                          <Text fontWeight="600">
                            {item.name_en || item.userID || "-"}
                          </Text>
                        </HStack>
                        <HStack flex={1}>
                          <Text color="gray.500" w="50px">
                            Position:
                          </Text>
                          <Text fontWeight="500">{item.position || "-"}</Text>
                        </HStack>
                        <HStack flex={1.5}>
                          <Icon
                            as={MdEmail}
                            color="gray.300"
                            fontSize={"18px"}
                          />
                          <Text color="#2D5A9E">{item.email || "-"}</Text>
                        </HStack>
                      </Stack>
                    </Box>
                  ))}
                </VStack>
              </Box>
            );
          })}
        </VStack>
      ) : (
        <Text textAlign="center" p={5} color="gray.400" fontSize="xs">
          ไม่พบข้อมูล Workflow
        </Text>
      )}
    </Box>
  );
};

export default WorkFlow;
