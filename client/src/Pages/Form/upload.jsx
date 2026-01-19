// import React from 'react';
// import { Box, Button, Text, Flex, Icon, IconButton } from '@chakra-ui/react';
// import { Upload } from 'antd';
// import {
//   MdUpload,
//   MdPictureAsPdf,
//   MdInsertDriveFile,
//   MdClose,
// } from 'react-icons/md';
// import { LuUpload } from 'react-icons/lu';

// const UploadImageBox = ({
//   label,
//   fieldKey,
//   uploadFiles,
//   setUploadFiles,
//   accept = 'image/*,.pdf',
//   maxCount,
// }) => {
//   const files = uploadFiles[fieldKey] || [];

//   const removeFile = (file) => {
//     setUploadFiles((prev) => ({
//       ...prev,
//       [fieldKey]: (prev[fieldKey] || []).filter((f) => f.uid !== file.uid),
//     }));
//   };

//   const uploadProps = {
//     multiple: true,
//     accept,
//     maxCount,
//     fileList: files,
//     beforeUpload: (file) => {
//       setUploadFiles((prev) => ({
//         ...prev,
//         [fieldKey]: [...(prev[fieldKey] || []), file],
//       }));
//       return false;
//     },
//     onRemove: (file) => {
//       removeFile(file);
//     },
//     showUploadList: false, // เรา render preview เอง
//   };

//   const getRawFile = (f) => f.originFileObj ?? f;

//   const isPdfFile = (raw) => {
//     const name = (raw?.name || '').toLowerCase();
//     const type = (raw?.type || '').toLowerCase();
//     return type.includes('pdf') || name.endsWith('.pdf');
//   };

//   //   const getPreviewUrl = (raw) => {
//   //     if (raw.thumbUrl) return raw.thumbUrl;
//   //     if (typeof window === 'undefined') return '';
//   //     try {
//   //       return URL.createObjectURL(raw);
//   //     } catch {
//   //       return '';
//   //     }
//   //   };
//   const getPreviewUrl = (raw) => {
//     // ✅ เคสไฟล์เก่าที่เรา set url มาแล้วจาก useEffect
//     if (raw?.url) return raw.url;

//     // เคส antd ใส่ thumbUrl มาให้ตอนอัปโหลดใหม่
//     if (raw?.thumbUrl) return raw.thumbUrl;

//     if (typeof window === 'undefined') return '';

//     try {
//       if (raw instanceof File || raw instanceof Blob) {
//         return URL.createObjectURL(raw);
//       }
//       return '';
//     } catch {
//       return '';
//     }
//   };

//   return (
//     <Box mb={2}>
//       {/* กล่อง upload (ทั้งกล่องคลิกได้) */}
//       <Box>
//         <Upload {...uploadProps} style={{ width: '100%', display: 'block' }}>
//           <Box
//             border="1px solid"
//             borderColor="gray.200"
//             bg="white"
//             rounded="lg"
//             p={1}
//             transition="0.2s"
//             _hover={{
//               boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
//               borderColor: 'gray.300',
//             }}
//             cursor="pointer"
//             w="100%"
//           >
//             <Flex justify="space-between" align="center">
//               {/* <Text fontSize="md" fontWeight="600" color="gray.700">
//                 {label}
//               </Text> */}

//               <Flex align="center">
//                 <Button
//                   size="sm"
//                   h="42px"
//                   w="42px"
//                   bg="#EEF2FF"
//                   rounded="md"
//                   _hover={{ bg: '#E0E7FF' }}
//                   display="flex"
//                   justifyContent="center"
//                   alignItems="center"
//                   pointerEvents="none" // click ส่งให้ Upload
//                 >
//                   <LuUpload size={20} color="#6366F1" />
//                 </Button>
//                 <Box ml={2}>{label}</Box>
//               </Flex>
//               <Box>
//                 <Text mr={3} fontSize="sm" color="gray.600">
//                   เลือกรูป/ไฟล์
//                 </Text>
//               </Box>
//             </Flex>
//           </Box>
//         </Upload>
//       </Box>

//       {/* PREVIEW ใต้กล่อง */}
//       {files.length > 0 && (
//         <Box mt={2} pl={1}>
//           <Flex wrap="wrap" gap={3}>
//             {files.map((file) => {
//               const raw = getRawFile(file);
//               const isPdf = isPdfFile(raw);

