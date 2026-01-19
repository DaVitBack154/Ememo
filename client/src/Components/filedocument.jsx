import { Box, Spinner, VStack, Flex } from '@chakra-ui/react';
import { useEffect, useState } from 'react';
import axiosConfig from '../utils/axiosConfig';
import { message } from 'antd';

const FileDocument = ({ id }) => {
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState([]);

  useEffect(() => {
    if (!id) {
      message.error('ไม่มี id');
      return;
    }

    const fetchMemo = async () => {
      try {
        setLoading(true);
        const { data } = await axiosConfig.get(`/getmemo_id/${id}`);
        if (!data?.status) {
          message.error(data?.msg || 'ไม่พบข้อมูล Memo');
          return;
        }

        const memo = data.data;
        setAttachments(Array.isArray(memo.attachments) ? memo.attachments : []);
      } catch (err) {
        console.error(err);
        message.error(
          err?.response?.data?.msg || err.message || 'โหลดข้อมูลล้มเหลว'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMemo();
  }, [id]);

  return (
    <>
      {loading ? (
        <Spinner />
      ) : (
        <>
          <Box fontWeight="bold" mb={2}>
            ไฟล์แนบ
          </Box>

          <Box>
            {attachments?.length > 0 ? (
              <VStack spacing={3} w="100%">
                {attachments.map((item) => {
                  const fileUrl = `${
                    import.meta.env.VITE_REACT_APP_API
                  }/public${item.path}`;
                  return (
                    <Flex
                      key={item.id}
                      w="100%"
                      align="center"
                      justify="space-between"
                      p={2}
                      border="1px solid #E2E8F0"
                      rounded="md"
                      _hover={{ bg: '#F8FAFC' }}
                      bg="gray.50"
                    >
                      <Flex align="center" gap={3}>
                        <Box>
                          <img src="/iconpic.png" width="25px" alt="pdf" />
                        </Box>

                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontWeight: 500, fontSize: '13px' }}
                        >
                          {item.filename}
                        </a>
                      </Flex>
                    </Flex>
                  );
                })}
              </VStack>
            ) : null}
          </Box>
        </>
      )}
    </>
  );
};

export default FileDocument;
