import { Link, useLocation } from 'react-router-dom';

import useScholarshipActions from '../hooks/useScholarshipActions';
import useAuthStore from '../store/useAuthStore';

import {
  BookmarkIcon,
  EyeOffIcon,
} from './ScholarshipActionButtons';

// 아이콘 우측 상단의 개수 표시
function CountBadge({
  count,
  color = 'blue',
}) {
  if (count <= 0) {
    return null;
  }

  const colorClass =
    color === 'gray'
      ? 'bg-gray-500'
      : 'bg-blue-600';

  return (
    <span
      aria-hidden="true"
      className={`absolute -right-0.5 -top-0.5 min-w-[20px] rounded-full px-1.5 text-center text-xs font-bold leading-5 text-white ${colorClass}`}
    >
      {count > 99 ? '99+' : count}
    </span>
  );
}

// 로그인 사용자별 상단 북마크 및 숨김 메뉴
function ScholarshipActionMenuContent() {
  const {
    isAuthenticated,
    bookmarkCount,
    hiddenCount,
  } = useScholarshipActions();

  const { pathname } = useLocation();

  if (!isAuthenticated) {
    return null;
  }

  const baseClassName =
    'relative flex h-10 w-10 shrink-0 items-center ' +
    'justify-center rounded-full transition-colors ' +
    'focus-visible:outline-none focus-visible:ring-2 ' +
    'focus-visible:ring-blue-500';

  return (
    <div className="flex h-10 shrink-0 items-center gap-3">

      {/* 숨긴 공고 페이지 */}
      <Link
        to="/hidden"
        aria-label={`숨긴 공고 ${hiddenCount}개`}
        aria-current={pathname === '/hidden' ? 'page' : undefined}
        title="숨긴 공고"
        className={`${baseClassName} ${
          pathname === '/hidden'
            ? 'bg-gray-100 text-gray-800'
            : 'text-gray-600 hover:bg-gray-100'
        }`}
      >
        <EyeOffIcon className="h-6 w-6" />

        <CountBadge
          count={hiddenCount}
          color="gray"
        />
      </Link>

      {/* 북마크 페이지 */}
      <Link
        to="/bookmarks"
        aria-label={`북마크한 공고 ${bookmarkCount}개`}
        aria-current={pathname === '/bookmarks' ? 'page' : undefined}
        title="북마크한 공고"
        className={`${baseClassName} ${
          pathname === '/bookmarks'
            ? 'bg-blue-50 text-blue-600'
            : bookmarkCount > 0
              ? 'text-blue-600 hover:bg-blue-50'
              : 'text-gray-600 hover:bg-gray-100'
        }`}
      >
        <BookmarkIcon
          filled={bookmarkCount > 0}
          className="h-6 w-6"
        />

        <CountBadge
          count={bookmarkCount}
          color="blue"
        />
      </Link>

    </div>
  );
}

// 계정 변경 및 로그아웃 시 메뉴 상태 초기화
export default function ScholarshipActionMenu() {
  const userId = useAuthStore(
    (state) => state.userId
  );

  const role = useAuthStore(
    (state) => state.role
  );

  const accessToken = useAuthStore(
    (state) => state.accessToken
  );

  if (
    role !== 'USER' ||
    userId == null ||
    !accessToken
  ) {
    return null;
  }

  return (
    <ScholarshipActionMenuContent
      key={String(userId)}
    />
  );
}