//               if (isPdf) {
//                 // 🔹 PREVIEW PDF: ไอคอน + ชื่อ + ปุ่มลบ
//                 return (
//                   <Flex
//                     key={file.uid}
//                     align="center"
//                     px={2}
//                     py={1}
//                     border="1px solid"
//                     borderColor="gray.200"
//                     rounded="md"
//                     bg="gray.50"
//                     maxW="260px"
//                   >
//                     <Icon
//                       as={MdPictureAsPdf}
//                       boxSize={5}
//                       color="red.400"
//                       mr={2}
//                     />
//                     <Text fontSize="xs" noOfLines={1} flex="1">
//                       {raw?.name || 'ไฟล์ PDF'}
//                     </Text>
//                     <IconButton
//                       aria-label="remove"
//                       icon={<MdClose />}
//                       size="xs"
//                       variant="ghost"
//                       color="gray.500"
//                       onClick={() => removeFile(file)}
//                     />
//                   </Flex>
//                 );
//               }

//               // 🔹 PREVIEW รูป: thumbnail + ปุ่มลบมุมขวาบน
//               const url = getPreviewUrl(raw);
//               return (
//                 <Box
//                   key={file.uid}
//                   position="relative"
//                   w="64px"
//                   h="64px"
//                   borderRadius="md"
//                   overflow="hidden"
//                   border="1px solid"
//                   borderColor="gray.200"
//                   bg="gray.50"
//                 >
//                   {url ? (
//                     <img
//                       src={url}
//                       alt={raw?.name || 'preview'}
//                       style={{
//                         width: '100%',
//                         height: '100%',
//                         objectFit: 'cover',
//                       }}
//                     />
//                   ) : (
//                     <Flex
//                       w="100%"
//                       h="100%"
//                       align="center"
//                       justify="center"
//                       direction="column"
//                       color="gray.400"
//                       fontSize="10px"
//                     >
//                       <MdInsertDriveFile size={18} />
//                       <Text mt={1}>no preview</Text>
//                     </Flex>
//                   )}

//                   <IconButton
//                     aria-label="remove"
//                     icon={<MdClose size={14} />}
//                     size="xs"
//                     variant="solid"
//                     colorScheme="blackAlpha"
//                     position="absolute"
//                     top="2px"
//                     right="2px"
//                     borderRadius="full"
//                     onClick={() => removeFile(file)}
//                   />
//                 </Box>
//               );
//             })}
//           </Flex>
//         </Box>
//       )}
//     </Box>
//   );
// };

// export default UploadImageBox;
// UploadImageBox.jsx
import React from 'react';
import { Box, Button, Text, Flex, Icon, IconButton } from '@chakra-ui/react';
import { Upload } from 'antd';
import { MdPictureAsPdf, MdInsertDriveFile, MdClose } from 'react-icons/md';
import { LuUpload } from 'react-icons/lu';

