import { Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom';
import Homepage from './Pages/Homepage/homepage';
import Login from './Pages/Login/login';
// import Onlineword from './Pages/Abount/onlineword';
import Layoutpage from './Components/layout';
import WorkFlow from './Pages/WorkFlow/workflow';
import Report from './Pages/Report/Report';
import ReviewData from './Pages/Review/review';
import ApproveC_levelData from './Pages/Approve/approve';
import { useEffect } from 'react';
import {
  setAccount,
  clearCredentials,
  selectAuth,
} from './store/AccoutReducer';
import { useDispatch, useSelector } from 'react-redux';
import axiosInstance from './utils/axiosConfig';
import swal from 'sweetalert2';
import UpdateForm_Memo from './Pages/Form/Form_update';
import CCData from './Pages/CC/cc';
import Form_memo from './Pages/Form/Form_memo';
import Preview from './Pages/Abount/preview';
import Approve_Form from './Pages/Form/From_approve';
import ModernStyledLogin from './Pages/Login/logtt';
import Preview_Freefrom from './Pages/Abount/preview_freefrom';

// import Preview_Freefrom from './Pages/Abount/preview_freefrom';

function PrivateRoute() {
  const { token } = useSelector(selectAuth);
  return token ? <Outlet /> : <Navigate to="/" />;
}

export default function App() {
  const { token } = useSelector(selectAuth);
  const dispatch = useDispatch();
  const location = useLocation();

  // useEffect(() => {
  //   const checkToken = async () => {
  //     if (token) {
  //       try {
  //         const resp = await axiosInstance.get('/getprofile');
  //         const profile = resp?.data?.data;

  //         // ✅ อัปเดตโปรไฟล์เข้าร้าน (token เดิมยังอยู่)
  //         if (profile) {
  //           dispatch(setAccount({ token, profile }));
  //         }
  //       } catch (error) {
  //         console.error('Session expired:', error);
  //         await swal.fire({
  //           title: '',
  //           text: 'User-Password หมดอายุ กรุณา Login ใหม่อีกครั้ง',
  //           icon: 'error',
  //           confirmButtonText: 'Close',
  //         });

  //         dispatch(clearCredentials());
  //         <Navigate to="/" />;
  //       }
  //     }
  //   };

  //   // ตรวจสอบว่าไม่ใช่หน้า Login ("/") ก่อนเรียก checkToken()
  //   if (location.pathname !== '/') {
  //     checkToken();
  //   }
  // }, [token, dispatch, location.pathname]);
  useEffect(() => {
    const checkToken = async () => {
      if (token) {
        try {
          const resp = await axiosInstance.get('/getprofile');
          const profile = resp?.data?.data;

          const role = profile?.Role;

          // 🔴 ถ้าไม่มี Role → ยังไม่พร้อมใช้งาน
          if (!role) {
            await swal.fire({
              title: '',
              text: 'ผู้ใช้ยังไม่พร้อมใช้งาน กรุณาติดต่อผู้ดูแลระบบ',
              icon: 'error',
              confirmButtonText: 'Close',
            });

            dispatch(clearCredentials());
            location('/', { replace: true });
            return;
          }

          // ✅ มี Role แล้ว อัปเดตโปรไฟล์เข้าร้าน
          if (profile) {
            dispatch(setAccount({ token, profile }));
          }
        } catch (error) {
          console.error('Session expired:', error);
          await swal.fire({
            title: '',
            text: 'User-Password หมดอายุ กรุณา Login ใหม่อีกครั้ง',
            icon: 'error',
            confirmButtonText: 'Close',
          });

          dispatch(clearCredentials());
          location('/', { replace: true });
        }
      }
    };

    // ❗เรียกเฉพาะเมื่อไม่ใช่หน้า Login
    if (location.pathname !== '/') {
      checkToken();
    }
  }, [token, dispatch, location.pathname, location]);
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/test" element={<ModernStyledLogin />} />
      <Route element={<PrivateRoute />}>
        {/* หน้าไม่ใช้ layout */}
        <Route path="/form" element={<Form_memo />} />
        {/* <Route path="/testword" element={<Onlineword />} /> */}
        <Route path="/update_form/:id" element={<UpdateForm_Memo />} />
        <Route path="/update_approve/:id" element={<Approve_Form />} />
        {/* <Route path="/preview/:id" element={<Preview />} /> */}
        <Route path="/preview/:id" element={<Preview />} />
        <Route path="/previewfree_from/:id" element={<Preview_Freefrom />} />
        {/* กลุ่มหน้าที่ต้องการใช้ layout */}
        <Route element={<Layoutpage />}>
          <Route path="/homepage" element={<Homepage />} />
          <Route path="/workflow" element={<WorkFlow />} />
          <Route path="/review" element={<ReviewData />} />
          <Route path="/cc" element={<CCData />} />
          <Route path="/approve" element={<ApproveC_levelData />} />
          <Route path="/report" element={<Report />} />
          {/* <Route path="/onlineword" element={<Onlineword />} /> */}
        </Route>
      </Route>
    </Routes>
  );
}
