import { useRef, useState, useEffect, useCallback } from 'react';
import { Editor } from '@tinymce/tinymce-react';
import { Box } from '@chakra-ui/react';

export default function Onlineword({ value, onChange, onPageChange }) {
  const editorRef = useRef(null);
  const [page, setPage] = useState(1);
  const [initialContent] = useState(value);
  const observerRef = useRef(null);
  const checkTimeoutRef = useRef(null);

  // ===== Config =====
  const mmToPx = (mm) => (mm * 96) / 25.4;
  const A4_HEIGHT_PX = mmToPx(297);

  // ✅ ปรับระยะขอบเป็น 25mm (ต้องเท่ากับ Editor)
  const MARGIN_MM = 20;
  const HEADER_MM = 56;
  const FOOTER_MM = 46;

  // ✅ Debounced checkHeight สำหรับ performance
  const checkHeight = useCallback(() => {
    const iframe = document.querySelector('.tox-edit-area iframe');
    if (!iframe) return;
    const body = iframe.contentDocument?.body;
    if (!body) return;

    // ✅ รอให้ DOM update เสร็จก่อนคำนวณ
    requestAnimationFrame(() => {
      // ✅ หาตำแหน่งล่างสุดของเนื้อหาจริงๆ
      let maxBottom = 0;
      const children = body.children;

      // วนหา element ลูกทั้งหมดเพื่อหาตำแหน่งล่างสุด
      for (let i = 0; i < children.length; i++) {
        const child = children[i];
        // ตำแหน่ง bottom ของแต่ละ element
        const childBottom = child.offsetTop + child.offsetHeight;
        if (childBottom > maxBottom) {
          maxBottom = childBottom;
        }
      }

      // ✅ คำนวณจำนวนหน้า
      // หาร maxBottom ด้วยความสูง A4 โดยตรง (297mm = 1 หน้า)
      // เพราะ background-size repeat ทุกๆ 297mm
      let totalPages = Math.ceil(maxBottom / A4_HEIGHT_PX);
      if (totalPages < 1) totalPages = 1;

      setPage(totalPages);
      if (onPageChange) onPageChange(totalPages);
    });
  }, [onPageChange, A4_HEIGHT_PX]);

  // ✅ Debounced version เพื่อไม่ให้ทำงานบ่อยเกินไป
  const debouncedCheckHeight = useCallback(() => {
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }
    checkTimeoutRef.current = setTimeout(() => {
      checkHeight();
    }, 100);
  }, [checkHeight]);

  // ✅ Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (checkTimeoutRef.current) {
        clearTimeout(checkTimeoutRef.current);
      }
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  // ✅ Setup MutationObserver เมื่อ editor พร้อม
  const setupObserver = useCallback(() => {
    const iframe = document.querySelector('.tox-edit-area iframe');
    if (!iframe) return;
    const body = iframe.contentDocument?.body;
    if (!body) return;

    // Disconnect observer เก่า (ถ้ามี)
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    // สร้าง MutationObserver ใหม่
    observerRef.current = new MutationObserver(() => {
      debouncedCheckHeight();
    });

    // สังเกตการเปลี่ยนแปลงทุกอย่างใน body
    observerRef.current.observe(body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
  }, [debouncedCheckHeight]);

  return (
    <Box position="relative" w="100%">
      {/* Sticky Badge (เหมือนเดิม) */}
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
        onInit={(_, ed) => {
          editorRef.current = ed;
          // ✅ Setup observer หลัง editor โหลดเสร็จ
          setTimeout(() => {
            setupObserver();
            checkHeight();
          }, 500);

          // ✅ ตรวจจับ paste event
          ed.on('paste', () => {
            setTimeout(() => {
              debouncedCheckHeight();
            }, 200);
          });

          // ✅ ตรวจจับ SetContent (เมื่อ set content ใหม่)
          ed.on('SetContent', () => {
            setTimeout(() => {
              debouncedCheckHeight();
            }, 200);
          });
        }}
        initialValue={initialContent}
        onEditorChange={(content) => {
          debouncedCheckHeight();
          if (onChange) onChange(content);
        }}
        init={{
          license_key: 'gpl',
          height: 1000,
          menubar: 'file edit view insert format table help',
          plugins: 'table lists link directionality pagebreak nonbreaking',
          nonbreaking_force_tab: true,
          // ✅ เพิ่ม fontsize แต่ไม่มี fontfamily (ล็อค font)
          toolbar:
            'undo redo | blocks fontsize | bold italic underline | alignleft aligncenter alignright alignjustify | bullist numlist | link table pagebreak | outdent indent | ltr rtl',
          // ✅ ตัวเลือกขนาด font
          font_size_formats:
            '8pt 9pt 10pt 11pt 12pt 14pt 16pt 18pt 20pt 24pt 28pt 32pt 36pt 48pt 72pt',
          // ✅ บังคับใช้ font Sarabun เสมอ และลบ font ที่ paste มา
          paste_preprocess: (plugin, args) => {
            // ลบ font-family ที่ paste เข้ามา ให้ใช้ default font
            args.content = args.content.replace(
              /font-family\s*:\s*[^;"']*(;|")/gi,
              '$1'
            );
          },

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
              font-size: 11pt; 
              line-height: 1.4;
              
              width: 210mm;
              min-height: 297mm;
              
              margin: 0 auto; 
              
              /* ✅ 3. คำนวณ Padding ใหม่ */
              /* ใช้สูตรเดิม แต่เมื่อ MARGIN_MM เพิ่มขึ้น เนื้อหาจะถูกบีบเข้ามาเอง */
              padding-top: calc(${MARGIN_MM + HEADER_MM}mm + 10px); 
              padding-bottom: calc(${MARGIN_MM + FOOTER_MM}mm);
              
              /* ระยะห่างซ้ายขวา */
              padding-left: ${MARGIN_MM}mm;
              padding-right: ${MARGIN_MM}mm;
              
              box-shadow: 0 0 10px rgba(0,0,0,0.2);
              box-sizing: border-box;
              
              text-align: left;
              text-justify: inter-cluster;
              
              /* Visual guides (แถบสีเทาแสดง Header/Footer) */
              background-image: 
                linear-gradient(to bottom, #c6c5c5 0px, #c6c5c5 calc(${
                  MARGIN_MM + HEADER_MM
                }mm), transparent calc(${MARGIN_MM + HEADER_MM}mm)),
                linear-gradient(to bottom, transparent 0%, transparent calc(297mm - ${
                  MARGIN_MM + FOOTER_MM
                }mm), #c6c5c5 calc(297mm - ${
            MARGIN_MM + FOOTER_MM
          }mm), #c6c5c5 calc(297mm - 1px), #ff0000 297mm);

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