const UploadImageBox = ({
  label,
  fieldKey,
  uploadFiles,
  setUploadFiles,
  onRemoveExisting, // 👈 callback เวลาไฟล์เก่าถูกลบ
  accept = 'image/*,.pdf',
  maxCount,
}) => {
  const files = uploadFiles[fieldKey] || [];

  const removeFile = (file) => {
    // ลบออกจาก state uploadFiles ช่องนี้ก่อน
    setUploadFiles((prev) => ({
      ...prev,
      [fieldKey]: (prev[fieldKey] || []).filter((f) => f.uid !== file.uid),
    }));

    // ถ้าเป็นไฟล์เก่าที่มาจาก backend → ยิง callback ไปบอก parent
    if (file.isExisting && file.attachmentId && onRemoveExisting) {
      onRemoveExisting(file.attachmentId);
    }
  };

  const uploadProps = {
    multiple: true,
    accept,
    maxCount,
    fileList: files,
    beforeUpload: (file) => {
      setUploadFiles((prev) => ({
        ...prev,
        [fieldKey]: [...(prev[fieldKey] || []), file],
      }));
      return false;
    },
    onRemove: (file) => {
      removeFile(file);
    },
    showUploadList: false, // เรา render preview เอง
  };

  const getRawFile = (f) => f.originFileObj ?? f;

  const isPdfFile = (raw) => {
    const name = (raw?.name || '').toLowerCase();
    const type = (raw?.type || '').toLowerCase();
    return type.includes('pdf') || name.endsWith('.pdf');
  };

  const getPreviewUrl = (raw) => {
    if (raw?.url) return raw.url;
    if (raw?.thumbUrl) return raw.thumbUrl;

    if (typeof window === 'undefined') return '';

    try {
      if (raw instanceof File || raw instanceof Blob) {
        return URL.createObjectURL(raw);
      }
      return '';
    } catch {
      return '';
    }
  };

  return (
    <Box mb={2}>
      {/* กล่อง upload (ทั้งกล่องคลิกได้) */}
      <Box>
        <Upload {...uploadProps} style={{ width: '100%', display: 'block' }}>
          <Box
            border="1px solid"
            borderColor="gray.200"
            bg="white"
            rounded="lg"
            p={1}
            transition="0.2s"
            _hover={{
              boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              borderColor: 'gray.300',
            }}
            cursor="pointer"
            w="100%"
          >
            <Flex justify="space-between" align="center">
              <Flex align="center">
                <Button
                  size="sm"
                  h="42px"
                  w="42px"
                  bg="#EEF2FF"
                  rounded="md"
                  _hover={{ bg: '#E0E7FF' }}
                  display="flex"
                  justifyContent="center"
                  alignItems="center"
                  pointerEvents="none" // click ส่งให้ Upload
                >
                  <LuUpload size={20} color="#6366F1" />
                </Button>
                <Box ml={2}>{label}</Box>
              </Flex>
              <Box>
                <Text mr={3} fontSize="sm" color="gray.600">
                  เลือกรูป/ไฟล์
                </Text>
              </Box>
            </Flex>
          </Box>
        </Upload>
      </Box>

      {/* PREVIEW ใต้กล่อง */}
      {files.length > 0 && (
        <Box mt={2} pl={1}>
          <Flex wrap="wrap" gap={3}>
            {files.map((file) => {
              const raw = getRawFile(file);
              const isPdf = isPdfFile(raw);

              if (isPdf) {
                // 🔹 PREVIEW PDF: ไอคอน + ชื่อ + ปุ่มลบ (คลิกแล้วเปิดแท็บใหม่)
                const href = getPreviewUrl(raw);
                return (
                  <Flex
                    key={file.uid}
                    align="center"
                    px={2}
                    py={1}
                    border="1px solid"
                    borderColor="gray.200"
                    rounded="md"
                    bg="gray.50"
                    maxW="260px"
                  >
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flex: 1,
                        }}
                      >
                        <Icon
                          as={MdPictureAsPdf}
                          boxSize={5}
                          color="red.400"
                          mr={2}
                        />
                        <Text
                          fontSize="xs"
                          noOfLines={1}
                          flex="1"
                          textDecoration="underline"
                          cursor="pointer"
                        >
                          {raw?.name || 'ไฟล์ PDF'}
                        </Text>
                      </a>
                    ) : (
                      <>
                        <Icon
                          as={MdPictureAsPdf}
                          boxSize={5}
                          color="red.400"
                          mr={2}
                        />
                        <Text fontSize="xs" noOfLines={1} flex="1">
                          {raw?.name || 'ไฟล์ PDF'}
                        </Text>
                      </>
                    )}

                    <IconButton
                      aria-label="remove"
                      icon={<MdClose />}
                      size="xs"
                      variant="ghost"
                      color="gray.500"
                      onClick={() => removeFile(file)}
                    />
                  </Flex>
                );
              }

              // 🔹 PREVIEW รูป: thumbnail + ปุ่มลบมุมขวาบน (คลิกแล้วเปิดแท็บใหม่)
              const url = getPreviewUrl(raw);
              return (
                <Box
                  key={file.uid}
                  position="relative"
                  w="64px"
                  h="64px"
                  borderRadius="md"
                  overflow="hidden"
                  border="1px solid"
                  borderColor="gray.200"
                  bg="gray.50"
                >
                  {url ? (
                    <a href={url} target="_blank" rel="noopener noreferrer">
                      <img
                        src={url}
                        alt={raw?.name || 'preview'}
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: 'cover',
                        }}
                      />
                    </a>
                  ) : (
                    <Flex
                      w="100%"
                      h="100%"
                      align="center"
                      justify="center"
                      direction="column"
                      color="gray.400"
                      fontSize="10px"
                    >
                      <MdInsertDriveFile size={18} />
                      <Text mt={1}>no preview</Text>
                    </Flex>
                  )}

                  <IconButton
                    aria-label="remove"
                    icon={<MdClose size={14} />}
                    size="xs"
                    variant="solid"
                    colorScheme="blackAlpha"
                    position="absolute"
                    top="2px"
                    right="2px"
                    borderRadius="full"
                    onClick={() => removeFile(file)}
                  />
                </Box>
              );
            })}
          </Flex>
        </Box>
      )}
    </Box>
  );
};

export default UploadImageBox;
