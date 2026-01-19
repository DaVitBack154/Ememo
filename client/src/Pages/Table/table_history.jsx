import {
  Box,
  Spinner,
  Flex,
  Text,
  Badge,
  Avatar as ChakraAvatar,
} from '@chakra-ui/react';
import { Steps, Timeline } from 'antd';
import {
  CheckCircleFilled,
  ClockCircleFilled,
  CloseCircleFilled,
  ExclamationCircleFilled,
  FileTextFilled,
  EditFilled,
  RollbackOutlined,
  UserOutlined,
} from '@ant-design/icons';
import axiosConfig from '../../utils/axiosConfig';
import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import 'dayjs/locale/th';
import utc from 'dayjs/plugin/utc';

dayjs.extend(utc);
dayjs.locale('th');

// ... (Helpers และ Theme Config เหมือนเดิม) ...
const safeJsonParse = (str) => {
  try {
    return JSON.parse(str);
  } catch {
    return [];
  }
};

const THEME = {
  success: {
    main: '#52c41a',
    light: '#f6ffed',
    border: '#b7eb8f',
    icon: <CheckCircleFilled />,
    label: 'Approved',
  },
  warning: {
    main: '#faad14',
    light: '#fffbe6',
    border: '#ffe58f',
    icon: <RollbackOutlined />,
    label: 'Reverted',
  },
  error: {
    main: '#ff4d4f',
    light: '#fff1f0',
    border: '#ffa39e',
    icon: <CloseCircleFilled />,
    label: 'Rejected',
  },
  info: {
    main: '#1890ff',
    light: '#e6f7ff',
    border: '#91d5ff',
    icon: <EditFilled />,
    label: 'Edited',
  },
  create: {
    main: '#1890ff',
    light: '#f0f5ff',
    border: '#adc6ff',
    icon: <FileTextFilled />,
    label: 'Created',
  },
  default: {
    main: '#d9d9d9',
    light: '#fafafa',
    border: '#f0f0f0',
    icon: <ClockCircleFilled />,
    label: 'Pending',
  },
};

const getStatusConfig = (status) => {
  const s = String(status || '').toLowerCase();
  if (s.includes('accept') || s.includes('approve') || s.includes('complet'))
    return THEME.success;
  if (s.includes('revert') || s.includes('return')) return THEME.warning;
  if (s.includes('reject')) return THEME.error;
  if (s.includes('edit') || s.includes('submit')) return THEME.info;
  if (s.includes('creat')) return THEME.create;
  return THEME.default;
};

