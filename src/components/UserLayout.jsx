import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Header from './Header';
import NotificationBell from './NotificationBell';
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
  { to: '/bookmarks', label: '내 공고 관리', match: ['/bookmarks', '/hidden'] },
  { to: '/result-notices', label: '선발결과 안내' },
];

// 사용자 화면 공통 배경: 위쪽에 옅은 하늘빛 + 아주 옅은 점무늬 (스크롤해도 고정)
const PAGE_BACKGROUND = {
  backgroundImage: [
    'radial-gradient(ellipse 80% 420px at 50% -80px, rgba(147, 197, 253, 0.45), transparent 70%)',
    'radial-gradient(600px 400px at 100% 100%, rgba(186, 230, 253, 0.35), transparent 70%)',
    'radial-gradient(rgba(37, 99, 235, 0.07) 1px, transparent 1px)',
  ].join(', '),
  backgroundSize: '100% 100%, 100% 100%, 22px 22px',
  backgroundAttachment: 'fixed',
};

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
    <div
      className="min-h-screen bg-[#f4f7fb]"
      style={PAGE_BACKGROUND}
    >
      <Header
        title="장학핏"
        homePath="/"
        variant="user"
        links={isMember ? memberLinks : guestLinks}
        actions={
          isMember && (
            <>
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