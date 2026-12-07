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
  } = useScholarshipActions();

  const scholarshipId = scholarship?.scholarshipId;

  if (!isAuthenticated || scholarshipId == null) {
    return null;
  }

  const bookmarked = isBookmarked(scholarshipId);
  const hidden = isHidden(scholarshipId);

  if (hidden) {
    return null;
  }

  const handleBookmark = (event) => {
    event.preventDefault();
    event.stopPropagation();

    toggleBookmark(scholarship);
  };

  // 북마크와 숨기기는 둘 중 하나만 가능
  // 북마크한 공고는 북마크를 해제해야 숨길 수 있음
  const handleHide = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (bookmarked) return;

    hideScholarship(scholarship);
  };

  const baseClassName =
    'inline-flex h-9 w-9 shrink-0 items-center ' +
    'justify-center rounded-lg transition-colors ' +
    'focus-visible:outline-none focus-visible:ring-2 ' +
    'focus-visible:ring-blue-500';

  return (
    <div
      className={`flex shrink-0 items-center gap-1 ${className}`}
    >
      {/* 북마크 버튼 */}
      <button
        type="button"
        onClick={handleBookmark}
        aria-label={
          bookmarked ? '북마크 해제' : '북마크 추가'
        }
        aria-pressed={bookmarked}
        title={
          bookmarked ? '북마크 해제' : '북마크 추가'
        }
        className={`${baseClassName} ${
          bookmarked
            ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
            : 'text-gray-400 hover:bg-blue-50 hover:text-blue-600'
        }`}
      >
        <BookmarkIcon filled={bookmarked} />
      </button>

      {/* 공고 숨기기 버튼 */}
      <button
        type="button"
        onClick={handleHide}
        disabled={bookmarked}
        aria-label={
          bookmarked
            ? '북마크한 공고는 숨길 수 없어요'
            : '공고 숨기기'
        }
        title={
          bookmarked
            ? '북마크한 공고는 숨길 수 없어요. 북마크를 먼저 해제해 주세요.'
            : '공고 숨기기'
        }
        className={`${baseClassName} ${
          bookmarked
            ? 'cursor-not-allowed text-gray-200'
            : 'text-gray-400 hover:bg-gray-100 hover:text-gray-700'
        }`}
      >
        <EyeOffIcon />
      </button>
    </div>
  );
}

// 다른 컴포넌트에서도 아이콘을 사용할 수 있도록 내보내기
export { BookmarkIcon, EyeOffIcon };

export default ScholarshipActionButtons;