const Table_History = ({ idmemo }) => {
  const [loading, setLoading] = useState(false);
  const [timelineEvents, setTimelineEvents] = useState([]);
  const [latestLog, setLatestLog] = useState(null);
  const { id } = useParams();
  const memoId = id || idmemo;

  useEffect(() => {
    if (!memoId) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const { data } = await axiosConfig.get(`/getlogmemo/${memoId}`);
        if (data?.status && Array.isArray(data.data)) {
          const logs = data.data;
          const sortedLogsAsc = [...logs].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
          );

          if (sortedLogsAsc.length > 0)
            setLatestLog(sortedLogsAsc[sortedLogsAsc.length - 1]);

          const events = [];
          const processedKeys = new Set();
          let lastRemarkUser = null;
          let lastTypeSent = null;

          sortedLogsAsc.forEach((log, index) => {
            const logTime = dayjs(log.createdAt);
            // ... (Logic Timeline เหมือนเดิม) ...
            const timeKey = logTime.format('YYYYMMDDHHmm');

            // 1. Requestor
            const isFirst = index === 0;
            const hasRemarkChanged =
              log.remark_user && log.remark_user !== lastRemarkUser;
            const hasStatusChanged =
              log.typesent && log.typesent !== lastTypeSent;

            if (isFirst) {
              events.push({
                key: `create-${log.id}`,
                date: logTime,
                actor: log.fromText?.split(',')[1] || 'Requestor',
                role: 'Requestor',
                status: 'Created Document',
                comment: '',
              });
              lastRemarkUser = log.remark_user;
              lastTypeSent = log.typesent;
            } else if (
              (hasRemarkChanged || hasStatusChanged) &&
              log.remark_user
            ) {
              const isSubmit = log.typesent === 'sent';
              events.push({
                key: `user-${log.id}`,
                date: logTime,
                actor: log.fromText?.split(',')[1] || 'Requestor',
                role: 'Requestor',
                status: isSubmit ? 'Submitted' : 'Edited',
                comment: log.remark_user,
              });
              lastRemarkUser = log.remark_user;
              lastTypeSent = log.typesent;
            }

            // 2. Reviewer
            const reviews = safeJsonParse(log.reviewText);
            if (Array.isArray(reviews)) {
              reviews.forEach((r) => {
                const actionTime = dayjs(r.actionDate);
                const isSameTime =
                  Math.abs(actionTime.diff(logTime, 'minute')) <= 2;
                const uKey = `rev-${r.name}-${r.status}-${actionTime.format(
                  'HHmm'
                )}`;

                if (
                  r.actionDate &&
                  r.status !== 'Pending' &&
                  isSameTime &&
                  !processedKeys.has(uKey)
                ) {
                  processedKeys.add(uKey);
                  events.push({
                    key: uKey,
                    date: actionTime,
                    actor: r.actionBy || r.name,
                    role: 'Reviewer',
                    status: r.status,
                    displayStatus: `Reviewer ${r.status}`,
                    comment: r.remark,
                  });
                }
              });
            }

            // 3. CC
            const ccs = safeJsonParse(log.ccText);
            if (Array.isArray(ccs)) {
              ccs.forEach((c) => {
                const actionTime = dayjs(c.actionDate);
                const isSameTime =
                  Math.abs(actionTime.diff(logTime, 'minute')) <= 2;
                const uKey = `cc-${c.name}-${c.status}-${actionTime.format(
                  'HHmm'
                )}`;

                if (
                  c.actionDate &&
                  c.status !== 'Pending' &&
                  isSameTime &&
                  !processedKeys.has(uKey)
                ) {
                  processedKeys.add(uKey);
                  events.push({
                    key: uKey,
                    date: actionTime,
                    actor: c.actionBy || c.name,
                    role: 'CC',
                    status: c.status,
                    displayStatus: `CC ${c.status}`,
                    comment: c.remark,
                  });
                }
              });
            }

            // 4. Approver
            const isApproveAction =
              (log.status_approve === 'Approve' ||
                log.status_approve === 'Reject' ||
                log.status_approve === 'Revert') &&
              (log.status_Ememo === 'Completed' ||
                log.status_Ememo === 'Rejected' ||
                log.status_Ememo === 'Return');

            if (isApproveAction && log.name_approve) {
              const uKey = `app-${log.name_approve}-${log.status_approve}-${timeKey}`;
              if (!processedKeys.has(uKey)) {
                processedKeys.add(uKey);
                events.push({
                  key: uKey,
                  date: logTime,
                  actor: log.name_approve,
                  role: 'Approver',
                  status: log.status_approve,
                  displayStatus: `Approver ${log.status_approve}`,
                  comment: log.remark_approve,
                });
              }
            }
          });

          setTimelineEvents(events.reverse());
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [memoId]);

  // ✅ แก้ไข: Steps Calculation
  const { currentStep, stepStatus, stepsItems } = useMemo(() => {
    if (!latestLog)
      return { currentStep: 0, stepStatus: 'process', stepsItems: [] };

    const em = String(latestLog.status_Ememo || '').toLowerCase();

    // ดึงข้อมูลคนในแต่ละ Step จาก JSON string
    const reviews = safeJsonParse(latestLog.reviewText);
    const ccs = safeJsonParse(latestLog.ccText);

    // หาเวลาที่ User Submit ล่าสุด (เพื่อมาเช็คว่า Approval นั้นเก่าไปไหม)
    // timelineEvents เรียงจาก ใหม่ -> เก่า (เพราะ reverse แล้ว)
    const lastSubmitEvent = timelineEvents.find(
      (ev) =>
        ev.role === 'Requestor' &&
        (ev.status === 'Submitted' || ev.status === 'Created Document')
    );
    const lastSubmitTime = lastSubmitEvent ? lastSubmitEvent.date : null;

    const hasReview = reviews.length > 0;

    // ✅ Helper: แสดงรายการคน + สถานะ
    const renderStepList = (list, defaultText) => {
      if (!list || list.length === 0)
        return (
          <Text fontSize="xs" color="gray.400">
            {defaultText}
          </Text>
        );

      return (
        <Flex direction="column" gap={1} mt={1}>
          {list.map((p, i) => {
            let s = String(p.status || '').toLowerCase();

            // 🕑 Check Validity: ถ้า Action เกิดก่อน lastSubmitTime ให้ถือว่าเป็น Pending
            if (lastSubmitTime && p.actionDate) {
              const actionTime = dayjs(p.actionDate);
              // ใช้ isBefore อย่างเดียวอาจจะไม่พอ เพราะบางที log save เวลาใกล้กันมาก
              // แต่ถ้า actionDate เก่ากว่า submitDate ชัดเจน (> 1 นาที)
              // หรือ ถ้ามันคือ Log ปัจจุบันที่ User เพิ่งแก้ actionDate มันจะเป็นของเก่าทันที
              if (actionTime.isBefore(lastSubmitTime, 'second')) {
                s = 'pending';
              }
            }
            // ถ้า User เพิ่ง Submit เข้ามา สถานะใน Log อาจจะยังเป็น Accept แต่เราต้องมองว่าเป็น Pending
            // ถ้าสถานะ Memo คือ Pending_review แล้วคนนี้เป็น Accept แต่ยังไม่ถึงคิว (หรือถึงคิวแล้วแต่ต้องตรวจใหม่)
            // การเช็คเวลาด้านบนน่าจะครอบคลุมแล้ว

            const isDone =
              s === 'accept' || s === 'approved' || s === 'approve';
            const isRevert = s === 'revert' || s === 'reject' || s === 'return';

            let icon = <ClockCircleFilled />;
            let color = 'gray.300';
            let txtColor = 'gray.400';

            if (isDone) {
              icon = <CheckCircleFilled />;
              color = '#52c41a'; // THEME.success.main
              txtColor = 'gray.700'; // ให้ตัวหนังสือเข้มขึ้นเมื่อเสร็จ
            } else if (isRevert) {
              icon = <CloseCircleFilled />;
              color = '#ff4d4f'; // THEME.error.main
              txtColor = 'red.500';
            }

            return (
              <Flex key={i} align="center" gap={2}>
                <Box color={color} fontSize="12px" lineHeight="0">
                  {icon}
                </Box>
                <Text
                  fontSize="xs"
                  color={txtColor}
                  fontWeight={isDone ? 600 : 400}
                >
                  {p.name || '-'}
                </Text>
              </Flex>
            );
          })}
        </Flex>
      );
    };

    const items = [{ title: 'Requestor', description: 'Submitted' }];

    if (hasReview) {
      items.push({
        title: 'Reviewer',
        description: renderStepList(reviews, 'รอตรวจสอบ'),
      });
    }

    // ✅ Construct Approver List for consistent display
    const approverName =
      latestLog.name_approve || latestLog.toText?.split(',')[0] || 'Approver';
    let approverStatus = latestLog.status_approve || 'Pending';

    // ✅ Fix: ถ้า status_Ememo เป็น Completed ให้แสดง Approver เป็น Approved
    // ถ้ายังเป็น Pending_xxx ให้แสดงเป็น Pending
    if (em === 'completed') {
      approverStatus = 'Approve'; // แสดงเป็นสีเขียว
    } else if (em.includes('pending')) {
      approverStatus = 'Pending'; // แสดงเป็นสีเทา
    }

    const approvers = [
      {
        name: approverName,
        status: approverStatus,
        actionDate: null,
      },
    ];

    items.push(
      { title: 'CC', description: renderStepList(ccs, 'รอรับทราบ') },
      {
        title: 'Approver',
        description: renderStepList(approvers, 'รออนุมัติ'),
      },
      { title: 'Finish', description: 'เสร็จสิ้น' }
    );

    let current = 0;
    let status = 'process';

    if (em === 'draft') current = 0;
    else if (em === 'pending_review') current = 1;
    else if (em === 'pending_cc') current = hasReview ? 2 : 1;
    else if (em === 'pending_approve') current = hasReview ? 3 : 2;
    else if (em === 'completed') {
      current = items.length;
      status = 'finish';
    } else if (em === 'rejected' || em.includes('revert') || em === 'return') {
      status = 'error';
      // ... Logic หาว่า error ที่ step ไหน ...
      if (
        latestLog.status_approve === 'Reject' ||
        latestLog.status_approve === 'Revert'
      )
        current = hasReview ? 3 : 2;
      else if (
        latestLog.status_cc === 'Reject' ||
        latestLog.status_cc === 'Revert'
      )
        current = hasReview ? 2 : 1;
      else current = 1;
    }

    return { currentStep: current, stepStatus: status, stepsItems: items };
  }, [latestLog, timelineEvents]);

  return (
    <Box>
      {loading ? (
        <Flex justify="center" align="center" h="300px">
          <Spinner size="xl" color="blue.500" thickness="4px" />
        </Flex>
      ) : (
        <>
          <Box
            mb={6}
            px={6}
            py={6}
            bg="white"
            borderRadius="2xl"
            boxShadow="0px 4px 20px rgba(0, 0, 0, 0.05)"
          >
            <Steps
              size="small"
              current={currentStep}
              status={stepStatus}
              items={stepsItems}
              labelPlacement="vertical"
            />
          </Box>

          <Box px={{ base: 2, md: 6 }}>
            <Timeline mode="left">
              {timelineEvents.map((ev, index) => {
                const theme = getStatusConfig(ev.status);

                // เช็คว่าเป็น Revert หรือไม่
                const isRevert =
                  ev.status.toLowerCase().includes('revert') ||
                  ev.status.toLowerCase().includes('return');

                // 🔥 เช็คว่าเป็นสถานะเชิงบวก (Accept / Approve) หรือไม่
                // ถ้าใช่ เราจะใช้ตัวแปรนี้ไปซ่อน Comment
                const isPositive =
                  ev.status.toLowerCase().includes('accept') ||
                  ev.status.toLowerCase().includes('approve') ||
                  ev.status.toLowerCase().includes('created') || // Created ก็ Positive
                  ev.status.toLowerCase().includes('submitted'); // Submitted ก็ Positive

                return (
                  <Timeline.Item
                    key={index}
                    dot={
                      <Flex
                        justify="center"
                        align="center"
                        w="32px"
                        h="32px"
                        borderRadius="full"
                        bg="white"
                        border="2px solid"
                        borderColor={theme.main}
                        color={theme.main}
                        fontSize="16px"
                        boxShadow="0 2px 6px rgba(0,0,0,0.1)"
                      >
                        {theme.icon}
                      </Flex>
                    }
                    color={theme.main}
                    style={{ paddingBottom: '30px' }}
                  >
                    <Box
                      ml={4}
                      p={5}
                      bg="white"
                      borderRadius="xl"
                      boxShadow="0 2px 10px rgba(0, 0, 0, 0.03)"
                      border="1px solid"
                      borderColor="gray.100"
                      transition="all 0.2s"
                      _hover={{
                        boxShadow: '0 4px 15px rgba(0, 0, 0, 0.08)',
                        transform: 'translateY(-2px)',
                      }}
                    >
                      <Flex
                        justify="space-between"
                        align="start"
                        wrap="wrap"
                        gap={3}
                      >
                        <Flex gap={4} align="start" flex={1}>
                          <ChakraAvatar
                            size="sm"
                            name={ev.actor}
                            bg={theme.light}
                            color={theme.main}
                            border="1px solid"
                            borderColor={theme.border}
                            icon={<UserOutlined />}
                          />
                          <Box>
                            <Text
                              fontWeight="bold"
                              fontSize="md"
                              color="gray.800"
                              lineHeight="1.2"
                              mb={1}
                            >
                              {ev.actor}
                            </Text>
                            <Flex align="center" gap={2} wrap="wrap">
                              <Text
                                fontSize="xs"
                                fontWeight="bold"
                                color="gray.500"
                                letterSpacing="wider"
                              >
                                {ev.role}
                              </Text>
                              <Text fontSize="xs" color="gray.400">
                                •
                              </Text>
                              <Text fontSize="xs" color="gray.500">
                                {ev.date.format('DD MMM YYYY, HH:mm น.')}
                              </Text>
                            </Flex>
                          </Box>
                        </Flex>

                        <Badge
                          px={3}
                          py={1}
                          borderRadius="lg"
                          variant="outline"
                          colorScheme={theme.badgeColor || 'gray'}
                          color={theme.main}
                          borderColor={theme.main}
                          bg={theme.light}
                          textTransform="capitalize"
                          fontSize="xs"
                          fontWeight="bold"
                          boxShadow={`0 0 0 1px ${theme.main}`}
                        >
                          {ev.displayStatus || ev.status}
                        </Badge>
                      </Flex>

                      {/* 🔥 แก้ไขตรงนี้: เพิ่มเงื่อนไข !isPositive เพื่อซ่อน Comment ถ้าเป็น Accept/Approve/Created/Submitted */}
                      {ev.comment && !isPositive && (
                        <Box
                          mt={4}
                          p={4}
                          borderRadius="lg"
                          bg={isRevert ? 'orange.50' : 'gray.50'}
                          borderLeft="4px solid"
                          borderColor={isRevert ? 'orange.400' : 'blue.400'}
                        >
                          <Text
                            fontSize="sm"
                            color="gray.700"
                            whiteSpace="pre-wrap"
                          >
                            "{ev.comment}"
                          </Text>
                        </Box>
                      )}

                      {/* ถ้าเป็น User Action (Submitted) ให้โชว์ Comment เสมอ เพื่อให้รู้ว่าแก้อะไร */}
                      {ev.role === 'Requestor' &&
                        ev.comment &&
                        ev.status.includes('Submitted') && (
                          <Box
                            mt={4}
                            p={4}
                            borderRadius="lg"
                            bg={'gray.50'}
                            borderLeft="4px solid"
                            borderColor={'blue.400'}
                          >
                            <Text
                              fontSize="sm"
                              color="gray.700"
                              whiteSpace="pre-wrap"
                            >
                              "{ev.comment}"
                            </Text>
                          </Box>
                        )}

                      {isRevert && (
                        <Flex
                          align="center"
                          mt={3}
                          color="orange.500"
                          fontSize="xs"
                          fontWeight="bold"
                          gap={2}
                        >
                          <RollbackOutlined />
                          <Text>Returned to Requestor</Text>
                        </Flex>
                      )}
                    </Box>
                  </Timeline.Item>
                );
              })}
            </Timeline>

            {timelineEvents.length === 0 && (
              <Box textAlign="center" color="gray.400" py={10}>
                <Flex direction="column" align="center" gap={2}>
                  <ExclamationCircleFilled style={{ fontSize: '32px' }} />
                  <Text>ยังไม่มีประวัติการดำเนินการ</Text>
                </Flex>
              </Box>
            )}
          </Box>
        </>
      )}
    </Box>
  );
};

export default Table_History;
