import React, { useRef } from 'react';
import { Box, Button, Container, VStack, useToast } from '@chakra-ui/react';
import { Editor } from '@tinymce/tinymce-react';

const Free_from = () => {
  const editorRef = useRef(null);
  const toast = useToast();

  const handleSaveAndPreview = () => {
    if (editorRef.current) {
      const content = editorRef.current.getContent();

      // 1. บันทึกข้อมูลลง LocalStorage (ใช้ชื่อ key นี้เป็นหลัก)
      localStorage.setItem('memo_preview_data', content);

      toast({ title: 'บันทึกสำเร็จ', status: 'success', duration: 2000 });

      // 2. เปิดหน้า Preview (ตรวจสอบว่า path ใน Router ของคุณคือ /previewfree_from)
      setTimeout(() => window.open('/previewfree_from', '_blank'), 500);
    }
  };

  return (
    <Container maxW="container.xl" py={5}>
      <VStack spacing={5} align="stretch">
        <Box border="1px solid #ccc" borderRadius="md" overflow="hidden">
          <Editor
            apiKey="g2tecdj8526h4kbjc3j0wzhd7zl898egswew5m0e2nynt77s" // API Key ของคุณ
            onInit={(evt, editor) => (editorRef.current = editor)}
            initialValue="<p>พิมพ์เนื้อหาตรงนี้...</p>"
            init={{
              height: 600,
              menubar: true,
              plugins: [
                'advlist',
                'autolink',
                'lists',
                'link',
                'image',
                'charmap',
                'preview',
                'anchor',
                'searchreplace',
                'visualblocks',
                'code',
                'fullscreen',
                'insertdatetime',
                'media',
                'table',
                'help',
                'wordcount',
              ],
              toolbar:
                'undo redo | blocks | ' +
                'bold italic forecolor | alignleft aligncenter ' +
                'alignright alignjustify | bullist numlist outdent indent | ' +
                'table | removeformat | help',
              content_style: `
                @import url('https://fonts.googleapis.com/css2?family=Sarabun:wght@400;700&display=swap');
                body {
                  font-family: 'Sarabun', sans-serif;
                  font-size: 16pt;
                  line-height: 1.6;
                  color: black;
                }
              `,
            }}
          />
        </Box>

        <Button colorScheme="blue" size="lg" onClick={handleSaveAndPreview}>
          บันทึกและดูตัวอย่าง (Save & Preview)
        </Button>
      </VStack>
    </Container>
  );
};

export default Free_from;
