import { useRef, useState } from 'react';

import useScholarshipActions from '../hooks/useScholarshipActions';

// 북마크 아이콘
function BookmarkIcon({
  filled = false,
  className = 'h-5 w-5',
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 4h12v17l-6-4-6 4V4z" />
    </svg>
  );
}

// 숨기기 아이콘
function EyeOffIcon({
  className = 'h-5 w-5',
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M3 3l18 18" />
      <path d="M10.58 10.59a2 2 0 0 0 2.83 2.83" />
      <path d="M9.88 5.09A10.94 10.94 0 0 1 12 5c5.52 0 9 7 9 7a16.4 16.4 0 0 1-2.13 2.91" />
      <path d="M6.61 6.61C3.8 8.4 2 12 2 12s3.48 7 10 7a10.8 10.8 0 0 0 5.39-1.61" />
    </svg>
  );
}

// 공고별 북마크 및 숨기기 버튼
function ScholarshipActionButtons({
  scholarship,
  className = '',
}) {
  const {
    isAuthenticated,
    isBookmarked,
    isHidden,
    toggleBookmark,
    hideScholarship,
    loading,
  } = useScholarshipActions();

  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);

  const scholarshipId = scholarship?.scholarshipId;

  if (!isAuthenticated || scholarshipId == null) {
    return null;
  }

  const bookmarked = isBookmarked(scholarshipId);
  const hidden = isHidden(scholarshipId);

  if (hidden) {
    return null;
  }

  const busy = loading || pending;

  // 서버 요청 중 중복 클릭 방지
  const runAction = async (action) => {
    if (loading || pendingRef.current) {
      return;
    }

    pendingRef.current = true;
    setPending(true);

    try {
      await action();
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  // 북마크 등록 및 해제
  const handleBookmark = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    await runAction(() =>
      toggleBookmark(scholarship)
    );
  };

  // 북마크한 공고는 숨길 수 없음
  const handleHide = async (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (bookmarked) return;

    await runAction(() =>
      hideScholarship(scholarship)
    );
  };

  const baseClassName =
    'inline-flex h-9 w-9 shrink-0 items-center ' +
    'justify-center rounded-lg transition-colors ' +
    'focus-visible:outline-none focus-visible:ring-2 ' +
    'focus-visible:ring-blue-500 ' +
    'disabled:cursor-not-allowed';

  const bookmarkLabel = busy
    ? '처리 중입니다.'
    : bookmarked
      ? '북마크 해제'
      : '북마크 추가';

  const hideLabel = busy
    ? '처리 중입니다.'
    : bookmarked
      ? '북마크한 공고는 숨길 수 없어요. 북마크를 먼저 해제해 주세요.'
      : '공고 숨기기';

  return (
    <div
      className={`flex shrink-0 items-center gap-1 ${className}`}
      aria-busy={busy}
    >
      {/* 북마크 버튼 */}
      <button
        type="button"
        onClick={handleBookmark}
        disabled={busy}
        aria-label={bookmarkLabel}
        aria-pressed={bookmarked}
        title={bookmarkLabel}
        className={`${baseClassName} ${
          bookmarked
            ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
            : 'text-gray-400 hover:bg-blue-50 hover:text-blue-600'
        } ${busy ? 'opacity-50' : ''}`}
      >
        <BookmarkIcon filled={bookmarked} />
      </button>

      {/* 공고 숨기기 버튼 */}
      <button
        type="button"
        onClick={handleHide}
        disabled={bookmarked || busy}
        aria-label={hideLabel}
        title={hideLabel}
        className={`${baseClassName} ${
          bookmarked
            ? 'cursor-not-allowed text-gray-200'
            : 'text-gray-400 hover:bg-gray-100 hover:text-gray-700'
        } ${busy ? 'opacity-50' : ''}`}
      >
        <EyeOffIcon />
      </button>
    </div>
  );
}

export { BookmarkIcon, EyeOffIcon };

export default ScholarshipActionButtons;