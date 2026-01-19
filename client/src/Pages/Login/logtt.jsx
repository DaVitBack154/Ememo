import React, { useState } from 'react';
import {
  Flex,
  Box,
  Heading,
  Text,
  Input,
  Button,
  Stack,
  InputGroup,
  InputLeftElement,
  InputRightElement,
  IconButton,
  FormControl,
  FormLabel,
  useBreakpointValue,
} from '@chakra-ui/react';
import { FaUserAlt, FaLock } from 'react-icons/fa';
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';

// กำหนดสีหลักจากภาพอ้างอิง (Deep Teal Color)
const brandColor = '#3A6B63';
const brandHoverColor = '#2e5750'; // สีที่เข้มขึ้นเล็กน้อยสำหรับ Hover state

export default function ModernStyledLogin() {
  const [showPassword, setShowPassword] = useState(false);
  const handleShowClick = () => setShowPassword(!showPassword);

  // ปรับขนาด Padding/ Margin ตามขนาดหน้าจอ
  const formPadding = useBreakpointValue({ base: 6, md: 10 });
  const cardRounding = useBreakpointValue({ base: 'lg', md: '2xl' });

  return (
    <Flex minH="100vh" direction={{ base: 'column', md: 'row' }} bg="gray.50">
      {/* --- ส่วนซ้าย: Branding Banner (สีเขียวเข้มตามภาพอ้างอิง) --- */}
      <Flex
        flex={1}
        bg={brandColor}
        justify="center"
        align="center"
        direction="column"
        color="white"
        p={10}
        display={{ base: 'none', md: 'flex' }} // ซ่อนบนมือถือเพื่อให้ดูสะอาดตา
      >
        <Box
          bg="white"
          color={'red'}
          borderRadius="full"
          w="100px"
          h="100px"
          display="flex"
          alignItems="center"
          justifyContent="center"
          mb={6}
          boxShadow="lg"
        >
          <Text fontSize="5xl" fontWeight="bold">
            E
          </Text>
        </Box>
        <Heading fontSize="2xl" fontWeight="semibold" letterSpacing="wide">
          ESG. E-Sign. Paperless Workflow
        </Heading>
        <Text mt={4} opacity={0.8} maxW="md" textAlign="center">
          Welcome back! Log in to manage your documents securely and
          efficiently.
        </Text>
      </Flex>

      {/* --- ส่วนขวา: Login Form Area --- */}
      <Flex flex={1} align="center" justify="center" p={4}>
        <Box
          bg="white"
          p={formPadding}
          borderRadius={cardRounding}
          boxShadow="xl"
          w="full"
          maxW="500px"
          border="1px solid"
          borderColor="gray.100"
        >
          <Stack spacing={6}>
            <Stack spacing={2} textAlign="center">
              {/* Logo สำหรับหน้าจอมือถือ (ที่ส่วนซ้ายถูกซ่อน) */}
              <Box
                display={{ base: 'flex', md: 'none' }}
                justifyContent="center"
              >
                <Box
                  bg={brandColor}
                  color="white"
                  borderRadius="full"
                  w="60px"
                  h="60px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                >
                  <Text fontSize="2xl" fontWeight="bold">
                    E
                  </Text>
                </Box>
              </Box>
              <Heading fontSize={'3xl'} color="gray.800">
                Login E-Memo
              </Heading>
              <Text fontSize={'md'} color={'gray.600'}>
                Enter your credentials to continue.
              </Text>
            </Stack>

            <Stack spacing={4}>
              <FormControl id="user">
                <FormLabel color="gray.700">User</FormLabel>
                <InputGroup size="lg">
                  <InputLeftElement pointerEvents="none">
                    <FaUserAlt color="#A0AEC0" /> {/* สีไอคอนเทาๆ */}
                  </InputLeftElement>
                  {/* Input Style แบบ Filled สีฟ้าอ่อนตามภาพอ้างอิง */}
                  <Input
                    type="text"
                    placeholder="Enter your username"
                    variant="filled"
                    bg="blue.50" // ใช้สีพื้นหลังโทนฟ้าอ่อนๆ แบบในภาพ
                    _hover={{ bg: 'blue.100' }}
                    _focus={{ bg: 'white', borderColor: brandColor }}
                    borderRadius="md"
                  />
                </InputGroup>
              </FormControl>

              <FormControl id="password">
                <FormLabel color="gray.700">Password</FormLabel>
                <InputGroup size="lg">
                  <InputLeftElement pointerEvents="none">
                    <FaLock color="#A0AEC0" />
                  </InputLeftElement>
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    variant="filled"
                    bg="blue.50" // ใช้สีพื้นหลังโทนฟ้าอ่อนๆ แบบในภาพ
                    _hover={{ bg: 'blue.100' }}
                    _focus={{ bg: 'white', borderColor: brandColor }}
                    borderRadius="md"
                  />
                  <InputRightElement h="full">
                    <IconButton
                      variant="ghost"
                      onClick={handleShowClick}
                      icon={showPassword ? <ViewOffIcon /> : <ViewIcon />}
                      aria-label="Toggle Password Visibility"
                      color="gray.500"
                    />
                  </InputRightElement>
                </InputGroup>
              </FormControl>

              <Button
                size="lg"
                bg={brandColor} // ใช้สีเขียวเข้ม
                color={'white'}
                fontSize={'md'}
                fontWeight={'bold'}
                mt={4}
                _hover={{
                  bg: brandHoverColor,
                  boxShadow: 'md',
                }}
                _active={{
                  bg: brandHoverColor,
                  transform: 'scale(0.98)',
                }}
              >
                Log In
              </Button>
            </Stack>
          </Stack>
        </Box>
      </Flex>
    </Flex>
  );
}
