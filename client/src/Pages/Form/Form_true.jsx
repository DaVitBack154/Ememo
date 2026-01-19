import React, { useState, useEffect } from 'react';
import { Box, Flex } from '@chakra-ui/react';
import { Input, Button as Btnant, Card, Radio } from 'antd';
import { FaSearch } from 'react-icons/fa';
import { MdCancel } from 'react-icons/md';
import axiosConfig from '../../utils/axiosConfig';

const Formtrue = ({
  wrongSelected,
  trueSelecoptions,
  onChangeTrueSelecoptions,
}) => {
  const [trueCusId, setTrueCusId] = useState('');
  const [trueOptions, setTrueOptions] = useState([]);
  // const [trueSelecoptions, setTrueSelecoptions] = useState(null);
  const [trueError, setTrueError] = useState('');
  const [trueHasResult, setTrueHasResult] = useState(false);
  const [trueLoading, setTrueLoading] = useState(false);

  // ============================================================
  // ✅ เพิ่มส่วนนี้: ถ้ามีข้อมูลเก่าส่งมาจากแม่ ให้โชว์เลย
  // ============================================================
  useEffect(() => {
    // ✅ เพิ่มส่วนนี้: ถ้า trueSelecoptions เป็น null (ถูกสั่งเคลียร์มาจากแม่)
    if (!trueSelecoptions) {
      setTrueCusId(''); // ล้างค่าในช่อง Input
      setTrueHasResult(false); // ซ่อนปุ่มกากบาท/แสดงปุ่มค้นหาใหม่
      // setTrueOptions([]);  // (ทางเลือก) ถ้าต้องการล้างการ์ดรายการทิ้งด้วย
      return;
    }

    // ส่วนเดิม: กรณีมีข้อมูลส่งมาให้แสดงผล
    if (trueSelecoptions && trueOptions.length === 0) {
      // เอาข้อมูลใส่เข้าไปใน List เพื่อให้มัน render การ์ดออกมา
      setTrueOptions([trueSelecoptions]);

      // เอา CustomerID ไปแปะในช่อง Input
      if (trueSelecoptions.CustomerID) {
        setTrueCusId(trueSelecoptions.CustomerID);
      }

      setTrueHasResult(true);
    }
    // เพิ่ม dependencies ให้ครบเพื่อความชัวร์
  }, [trueSelecoptions, trueOptions.length]);
  // ============================================================

  const getTrueUser = async (entry, cusid) => {
    const res = await axiosConfig.get(
      `/wrongtrans/trueuser/${encodeURIComponent(entry)}/${encodeURIComponent(
        cusid
      )}`
    );

    const payload = res?.data;

    if (!payload?.status)
      throw new Error(payload?.msg || 'ไม่พบข้อมูลบัญชีที่ถูกต้อง');

    // data = object → แปลงเป็น array 1 ตัว
    return payload.data ? [payload.data] : [];
  };

  const handleTrueSearch = async () => {
    const id = trueCusId.trim();
    if (!wrongSelected) return; // ยังไม่ได้เลือกฝั่งผิด
    if (!id) return;

    setTrueLoading(true);
    setTrueError('');
    setTrueOptions([]);
    onChangeTrueSelecoptions(null);

    try {
      const list = await getTrueUser(wrongSelected.Entry, id);
      setTrueOptions(list);
      setTrueHasResult(list.length > 0);

      // ✅ เลือก auto ถ้ามีแค่ 1 รายการ
      if (list.length === 1) {
        onChangeTrueSelecoptions(list[0]);
      }
    } catch (err) {
      console.error(err);
      setTrueError('ค้นหาข้อมูลบัญชีที่ถูกต้องไม่สำเร็จ');
      setTrueHasResult(false);
    } finally {
      setTrueLoading(false);
    }
  };

  const handleTrueClear = () => {
    setTrueCusId('');
    setTrueOptions([]);
    onChangeTrueSelecoptions(null);
    setTrueError('');
    setTrueHasResult(false);
  };

  return (
    <Box
      p={2}
      border={'1px'}
      borderColor="gray.300"
      borderRadius="md"
      bg={'#FFF'}
    >
      {/* Header */}
      <Box position="relative" w="100%" mb={2}>
        <Flex
          bg="#0E5559"
          color="white"
          fontWeight="bold"
          px={6}
          py={1}
          w="fit-content"
          clipPath="polygon(0 0, 84% 0, 100% 100%, 0% 100%)"
        >
          <Box fontSize="sm">บัญชีที่ลูกค้าที่ถูกต้อง</Box>
        </Flex>
        <Box
          position="absolute"
          bottom="0"
          left="0"
          w="100%"
          borderBottom="1px solid #E57373"
        />
      </Box>

      {/* Input ค้นหา */}
      <Box mt={2}>
        <Box ml={1} display="flex" color="gray.600">
          **<Box px={1}>กรุณาระบุเลขที่สัญญาที่ถูกต้อง</Box>**
        </Box>
        <Box>
          <Input
            value={trueCusId}
            onChange={(e) => setTrueCusId(e.target.value)}
            placeholder={
              wrongSelected
                ? 'กรอกเลขที่บัญชีสินเชื่อฝั่งถูก'
                : 'กรุณาเลือกรายการฝั่งโอนผิดก่อน'
            }
            disabled={!wrongSelected}
            addonAfter={
              trueHasResult ? (
                <Btnant
                  type="button"
                  onClick={handleTrueClear}
                  size="small"
                  style={{
                    border: 'none',
                    background: 'none',
                    color: 'red',
                  }}
                >
                  <MdCancel size={26} />
                </Btnant>
              ) : (
                <Btnant
                  type="button"
                  onClick={handleTrueSearch}
                  loading={trueLoading}
                  size="small"
                  disabled={!wrongSelected}
                  style={{
                    border: 'none',
                    background: 'none',
                    color: wrongSelected ? '#0e5559' : '#ccc',
                  }}
                >
                  <FaSearch size={22} />
                </Btnant>
              )
            }
          />
        </Box>
      </Box>

      {/* แสดง error */}
      {trueError && (
        <Box mt={2} color="red.500">
          {trueError}
        </Box>
      )}

      {/* รายการผลลัพธ์ */}
      {trueOptions.length > 0 && (
        <Box w="100%" mt={3}>
          {trueOptions.map((item, index) => {
            const fullName = `${item.TCustomerTitle || ''}${
              item.TCustomerName || ''
            } ${item.TCustomerSurname || ''}`.trim();
            // const acc = item.AccountingData?.[0];
            // ✅ วิธีเช็คว่าอันนี้คืออันที่เลือกอยู่
            // ใช้เทียบ object ตรง ๆ ก็ได้ (เพราะ parent เก็บ item มาจาก list เดียวกัน)
            const isSelected = trueSelecoptions === item;

            return (
              <Box key={item.CustomerID || index} mb={2}>
                <Card
                  size="small"
                  onClick={() => onChangeTrueSelecoptions(item)} // ✅ แจ้งให้ไฟล์แม่รู้ว่าเลือกอันนี้
                  style={{
                    transform: isSelected
                      ? 'translateY(-2px)'
                      : 'translateY(0px)',
                    transition: 'all 0.2s ease',
                    cursor: 'pointer',
                    backgroundColor: 'transparent',
                  }}
                  headStyle={{
                    padding: 0,
                    borderBottom: 'none',
                  }}
                  bodyStyle={{
                    padding: 0,
                  }}
                >
                  <Box
                    border="1px"
                    borderColor="gray.300"
                    borderRadius="md"
                    bg={isSelected ? 'white' : '#f8f8f8'}
                  >
                    {/* Header */}
                    <Box
                      bg="#0E5559"
                      color="white"
                      p={1}
                      borderRadius="2px"
                      display="flex"
                      alignItems="center"
                      justifyContent="space-between"
                      mb={3}
                    >
                      {/* <Box ml={2}>ลำดับ&nbsp;&nbsp;{index + 1}</Box> */}
                      <Box ml={2}>CustomerID&nbsp;&nbsp;{item.CustomerID}</Box>
                    </Box>

                    {/* Content */}
                    <Box display="flex" p={2}>
                      {/* Radio */}
                      <Radio
                        checked={isSelected}
                        onChange={() => onChangeTrueSelecoptions(item)}
                        style={{
                          marginRight: '14px',
                          marginTop: '6px',
                        }}
                      />

                      {/* เนื้อหาข้อมูล */}
                      <Box flex="1">
                        <Box display="flex">
                          <Box>เลขบัญชีสินเชื่อ:</Box>
                          <Box ml={2} fontWeight="bold">
                            {item.CustomerID}
                          </Box>
                        </Box>

                        <Box display="flex">
                          <Box>ชื่อบัญชีสินเชื่อ:</Box>
                          <Box ml={2} fontWeight="bold">
                            {fullName}
                          </Box>
                        </Box>

                        <Box display="flex">
                          <Box>เลขบัตรประชาชน:</Box>
                          <Box ml={2} fontWeight="bold">
                            {item.PersonalID}
                          </Box>
                        </Box>

                        <Box display="flex">
                          <Box>เลขที่บัญชีธนาคาร:</Box>
                          <Box ml={2} fontWeight="bold">
                            {item?.AccountingNumber || '-'}
                          </Box>
                        </Box>

                        <Box display="flex">
                          <Box>ประเภท:</Box>
                          <Box ml={2} fontWeight="bold">
                            {item?.AccountingType || '-'}
                          </Box>
                        </Box>

                        <Box display="flex">
                          <Box>ธนาคาร:</Box>
                          <Box ml={2} fontWeight="bold">
                            {item.institutionNameThai}
                          </Box>
                        </Box>

                        <Box display="flex">
                          <Box>บริษัท:</Box>
                          <Box ml={2} fontWeight="bold">
                            {item.TCompanyName}
                          </Box>
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </Card>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
};

export default Formtrue;
