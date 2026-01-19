import { Box, Grid, Text, Flex, Icon, Button, Spinner } from "@chakra-ui/react";
import TableEmemo from "../Table/table_ememo";
import { IoDocument } from "react-icons/io5";
import { NavLink } from "react-router-dom";
import CountCard from "../../Components/countCard";
import { Progress } from "antd";
import EsgCard from "../../Components/esgCard";

const CCData = () => {
  return (
    <>
      <>
        {/* Stats Grid */}
        <CountCard mode="cc" />

        {/* <EsgCard /> */}

        {/* Recent Orders Table */}
        <Box bg="white" borderRadius="xl" boxShadow="sm" overflow="hidden">
          {/* <Box p={3} borderBottom="1px" borderColor="gray.200">
            <Box>
              <Box
                display={'flex'}
                alignItems={'center'}
                justifyContent={'start'}
              >
                <Button
                  size={'small'}
                  p={1}
                  mr={1}
                  bg={'#e1f0ff'}
                  color={'#3699ff'}
                >
                  <IoDocument size={25} />
                </Button>

                <Box lineHeight="1.2" ml={1}>
                  <Box fontSize="xs">Dash Board</Box>
                  <Box fontSize="md" fontWeight="bold">
                    CC
                  </Box>
                </Box>
              </Box>
            </Box>
          </Box> */}
          <Box overflowX="auto">
            <TableEmemo mode="cc" />
          </Box>
        </Box>
      </>
    </>
  );
};

export default CCData;
