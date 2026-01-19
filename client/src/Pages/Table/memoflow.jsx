export const getFlowStatus = (memoHeader, memoFlowList) => {
  const steps = [
    {
      key: 'requestor',
      title: 'Requestor',
      done: memoHeader?.memoNo ? true : false,
      logs: memoFlowList.filter((x) => x.action_by === 'Requestor'),
    },
    {
      key: 'cc',
      title: 'CC',
      done: memoHeader?.status_cc === 'Accept',
      logs: memoFlowList.filter((x) => x.action_by === 'CC'),
    },
    {
      key: 'approve',
      title: 'Approve',
      done: memoHeader?.status_approve === 'Approve',
      logs: memoFlowList.filter((x) => x.action_by === 'Approve'),
    },
    {
      key: 'complete',
      title: 'Completed',
      done: memoHeader?.status_Ememo === 'Approved',
      logs: memoFlowList.filter((x) => x.status_Ememo === 'Approved'),
    },
  ];

  return steps;
};
