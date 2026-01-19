import axios from 'axios';

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_REACT_APP_API, // เริ่มที่ 2400
});

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || '';

  // ✅ ถ้าเป็น API ที่อยู่ฝั่ง Auth (8733)
  if (
    config.url.includes('/login') ||
    config.url.includes('/getprofile') ||
    config.url.includes('/wrongtrans/wronguser/') ||
    config.url.includes('/wrongtrans/trueuser/') ||
    config.url.includes('/findname/')
  ) {
    config.baseURL = import.meta.env.VITE_REACT_APP_API_Login; // เปลี่ยนไป port 8733

    // ✅ แนบ token เฉพาะ API ที่ต้องมี เช่น getprofile
    if (token && !config.url.includes('/login')) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  } else {
    // ✅ API อื่น (workflow, memo ฯลฯ) → ใช้ port 2400
    config.baseURL = import.meta.env.VITE_REACT_APP_API;

    // ✅ แนบ token ด้วยเหมือนกัน
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

export default axiosInstance;
