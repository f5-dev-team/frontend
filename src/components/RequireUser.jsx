import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

// 로그인한 사용자만 볼 수 있는 화면. 로그인 전이면 로그인 화면으로 보냅니다.
function RequireUser() {
  const role = useAuthStore((state) => state.role);
  const location = useLocation();

  if (role !== 'USER') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

export default RequireUser;
