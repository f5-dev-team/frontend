import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Header from './Header';
import NotificationBell from './NotificationBell';
import ScholarshipActionMenu from './ScholarshipActionMenu';
import { ConfirmModal } from './Modal';
import useAuthStore from '../store/useAuthStore';

const guestLinks = [
  { to: '/', label: '홈' },
  { to: '/login', label: '로그인' },
  { to: '/signup', label: '회원가입' },
];

// 홈(첫 방문자용)과 알림(오른쪽 종 아이콘)은 메뉴에서 뺌
const memberLinks = [
  { to: '/profile', label: '학생 정보' },
  { to: '/results', label: '추천 결과' },
  { to: '/calendar', label: '마감 캘린더' },
];

function UserLayout() {
  const navigate = useNavigate();
  const role = useAuthStore((state) => state.role);
  const logout = useAuthStore((state) => state.logout);
  const [isLogoutOpen, setIsLogoutOpen] = useState(false);

  const isMember = role === 'USER';

  const handleLogout = () => {
    logout();
    setIsLogoutOpen(false);
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Header
        title="장학핏"
        homePath="/"
        variant="user"
        links={isMember ? memberLinks : guestLinks}
        actions={
          isMember && (
            <>
              <ScholarshipActionMenu />
              <NotificationBell />
              <button
                type="button"
                onClick={() => setIsLogoutOpen(true)}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100"
              >
                로그아웃
              </button>
            </>
          )
        }
      />

      <Outlet />

      <ConfirmModal
        open={isLogoutOpen}
        title="로그아웃"
        message="로그아웃할까요?"
        confirmLabel="로그아웃"
        onConfirm={handleLogout}
        onClose={() => setIsLogoutOpen(false)}
      />
    </div>
  );
}

export default UserLayout;