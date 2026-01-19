import React from 'react';
import { Button, Box } from '@chakra-ui/react';
import { keyframes } from '@emotion/react';

// Animation เดิม
const fly1 = keyframes`
  0% { transform: translateY(0.1em); }
  100% { transform: translateY(-0.1em); }
`;

const SendButton = ({
  onClick,
  isDisabled,
  bg = '#4169E1', // สามารถเปลี่ยน Default เป็นสีเขียว #115a5f ตามรูปได้ที่นี่
  icon,
  children,
  ...props
}) => {
  return (
    <Button
      onClick={onClick}
      isDisabled={isDisabled}
      bg={bg}
      color="white"
      size={'sm'}
      // ✅ จุดที่แก้: เปลี่ยนจาก 10px เป็นทรงมนด้านขวา ตัดมนนิดๆ ด้านซ้าย
      // ค่าเรียงตาม: บนซ้าย, บนขวา, ล่างขวา, ล่างซ้าย
      borderRadius="5px 50px 50px 5px"
      // -----------------------------------------------------

      overflow="hidden"
      transition="all 0.2s"
      // คง Animation เดิมไว้ทุกประการ
      sx={{
        '& span': {
          display: 'block',
          marginLeft: '0.3em',
          transition: 'all 0.3s ease-in-out',
        },
        '& svg': {
          display: 'block',
          transformOrigin: 'center center',
          transition: 'transform 0.3s ease-in-out',
        },
        '&:hover:not(:disabled)': {
          bg: bg,
          filter: 'brightness(0.9)',
          '& .svg-wrapper': {
            animation: `${fly1} 0.6s ease-in-out infinite alternate`,
          },
          '& svg': {
            // หมุนและขยายเหมือนเดิม
            transform: 'translateX(1.2em) rotate(45deg) scale(1.1)',
          },
          '& span': {
            // ข้อความวิ่งหนีเหมือนเดิม
            transform: 'translateX(5em)',
          },
        },
        '&:active': {
          transform: 'scale(0.95)',
        },
      }}
      _disabled={{
        bg: 'gray.200',
        cursor: 'not-allowed',
        opacity: 0.7,
        _hover: { bg: 'gray.200' },
      }}
      {...props}
    >
      <Box className="svg-wrapper-1">
        <Box className="svg-wrapper">{icon}</Box>
      </Box>

      <Box as="span">{children}</Box>
    </Button>
  );
};

export default SendButton;
