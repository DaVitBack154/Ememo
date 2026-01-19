import { useRef, useState } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import { Box } from '@chakra-ui/react';

export default function Onlineword12({ value, onChange, onPageChange }) {
  const editorRef = useRef(null);
  const [page, setPage] = useState(1);
  const [initialContent] = useState(value);

  // ===== Config (ต้องเท่ากับ Preview_Freefrom เป๊ะๆ) =====
  const mmToPx = (mm) => (mm * 96) / 25.4;
  const A4_HEIGHT_PX = mmToPx(297);

  // ✅ ปรับค่าใหม่ตามภาพจริง
  const MARGIN_MM = 20;
  const HEADER_MM = 50;
  const FOOTER_MM = 40;

  // ===== Check Height Logic =====
  const checkHeight = () => {
    const iframe = document.querySelector('.tox-edit-area iframe');
    if (!iframe) return;
    const body = iframe.contentDocument?.body;
    if (!body) return;

    const contentHeight = body.scrollHeight;

    // ✅ FIX: ลบ 5px เพื่อแก้ปัญหา Sub-pixel rounding ที่ทำให้ min-height 297mm กลายเป็นหน้า 2
    const adjustedHeight = contentHeight - 5;

    let totalPages = Math.ceil(adjustedHeight / A4_HEIGHT_PX);

    // บังคับว่าอย่างน้อยต้องมี 1 หน้า
    if (totalPages < 1) totalPages = 1;

    setPage(totalPages);
    if (onPageChange) onPageChange(totalPages);
  };

  return (
    <Box position="relative" w="100%">
      {/* Sticky Badge */}
      <Box
        position="sticky"
        top="80px"
        zIndex={20}
        left="0"
        mb="-50px"
        pl="16px"
        pointerEvents="none"
      >
        <Box
          display="inline-block"
          bg="blackAlpha.700"
          color="white"
          px={4}
          py={1}
          borderRadius="full"
          fontSize="sm"
          fontWeight="bold"
          boxShadow="md"
          backdropFilter="blur(4px)"
        >
          หน้าที่ {page}
        </Box>
      </Box>

      {/* Editor */}
      <Editor
        tinymceScriptSrc="/tinymce/tinymce.min.js"
        onInit={(_, ed) => (editorRef.current = ed)}
        initialValue={initialContent}
        onEditorChange={(content) => {
          checkHeight();
          if (onChange) onChange(content);
        }}
        init={{
          license_key: 'gpl',
          height: 1000,
          menubar: 'file edit view insert format table help',
          plugins: 'table lists link directionality pagebreak nonbreaking',
          nonbreaking_force_tab: true,
          toolbar:
            'undo redo | blocks | bold italic underline | alignleft aligncenter alignright alignjustify | bullist numlist | link table pagebreak | outdent indent | ltr rtl',

          content_style: `
            @import url('https://fonts.googleapis.com/css2?family=Sarabun:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400;1,700&display=swap');
            html {
              background: #eeeeee;
              padding: 20px;
              padding-top: 40px; 
              overflow-y: scroll; 
            }
            body {
              background-color: #fff;
              font-family: "Sarabun", "TH Sarabun New", Tahoma, Arial, sans-serif;
              font-size: 14pt;
              line-height: 1.4;
              
              width: 210mm;
              /* min-height จะทำให้ body สูงอย่างน้อย 297mm เสมอ */
              min-height: 297mm; 
              
              margin: 0 auto; 
              
              /* Padding Config */
              padding-top: calc(${MARGIN_MM + HEADER_MM}mm + 10px); 
              padding-bottom: calc(${MARGIN_MM + FOOTER_MM}mm);
              padding-left: ${MARGIN_MM}mm;
              padding-right: ${MARGIN_MM}mm;
              
              box-shadow: 0 0 10px rgba(0,0,0,0.2);
              box-sizing: border-box;
              
              text-align: left;
              text-justify: inter-cluster;
              
              /* Visual guides */
              background-image: 
                linear-gradient(to bottom, #f8f9fa 0px, #f8f9fa calc(${
                  MARGIN_MM + HEADER_MM
                }mm), transparent calc(${MARGIN_MM + HEADER_MM}mm)),
                
                linear-gradient(to bottom, transparent 0%, transparent calc(297mm - ${
                  MARGIN_MM + FOOTER_MM
                }mm), #f8f9fa calc(297mm - ${
            MARGIN_MM + FOOTER_MM
          }mm), #f8f9fa calc(297mm - 1px), #ff0000 297mm);

              background-size: 100% 297mm;    
              background-repeat: repeat-y;      
            }
            p { margin: 0; padding: 0; margin-bottom: 0px; }
            table { border-collapse: collapse; width: 100%; }
            td, th { border: 1px solid #000; padding: 6px; }
          `,
        }}
      />
    </Box>
  );
}
