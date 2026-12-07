import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import ScholarshipModal from './ScholarshipModal';
import { BookmarkIcon, EyeOffIcon } from './ScholarshipActionButtons';

import useScholarshipActions from '../hooks/useScholarshipActions';
import { formatDate } from '../utils/format';

// 복구 아이콘
function RestoreIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}

// 북마크한 공고 / 숨긴 공고 목록 페이지 본문
export default function ScholarshipActionList({ mode = 'BOOKMARKED' }) {
  const {
    bookmarkedItems,
    hiddenItems,
    toggleBookmark,
    removeBookmark,
    restoreScholarship,
  } = useScholarshipActions();

  const isBookmarkMode = mode === 'BOOKMARKED';
  const [detailId, setDetailId] = useState(null);

  // 이 화면에서 방금 해제한 북마크 (다시 북마크할 수 있게 잠시 목록에 남김)
  const [removed, setRemoved] = useState([]);

  const items = useMemo(() => {
    if (!isBookmarkMode) return hiddenItems;

    const current = new Set(
      bookmarkedItems.map((item) => String(item.scholarshipId))
    );

    return [
      ...bookmarkedItems,
      ...removed.filter((item) => !current.has(String(item.scholarshipId))),
    ];
  }, [isBookmarkMode, bookmarkedItems, hiddenItems, removed]);

  const isRemoved = (scholarshipId) =>
    isBookmarkMode &&
    !bookmarkedItems.some(
      (item) => String(item.scholarshipId) === String(scholarshipId)
    );

  const handleBookmarkToggle = (item) => {
    if (isRemoved(item.scholarshipId)) {
      toggleBookmark(item);
      return;
    }

    setRemoved((previous) => [
      ...previous.filter(
        (old) => String(old.scholarshipId) !== String(item.scholarshipId)
      ),
      item,
    ]);
    removeBookmark(item.scholarshipId);
  };

  const title = isBookmarkMode ? '북마크한 공고' : '숨긴 공고';
  const activeCount = isBookmarkMode ? bookmarkedItems.length : hiddenItems.length;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex items-center gap-2">
        {isBookmarkMode ? (
          <BookmarkIcon filled className="h-6 w-6 text-blue-600" />
        ) : (
          <EyeOffIcon className="h-6 w-6 text-gray-600" />
        )}
        <h1 className="text-2xl font-bold text-gray-900">
          {title}
          <span className="ml-2 text-blue-600">{activeCount}개</span>
        </h1>
      </div>

      <p className="mt-2 text-sm text-gray-500">
        {isBookmarkMode
          ? '관심 있는 장학금 공고를 모아서 확인할 수 있어요. 북마크한 공고는 숨길 수 없어요.'
          : '숨긴 공고는 추천 목록에 표시되지 않아요. 복구하면 다시 추천 목록에 표시돼요.'}
      </p>

      {items.length === 0 ? (
        <div className="mt-6 flex flex-col items-center rounded-xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
          {isBookmarkMode ? (
            <BookmarkIcon className="h-10 w-10 text-gray-300" />
          ) : (
            <EyeOffIcon className="h-10 w-10 text-gray-300" />
          )}
          <p className="mt-4 font-semibold text-gray-700">
            {isBookmarkMode ? '북마크한 공고가 없어요.' : '숨긴 공고가 없어요.'}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            {isBookmarkMode
              ? '추천 결과에서 관심 있는 장학금의 북마크 버튼을 눌러 보세요.'
              : '추천 결과에서 숨기기 버튼을 누른 공고가 여기에 표시돼요.'}
          </p>
          <Link
            to="/results"
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            추천 결과 보러 가기
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((item) => {
            const gone = isRemoved(item.scholarshipId);

            return (
              <li
                key={item.scholarshipId}
                className={`rounded-xl border bg-white p-4 ${
                  gone ? 'border-dashed border-gray-300 opacity-70' : 'border-gray-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="break-words text-base font-bold text-gray-900">
                      {item.title || '장학금 공고'}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      마감일{' '}
                      {item.applicationEndAt
                        ? formatDate(item.applicationEndAt)
                        : '정보 없음'}
                    </p>
                  </div>

                  {isBookmarkMode ? (
                    <BookmarkIcon
                      filled={!gone}
                      className={`h-5 w-5 shrink-0 ${gone ? 'text-gray-400' : 'text-blue-600'}`}
                    />
                  ) : (
                    <EyeOffIcon className="h-5 w-5 shrink-0 text-gray-400" />
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailId(item.scholarshipId)}
                    className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                  >
                    공고 상세
                  </button>

                  {isBookmarkMode ? (
                    <button
                      type="button"
                      onClick={() => handleBookmarkToggle(item)}
                      aria-pressed={!gone}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                        gone
                          ? 'border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100'
                          : 'border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {gone ? (
                        <>
                          <RestoreIcon />
                          다시 북마크
                        </>
                      ) : (
                        <>
                          <BookmarkIcon className="h-4 w-4" />
                          북마크 해제
                        </>
                      )}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => restoreScholarship(item.scholarshipId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100"
                    >
                      <RestoreIcon />
                      공고 복구
                    </button>
                  )}

                  {gone && <span className="text-xs text-gray-500">북마크 해제됨</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-center text-xs leading-relaxed text-gray-400">
        저장된 공고 정보는 현재 브라우저에 보관됩니다. 최신 공고 내용은 공고 상세에서 확인해 주세요.
      </p>

      {detailId != null && (
        <ScholarshipModal scholarshipId={detailId} onClose={() => setDetailId(null)} />
      )}
    </main>
  );
}
