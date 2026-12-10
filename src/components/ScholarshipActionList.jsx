import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import ScholarshipModal from './ScholarshipModal';
import { BookmarkIcon, EyeOffIcon } from './ScholarshipActionButtons';

import useScholarshipActions from '../hooks/useScholarshipActions';
import { formatDate } from '../utils/format';
import { deadlineBadge } from '../utils/deadline';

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

// 북마크한 공고 / 숨긴 공고 목록 페이지
export default function ScholarshipActionList({
  mode = 'BOOKMARKED',
}) {
  const {
    bookmarkedItems,
    hiddenItems,
    toggleBookmark,
    removeBookmark,
    restoreScholarship,
    refreshActions,
    loading,
    error,
  } = useScholarshipActions();

  const isBookmarkMode = mode === 'BOOKMARKED';

  const [detailId, setDetailId] = useState(null);
  const [removed, setRemoved] = useState([]);
  const [pendingId, setPendingId] = useState(null);

  const pendingRef = useRef(false);

  const busy = loading || pendingId != null;

  // 북마크 해제 직후 다시 등록할 수 있도록
  // 현재 페이지에서만 해제된 공고를 임시 유지
  const items = useMemo(() => {
    if (!isBookmarkMode) {
      return hiddenItems;
    }

    const current = new Set(
      bookmarkedItems.map(
        (item) => String(item.scholarshipId)
      )
    );

    return [
      ...bookmarkedItems,
      ...removed.filter(
        (item) =>
          !current.has(String(item.scholarshipId))
      ),
    ];
  }, [
    isBookmarkMode,
    bookmarkedItems,
    hiddenItems,
    removed,
  ]);

  const isRemoved = (scholarshipId) =>
    isBookmarkMode &&
    !bookmarkedItems.some(
      (item) =>
        String(item.scholarshipId) ===
        String(scholarshipId)
    );

  // 서버 요청 중 중복 실행 방지
  const runAction = async (scholarshipId, action) => {
    if (loading || pendingRef.current) {
      return false;
    }

    pendingRef.current = true;
    setPendingId(scholarshipId);

    try {
      return await action();
    } finally {
      pendingRef.current = false;
      setPendingId(null);
    }
  };

  // 북마크 해제 및 다시 등록
  const handleBookmarkToggle = async (item) => {
    const scholarshipId = item.scholarshipId;

    await runAction(scholarshipId, async () => {
      if (isRemoved(scholarshipId)) {
        const success = await toggleBookmark(item);

        if (success) {
          setRemoved((previous) =>
            previous.filter(
              (old) =>
                String(old.scholarshipId) !==
                String(scholarshipId)
            )
          );
        }

        return success;
      }

      const success = await removeBookmark(
        scholarshipId
      );

      // 서버 요청이 성공한 경우에만 임시 목록에 추가
      if (success) {
        setRemoved((previous) => [
          ...previous.filter(
            (old) =>
              String(old.scholarshipId) !==
              String(scholarshipId)
          ),
          item,
        ]);
      }

      return success;
    });
  };

  // 숨긴 공고 복구
  const handleRestore = async (scholarshipId) => {
    await runAction(
      scholarshipId,
      () => restoreScholarship(scholarshipId)
    );
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <p className="text-sm font-semibold text-blue-600">
        MY SCHOLARSHIPS
      </p>

      <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
        내 공고 관리
      </h1>

      {/* 북마크 / 숨긴 공고 탭 */}
      <nav
        aria-label="공고 관리 메뉴"
        className="mt-5 flex gap-2 border-b border-gray-200"
      >
        {[
          {
            to: '/bookmarks',
            label: '북마크한 공고',
            count: bookmarkedItems.length,
            active: isBookmarkMode,
            icon: 'bookmark',
          },
          {
            to: '/hidden',
            label: '숨긴 공고',
            count: hiddenItems.length,
            active: !isBookmarkMode,
            icon: 'hidden',
          },
        ].map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            aria-current={
              tab.active ? 'page' : undefined
            }
            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              tab.active
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-800'
            }`}
          >
            {tab.icon === 'bookmark' ? (
              <BookmarkIcon
                filled={tab.active}
                className="h-4 w-4"
              />
            ) : (
              <EyeOffIcon className="h-4 w-4" />
            )}

            {tab.label}

            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                tab.active
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-500'
              }`}
            >
              {tab.count}
            </span>
          </Link>
        ))}
      </nav>

      <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm text-gray-600 ring-1 ring-gray-200">
        {isBookmarkMode
          ? '관심 있는 장학금 공고를 모아서 확인할 수 있어요. 북마크한 공고는 숨길 수 없어요.'
          : '숨긴 공고는 추천 목록에 표시되지 않아요. 복구하면 다시 추천 목록에 표시될 수 있어요.'}
      </p>

      {/* 서버 오류 안내 */}
      {error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
        >
          <p className="text-sm text-red-700">
            {error}
          </p>

          <button
            type="button"
            disabled={busy}
            onClick={() => refreshActions()}
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            다시 시도
          </button>
        </div>
      )}

      {/* 서버 목록 조회 상태 */}
      {loading && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700"
        >
          공고 목록을 불러오는 중이에요.
        </div>
      )}

      {items.length === 0 ? (
        !loading &&
        !error && (
          <div className="mt-6 flex flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
            {isBookmarkMode ? (
              <BookmarkIcon className="h-10 w-10 text-gray-300" />
            ) : (
              <EyeOffIcon className="h-10 w-10 text-gray-300" />
            )}

            <p className="mt-4 font-semibold text-gray-700">
              {isBookmarkMode
                ? '북마크한 공고가 없어요.'
                : '숨긴 공고가 없어요.'}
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
        )
      ) : (
        <ul
          aria-busy={busy}
          className="mt-6 grid gap-3 sm:grid-cols-2"
        >
          {items.map((item) => {
            const gone = isRemoved(
              item.scholarshipId
            );

            const badge = deadlineBadge(
              item.applicationEndAt
            );

            const itemPending =
              pendingId != null &&
              String(pendingId) ===
                String(item.scholarshipId);

            return (
              <li
                key={item.scholarshipId}
                className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md ${
                  gone
                    ? 'border-dashed border-gray-300 opacity-70'
                    : 'border-gray-200'
                }`}
              >
                <div
                  aria-hidden="true"
                  className={`h-1 ${
                    isBookmarkMode && !gone
                      ? 'bg-blue-600'
                      : 'bg-gray-300'
                  }`}
                />

                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-4 flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h2 className="line-clamp-2 break-words text-base font-bold leading-6 text-gray-900">
                        {item.title || '장학금 공고'}
                      </h2>

                      <p className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                        마감일{' '}
                        {item.applicationEndAt
                          ? formatDate(
                              item.applicationEndAt
                            )
                          : '정보 없음'}

                        {badge && (
                          <span
                            className={`rounded-full px-2 py-0.5 font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        )}
                      </p>
                    </div>

                    {isBookmarkMode ? (
                      <BookmarkIcon
                        filled={!gone}
                        className={`h-5 w-5 shrink-0 ${
                          gone
                            ? 'text-gray-400'
                            : 'text-blue-600'
                        }`}
                      />
                    ) : (
                      <EyeOffIcon className="h-5 w-5 shrink-0 text-gray-400" />
                    )}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                    <button
                      type="button"
                      onClick={() =>
                        setDetailId(
                          item.scholarshipId
                        )
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                    >
                      공고 상세
                    </button>

                    {isBookmarkMode ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          handleBookmarkToggle(item)
                        }
                        aria-pressed={!gone}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                          gone
                            ? 'border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100'
                            : 'border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {itemPending ? (
                          '처리 중...'
                        ) : gone ? (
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
                        disabled={busy}
                        onClick={() =>
                          handleRestore(
                            item.scholarshipId
                          )
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <RestoreIcon />

                        {itemPending
                          ? '처리 중...'
                          : '공고 복구'}
                      </button>
                    )}

                    {gone && (
                      <span className="text-xs text-gray-500">
                        북마크 해제됨
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-center text-xs leading-relaxed text-gray-400">
        저장된 공고 정보는 계정에 연동됩니다.
        최신 공고 내용은 공고 상세에서 확인해 주세요.
      </p>

      {detailId != null && (
        <ScholarshipModal
          scholarshipId={detailId}
          onClose={() => setDetailId(null)}
        />
      )}
    </main>
  );
}