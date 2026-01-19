import { useState, useEffect } from 'react';
import axiosConfig from '../utils/axiosConfig';

const VALID_ROLES = ['cc', 'approvefinal', 'review'];

const normalizeRole = (v) =>
  String(v ?? '')
    .trim()
    .toLowerCase();

const filterFlowsByRole = (flows, roles) => {
  return flows.filter((f) => roles.includes(normalizeRole(f.role)));
};

/**
 * Custom Hook สำหรับดึง Workflow Data
 * @param {string} selectedValue - MEMO type (e.g., MEMO_01, MEMO_04)
 * @returns {{ loading, workflow, approveFinal, ccList, reviewList }}
 */
export const useWorkflowData = (selectedValue) => {
  const [loading, setLoading] = useState(false);
  const [workflow, setWorkflow] = useState(null);
  const [approveFinal, setApproveFinal] = useState([]);
  const [ccList, setCcList] = useState([]);
  const [reviewList, setReviewList] = useState([]);

  useEffect(() => {
    // ยังไม่เลือก Memo → ไม่ต้องเรียก API
    if (!selectedValue) {
      setWorkflow(null);
      setApproveFinal([]);
      setCcList([]);
      setReviewList([]);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);

        // 1) โหลดข้อมูล workflow ของ user
        const res = await axiosConfig.get('/getworkflow_userid');
        if (!res?.data?.status) {
          setWorkflow(null);
          setApproveFinal([]);
          setCcList([]);
          setReviewList([]);
          return;
        }

        // 2) เอาเอกสารตัวแรก
        const doc = Array.isArray(res.data.data) ? res.data.data[0] : null;
        if (!doc) {
          setWorkflow(null);
          setApproveFinal([]);
          setCcList([]);
          setReviewList([]);
          return;
        }

        // 3) กรอง role เฉพาะ cc + approveFinal + review
        const flows = Array.isArray(doc.flows) ? doc.flows : [];
        const filteredFlows = filterFlowsByRole(flows, VALID_ROLES);

        // 4) แยก user ตามแต่ละ role
        const approveFinalUsers = filteredFlows.filter(
          (f) => normalizeRole(f.role) === 'approvefinal'
        );
        const ccUsers = filteredFlows.filter(
          (f) => normalizeRole(f.role) === 'cc'
        );
        const reviewUsers = filteredFlows.filter(
          (f) => normalizeRole(f.role) === 'review'
        );

        // 5) อัปเดต state
        setApproveFinal(approveFinalUsers || []);
        setCcList(ccUsers);
        setReviewList(reviewUsers);

        const filteredDoc = { ...doc, flows: filteredFlows };
        setWorkflow(filteredDoc);
      } catch (err) {
        console.error('API ERROR:', err?.response?.data || err.message);
        setWorkflow(null);
        setApproveFinal([]);
        setCcList([]);
        setReviewList([]);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [selectedValue]);

  return { loading, workflow, approveFinal, ccList, reviewList };
};

/**
 * Custom Hook สำหรับแมป user data ไปยัง form fields
 */
export const useMapUserToFormFields = (
  form,
  approveFinal,
  ccList,
  reviewList,
  loading
) => {
  useEffect(() => {
    if (loading) return;

    const mapUser = (u) => ({
      name_en: u?.name_en || '',
      userID_Flow: u?.userID_Flow || '',
      position: u?.position || '',
      email: u?.email || '',
    });

    const toArr = Array.isArray(approveFinal)
      ? approveFinal.map(mapUser).filter((o) => o.name_en || o.userID_Flow)
      : [];

    const ccArr = Array.isArray(ccList)
      ? ccList.map(mapUser).filter((o) => o.name_en || o.userID_Flow)
      : [];

    const reviewArr = Array.isArray(reviewList)
      ? reviewList.map(mapUser).filter((o) => o.name_en || o.userID_Flow)
      : [];

    form.setFieldsValue({
      toList: toArr.length
        ? toArr
        : [{ name_en: '', userID_Flow: '', position: '', email: '' }],
      ccList: ccArr.length
        ? ccArr
        : [{ name_en: '', userID_Flow: '', position: '', email: '' }],
      reviewList: reviewArr.length
        ? reviewArr
        : [{ name_en: '', userID_Flow: '', position: '', email: '' }],
    });
  }, [approveFinal, ccList, reviewList, loading, form]);
};
