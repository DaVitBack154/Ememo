import { Box, Grid, Text, Flex, Icon, Button } from "@chakra-ui/react";

import TableEmemo from "../Table/table_ememo";
import { IoDocument } from "react-icons/io5";
import { NavLink } from "react-router-dom";
import CountCard from "../../Components/countCard";
import EsgCard from "../../Components/esgCard";

const ReviewData = () => {
  return (
    <>
      <CountCard mode="reviewer" />
      {/* Stats Grid */}
      {/* <EsgCard /> */}

      {/* Recent Orders Table */}
      <Box bg="white" borderRadius="xl" boxShadow="sm" overflow="hidden">
        <Box overflowX="auto">
          <TableEmemo mode="reviewer" />
        </Box>
      </Box>
    </>
  );
};

export default ReviewData;
