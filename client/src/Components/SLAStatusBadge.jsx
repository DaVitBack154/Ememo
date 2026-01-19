import React, { useState, useEffect } from 'react';
import { Badge, Icon, Text, Tooltip, Flex } from '@chakra-ui/react';
import {
  IoTimeOutline,
  IoWarningOutline,
  IoAlertCircleOutline,
} from 'react-icons/io5';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import duration from 'dayjs/plugin/duration';

// Load Plugins
dayjs.extend(utc);
dayjs.extend(duration);

const SLAStatusBadge = ({ dueDate }) => {
  // 1. Hooks เวลาปัจจุบัน (Update ทุก 1 วินาที)
  const [now, setNow] = useState(dayjs());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(dayjs());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (!dueDate) return <Badge colorScheme="gray">No SLA</Badge>;

  // 2. Helper นับ Working Days (ข้ามเสาร์-อาทิตย์)
  const countWorkingDays = (fromDate, toDate) => {
    const startDay = fromDate.startOf('day');
    const endDay = toDate.startOf('day');
    const totalCalendarDays = endDay.diff(startDay, 'day');

    // ถ้าวันเดียวกันหรือเกินกำหนด
    if (totalCalendarDays <= 0) {
      // นับวันทำการที่เกิน (ติดลบ)
      let count = 0;
      for (let i = 0; i < Math.abs(totalCalendarDays) && i < 365; i++) {
        const checkDay = startDay.subtract(i + 1, 'day');
        const dayOfWeek = checkDay.day();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          count--;
        }
      }
      return count;
    }

    // นับวันทำการจาก now ถึง dueDate
    let count = 0;
    for (let i = 1; i <= totalCalendarDays && i < 365; i++) {
      const checkDay = startDay.add(i, 'day');
      const dayOfWeek = checkDay.day();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count++;
      }
    }
    return count;
  };

  // 3. คำนวณความต่าง
  const end = dayjs.utc(dueDate);
  const diffMs = end.diff(dayjs.utc(now));
  const absDuration = dayjs.duration(Math.abs(diffMs));

  // นับ Working Days แทน Calendar Days
  const workingDays = countWorkingDays(dayjs.utc(now), end);
  const absWorkingDays = Math.abs(workingDays);

  // ดึงค่าเวลาที่เหลือในวัน
  const hours = absDuration.hours();
  const minutes = absDuration.minutes();
  const seconds = absDuration.seconds();
  const totalHours = absDuration.asHours();

  // 4. จัด Format ข้อความ
  const pad = (n) => String(n).padStart(2, '0');
  const timeClock = `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
  const dayText = absWorkingDays > 0 ? `${absWorkingDays} วัน` : '';

  // 5. Logic สีและข้อความ
  let colorScheme = 'green';
  let icon = IoTimeOutline;
  let prefix = 'เหลือ';
  let label = '';
  // Format วันที่สำหรับ Tooltip (แปลงเป็น Local time ให้ user อ่านรู้เรื่อง)
  const localEndDateStr = end.local().format('DD/MM/BB HH:mm');

  if (diffMs < 0) {
    // 🔴 เกินกำหนด
    colorScheme = 'red';
    icon = IoAlertCircleOutline;
    prefix = 'เกิน';
    label = `งานล่าช้ากว่ากำหนด (ครบกำหนดเมื่อ ${localEndDateStr})`;
  } else if (totalHours < 4) {
    // 🟠 ด่วนมาก (< 4 ชม.)
    colorScheme = 'red';
    icon = IoWarningOutline;
    prefix = 'เหลือ';
    label = 'ด่วนมาก! ใกล้หมดเวลาแล้ว';
  } else if (totalHours < 24) {
    // 🟡 ด่วน (< 24 ชม.)
    colorScheme = 'orange';
    icon = IoWarningOutline;
    prefix = 'เหลือ';
    label = 'ครบกำหนดภายในวันนี้';
  } else {
    // 🟢 ปกติ
    colorScheme = 'green';
    icon = IoTimeOutline;
    prefix = 'เหลือ';
    label = `ครบกำหนด: ${localEndDateStr} น.`;
  }

  return (
    <Tooltip label={label} hasArrow bg="gray.700" color="white" placement="top">
      <Badge
        colorScheme={colorScheme}
        variant="subtle"
        borderRadius="full"
        px={3}
        py={1}
        display="flex"
        alignItems="center"
        justifyContent="center"
        width="fit-content"
        minW="140px"
        cursor="help"
        boxShadow="sm"
        transition="all 0.3s"
      >
        <Icon as={icon} mr={2} boxSize={4} />

        <Flex alignItems="baseline">
          {/* ส่วนวัน (เช่น "เหลือ 1 วัน") */}
          <Text fontSize="sm" fontWeight="bold" mr={1}>
            {prefix} {dayText}
          </Text>

          {/* ส่วนเวลา (เช่น "03:15:20") */}
          <Text
            fontSize="12px"
            fontWeight="medium"
            fontFamily="monospace"
            letterSpacing="0.5px"
            opacity={0.9}
          >
            {timeClock}
          </Text>
        </Flex>
      </Badge>
    </Tooltip>
  );
};

export default SLAStatusBadge;
