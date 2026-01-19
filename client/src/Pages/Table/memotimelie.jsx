import { Timeline, Tag } from 'antd';
import { getFlowStatus } from '../Table/memoflow';

const MemoFlowTimeline = ({ memoHeader, memoFlowList }) => {
  const flow = getFlowStatus(memoHeader, memoFlowList);

  return (
    <Timeline mode="left">
      {flow.map((step) => (
        <Timeline.Item key={step.key} color={step.done ? 'green' : 'gray'}>
          <h3>{step.title}</h3>

          {/* ถ้าไม่มี Log ให้ขึ้นข้อความ */}
          {step.logs.length === 0 ? (
            <p style={{ color: '#999' }}>ยังไม่ถึงขั้นตอนนี้</p>
          ) : (
            step.logs.map((log, i) => (
              <div
                key={i}
                style={{
                  padding: '8px 12px',
                  marginBottom: '5px',
                  borderRadius: '6px',
                  background: '#fafafa',
                }}
              >
                <div>
                  <b>{log.action}</b> <Tag>{log.status_Ememo}</Tag>
                </div>

                <div style={{ fontSize: '12px', color: '#666' }}>
                  {log.timestamp}
                </div>

                {log.comment && (
                  <div style={{ marginTop: '5px' }}>
                    <b>Comment:</b> {log.comment}
                  </div>
                )}
              </div>
            ))
          )}
        </Timeline.Item>
      ))}
    </Timeline>
  );
};

export default MemoFlowTimeline;
