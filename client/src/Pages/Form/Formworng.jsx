import { Box, Flex } from '@chakra-ui/react';
import { Input, Radio, Card, Button as Btnant } from 'antd';
import { useState, useEffect } from 'react';
import axiosConfig from '../../utils/axiosConfig';
import { FaSearch } from 'react-icons/fa';
import { MdCancel } from 'react-icons/md';

const Formworng = ({ selecoptions, onChangeSelecoptions }) => {
  // ฟังก์ชันดึงข้อมูลลูกค้า ที่ผิด
  const [cusId, setCusId] = useState('');
  const [options, setOptions] = useState([]);
  const [error, setError] = useState('');
  const [hasResult, setHasResult] = useState(false);
  const [loading, setLoading] = useState(false);

  // ============================================================
  // ✅ เพิ่มส่วนนี้: ถ้ามีข้อมูลเก่าส่งมาจากแม่ ให้โชว์เลยโดยไม่ต้อง Search
  // ============================================================
  useEffect(() => {
    // ✅ เพิ่มเงื่อนไข: ถ้า selecoptions เป็น null (ถูกเคลียร์จากแม่) ให้ Reset Input
    if (!selecoptions) {
      setCusId('');
      // setOptions([]); // ถ้าอยากให้ผลการค้นหาหายไปด้วยเมื่อแม่สั่งลบ ให้เปิดบรรทัดนี้
      setHasResult(false);
      return;
    }

    // Logic เดิมของคุณ
    if (selecoptions && options.length === 0) {
      setOptions([selecoptions]);

      if (selecoptions.CustomerID) {
        setCusId(selecoptions.CustomerID);
      }
      setHasResult(true);
    }
    // เพิ่ม options ใน dependency เพื่อความถูกต้อง (optional)
  }, [selecoptions, options.length]);
  // ============================================================

  const getDataCus = async (cusid) => {
    const res = await axiosConfig.get(
      `/wrongtrans/wronguser/${encodeURIComponent(cusid)}`
    );
    const payload = res?.data;
    if (!payload?.status) throw new Error(payload?.msg || 'ไม่พบข้อมูลลูกค้า');
    return Array.isArray(payload.data) ? payload.data : [];
  };

  const handleSearch = async () => {
    const id = cusId.trim();
    if (!id) return;

    setLoading(true);
    setError('');
    setOptions([]);
    onChangeSelecoptions(null); // เคลียร์ค่าที่เลือกในไฟล์แม่ด้วย

    try {
      const list = await getDataCus(id); // list = data จาก API
      setOptions(list); // ⬅️ เก็บทั้งแถวไว้ใน options
      setHasResult(list.length > 0);
    } catch (err) {
      console.error(err);
      setError('ค้นหาข้อมูลไม่สำเร็จ');
      setHasResult(false);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setCusId(''); // ✅ เคลียร์ค่าที่พิมพ์ใน input
    setOptions([]);
    onChangeSelecoptions(null); // ✅ เคลียร์ตัวเลือกในไฟล์แม่
    setError('');
    setHasResult(false); // กลับไปโชว์ไอคอน Search
  };

  return (
    <Box>
      <Box
        p={2}
        border="1px"
        borderColor="gray.300"
        borderRadius="md"
        bg="#FFF"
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
            <Box fontSize="sm">บัญชีที่ลูกค้าโอนผิด</Box>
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
            **<Box px={1}>กรุณาระบุเลขที่สัญญาที่โอนผิด</Box>**
          </Box>
          <Box>
            <Input
              value={cusId}
              onChange={(e) => setCusId(e.target.value)}
              placeholder="กรอกเลขที่บัญชีสินเชื่อ"
              addonAfter={
                hasResult ? (
                  <Btnant
                    type="button"
                    onClick={handleClear}
                    size="small"
                    style={{
                      border: 'none',
                      background: 'none',
                      color: 'red',
                    }}
                  >
                    <Box>
                      <MdCancel size={26} />
                    </Box>
                  </Btnant>
                ) : (
                  <Btnant
                    type="button"
                    onClick={handleSearch}
                    loading={loading}
                    size="small"
                    style={{
                      border: 'none',
                      background: 'none',
                      color: '#0e5559',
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
        {error && (
          <Box mt={1} color="red">
            {error}
          </Box>
        )}

        {/* รายการผลลัพธ์ */}
        {options.length > 0 && (
          <Box w="100%" mt={1}>
            <Box mb={1} ml={1}>
              รายการที่พบ <b>{options.length}</b> รายการ
            </Box>

            {options.map((item) => {
              const payDate = item.PayDate?.split('T')[0] ?? '';
              const fullName = `${item.TCustomerTitle || ''}${
                item.TCustomerName || ''
              } ${item.TCustomerSurname || ''}`.trim();
              const acc = item.AccountingData?.[0];

              const isSelected = selecoptions?.No === item.No; // ⭐ เทียบด้วย selecoptions จาก props

              return (
                <Box key={item.No} mb={2}>
                  <Card
                    size="small"
                    onClick={() => onChangeSelecoptions(item)}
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
                        justifyContent={'space-between'}
                        mb={3}
                      >
                        <Box ml={2} fontSize={'sm'}>
                          ลำดับที่&nbsp;&nbsp;{item.No}
                        </Box>
                        <Box mr={4} fontSize={'sm'}>
                          Entry&nbsp;&nbsp;{item.Entry}
                        </Box>
                      </Box>

                      {/* Content */}
                      <Box display="flex" p={2}>
                        {/* Radio */}
                        <Radio
                          checked={isSelected}
                          onChange={() => onChangeSelecoptions(item)}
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
                            <Box>เลขที่บัญชีธนาคาร:</Box>
                            <Box ml={2} fontWeight="bold">
                              {acc?.AccountingNumber || '-'}
                            </Box>
                          </Box>

                          {/* <Box display="flex">
                            <Box>ประเภท:</Box>
                            <Box ml={2} fontWeight="bold">
                              {acc?.AccountingType || '-'}
                            </Box>
                          </Box> */}

                          <Box display="flex">
                            <Box>ธนาคาร:</Box>
                            <Box ml={2} fontWeight="bold">
                              {acc.institutionNameThai}
                            </Box>
                          </Box>

                          <Box display={'none'}>
                            <Box>หัวข้อ:</Box>
                            <Box ml={2} fontWeight="bold">
                              {item.CompanyID}
                            </Box>
                          </Box>

                          <Box display={'flex'}>
                            <Box>บริษัท:</Box>
                            <Box ml={2} fontWeight="bold">
                              {item.TCompanyName}
                            </Box>
                          </Box>

                          <Box display="flex">
                            <Box>ยอดโอน:</Box>
                            {/* <Box ml={2} fontWeight="bold">
                              {item.PayAmount}
                            </Box> */}
                            <Box ml={2} fontWeight="bold">
                              {Number(item.PayAmount).toLocaleString('th-TH', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </Box>
                          </Box>

                          <Box display="flex">
                            <Box>วันที่โอน:</Box>
                            <Box ml={2} fontWeight="bold">
                              {payDate}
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
    </Box>
  );
};

export default Formworng;
