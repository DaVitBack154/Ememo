import { Box } from '@chakra-ui/react';
import { Button, message, Steps, Modal } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Form_memo from '../Pages/Form/Form_memo';
import Preview from '../Pages/Abount/preview';

const StepEmemo = () => {
  const navigate = useNavigate();
  const [current, setCurrent] = useState(0);

  // ✅ ใช้ message.useMessage()
  const [messageApi, contextHolder] = message.useMessage();

  const steps = [
    { title: 'Form E-Memo', content: <Form_memo /> },
    { title: 'Review E-Memo', content: <Preview /> },
    { title: 'Finish', content: 'กดปุ่ม Done เพื่อเสร็จสิ้น' },
  ];

  const items = steps.map((item) => ({ key: item.title, title: item.title }));
  const next = () => setCurrent((c) => c + 1);
  const prev = () => setCurrent((c) => c - 1);

  const handleDone = async () => {
    // 1) show toast แล้วค่อย redirect
    await messageApi.success({ content: 'บันทึกสำเร็จ', duration: 1.2 });
    navigate('/homepage', { replace: true });

    // 👉 ถ้าอยากใช้ Modal แทน toast:
    // Modal.success({
    //   title: 'บันทึกข้อมูลสำเร็จ',
    //   content: 'ระบบได้บันทึกข้อมูลเรียบร้อย',
    //   okText: 'กลับหน้าหลัก',
    //   onOk: () => navigate('/homepage', { replace: true }),
    // });
  };

  return (
    <Box bg="#FFF" p={3}>
      {/* ✅ ต้องมี contextHolder ติดไปด้วย */}
      {contextHolder}

      <Steps current={current} items={items} />
      <div style={{ marginTop: 24 }}>{steps[current].content}</div>

      <div style={{ marginTop: 24 }}>
        {current < steps.length - 1 && (
          <Button type="primary" onClick={next}>
            Next
          </Button>
        )}
        {current === steps.length - 1 && (
          <Button type="primary" onClick={handleDone}>
            Done
          </Button>
        )}
        {current > 0 && (
          <Button style={{ margin: '0 8px' }} onClick={prev}>
            Previous
          </Button>
        )}
      </div>
    </Box>
  );
};

export default StepEmemo;
