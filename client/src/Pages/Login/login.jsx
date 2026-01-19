import { useState } from 'react';
import {
  Box,
  Button,
  Container,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  IconButton,
  VStack,
  Heading,
  Text,
  Flex,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { LockIcon, ViewIcon, ViewOffIcon } from '@chakra-ui/icons';
import { FaUser } from 'react-icons/fa';
import axiosConfig from '../../utils/axiosConfig';
import { setAccount } from '../../store/AccoutReducer';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import Spinload from '../../Components/spinload';

export default function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const [isLoad, setIsLoad] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const bgColor = useColorModeValue('gray.50', 'gray.900');
  const cardBg = useColorModeValue('white', 'gray.800');
  const brandColor = '#446f6a';

  const handleLogin = async (e) => {
    e?.preventDefault();

    if (!username || !password) {
      toast({
        title: 'กรอกข้อมูลไม่ครบ',
        description: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน',
        status: 'warning',
        duration: 2500,
        isClosable: true,
      });
      return;
    }

    setIsLoad(true);
    try {
      const body = {
        EUserName: String(username).trim(),
        UserPassword: String(password),
      };

      const { data } = await axiosConfig.post('/login', body);
      const access_token = data?.access_token;
      const token_type = data?.token_type || 'Bearer';

      if (!access_token) {
        throw new Error('ไม่พบ access_token ในการตอบกลับ');
      }

      dispatch(setAccount({ token: access_token, token_type }));
      localStorage.setItem('token', access_token);
      localStorage.setItem('token_type', token_type);

      // ✅ ดึง profile
      const resp = await axiosConfig.get('/getprofile');
      const profile = resp?.data?.data;
      const role = profile?.Role;

      // ==========================================================
      // ✅ [เพิ่มส่วนนี้] ส่งข้อมูลไปบันทึกใน Workflow User (ถ้าไม่มี)
      // ==========================================================
      try {
        // ⚠️ เช็ค Key ขวามือ (profile.xxxx) ให้ตรงกับสิ่งที่ API /getprofile ส่งกลับมาจริง
        const payload = {
          UserID: profile?.UserID,
          TUserName: profile?.TUserName || profile?.TUserName,
          EUserName: profile?.EUserName || profile?.EUserName,
          EmailName: profile?.Email || profile?.EmailName,
          Position: profile?.Position || profile?.Position,
        };

        await axiosConfig.post('/create-user-inflow', payload);
        console.log('✅ Sync User to Workflow DB Success');
      } catch (errSync) {
        // ถ้าบันทึกไม่สำเร็จ ให้ Login ต่อได้ตามปกติ แค่ log error ไว้
        console.error('⚠️ Sync User Error:', errSync);
      }
      // ==========================================================

      // ✅ หน่วงเวลาไว้ 1 นาที (60000 ms)
      setTimeout(() => {
        if (role === 'approver') {
          navigate('/approve', { replace: true });
        } else {
          navigate('/homepage', { replace: true });
        }
      }, 1500);
    } catch (err) {
      console.error('🔴 Login error:', err);
      toast({
        title: 'เข้าสู่ระบบล้มเหลว',
        description:
          err?.response?.data?.message || 'กรุณาตรวจสอบชื่อผู้ใช้หรือรหัสผ่าน',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      setIsLoad(false);
    }
  };

  return (
    <>
      {isLoad && <Spinload />}
      <Flex minH="100vh" align="center" justify="center" bg={bgColor} p={4}>
        <Container maxW="5xl" p={0}>
          <Flex
            direction={{ base: 'column', md: 'row' }}
            bg={cardBg}
            borderRadius="xl"
            overflow="hidden"
            boxShadow="2xl"
          >
            {/* Left Panel - Brand */}
            <Flex
              flex={1}
              backgroundImage="url('/Ememof.png')"
              backgroundSize="cover"
              backgroundPosition="center"
              backgroundRepeat="no-repeat"
              align="center"
              justify="center"
              p={8}
              minH={{ base: '200px', md: '500px' }}
            >
              <Box>
                <Box
                  display={'flex'}
                  justifyContent={'center'}
                  alignItems={'center'}
                >
                  <Box
                    w="110px"
                    h="110px"
                    borderRadius="full"
                    bg="white"
                    display={'flex'}
                    justifyContent={'center'}
                    alignItems={'center'}
                  >
                    <Box>
                      <img src="./eee.png" alt="" width={'80px'} />
                    </Box>
                  </Box>
                </Box>
                <Box color={'#FFF'} fontWeight={'bold'} mt={2}>
                  ESG Paperless Workflow
                </Box>
              </Box>
              <br />
            </Flex>

            {/* Right Panel - Login Form */}
            <Flex
              flex={1}
              align="center"
              justify="center"
              p={{ base: 6, md: 12 }}
            >
              <Box w="full" maxW="400px">
                <VStack spacing={6} align="stretch">
                  <Heading size="xl" mb={2}>
                    Login E-Memo
                  </Heading>

                  <form onSubmit={handleLogin}>
                    <VStack spacing={4} align="stretch">
                      <FormControl>
                        <FormLabel>User</FormLabel>
                        <InputGroup>
                          <InputLeftElement pointerEvents="none">
                            <Box as={FaUser} color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type="text"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            placeholder="Enter username"
                            bg="blue.50"
                            border="none"
                            _hover={{ bg: 'blue.100' }}
                            _focus={{ bg: 'blue.100', boxShadow: 'none' }}
                          />
                        </InputGroup>
                      </FormControl>

                      <FormControl>
                        <FormLabel>Password</FormLabel>
                        <InputGroup>
                          <InputLeftElement pointerEvents="none">
                            <LockIcon color="gray.400" />
                          </InputLeftElement>
                          <Input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter password"
                            bg="blue.50"
                            border="none"
                            _hover={{ bg: 'blue.100' }}
                            _focus={{ bg: 'blue.100', boxShadow: 'none' }}
                          />
                          <InputRightElement>
                            <IconButton
                              aria-label={
                                showPassword ? 'Hide password' : 'Show password'
                              }
                              icon={
                                showPassword ? <ViewOffIcon /> : <ViewIcon />
                              }
                              onClick={() => setShowPassword(!showPassword)}
                              variant="ghost"
                              size="sm"
                            />
                          </InputRightElement>
                        </InputGroup>
                      </FormControl>

                      <Button
                        type="submit"
                        w="full"
                        bg={brandColor}
                        // bg={'#103533'}
                        color="white"
                        size="lg"
                        _hover={{ bg: '#365a56' }}
                        _active={{ bg: '#2d4a47' }}
                        mt={2}
                        isLoading={isLoad}
                        loadingText="กำลังเข้าสู่ระบบ"
                      >
                        Log In
                      </Button>
                    </VStack>
                  </form>
                </VStack>
              </Box>
            </Flex>
          </Flex>
        </Container>
      </Flex>
    </>
  );
}
