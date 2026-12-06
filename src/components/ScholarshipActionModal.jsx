import { useCallback, useEffect, useState } from 'react';

import Modal from './Modal';
import ScholarshipModal from './ScholarshipModal';

import {
  BookmarkIcon,
  EyeOffIcon,
} from './ScholarshipActionButtons';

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

// 북마크 및 숨긴 공고 목록 모달
export default function ScholarshipActionModal({
  open = false,
  mode = 'BOOKMARKED',
  onClose,
}) {
  const {
    isAuthenticated,
    bookmarkedItems,
    hiddenItems,
    removeBookmark,
    restoreScholarship,
  } = useScholarshipActions();

  const [detailId, setDetailId] = useState(null);

  const isBookmarkMode = mode === 'BOOKMARKED';

  const items = isBookmarkMode
    ? bookmarkedItems
    : hiddenItems;

  const title = isBookmarkMode
    ? '북마크한 공고'
    : '숨긴 공고';

  // 목록 모달이 닫히면 상세 모달도 초기화
  useEffect(() => {
    if (!open || !isAuthenticated) {
      setDetailId(null);
    }
  }, [open, isAuthenticated, mode]);

  const handleClose = useCallback(() => {
    setDetailId(null);
    onClose?.();
  }, [onClose]);

  const handleDetailClose = useCallback(() => {
    setDetailId(null);
  }, []);

  const handleRemove = (scholarshipId) => {
    if (isBookmarkMode) {
      removeBookmark(scholarshipId);
    } else {
      restoreScholarship(scholarshipId);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      {/* 북마크 및 숨긴 공고 목록 */}
      <Modal
        open={open && detailId == null}
        onClose={handleClose}
        title={title}
        size="xl"
      >
        <div className="space-y-4">
          {/* 목록 안내 */}
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="flex items-center gap-2">
              {isBookmarkMode ? (
                <BookmarkIcon
                  filled
                  className="h-5 w-5 text-blue-600"
                />
              ) : (
                <EyeOffIcon
                  className="h-5 w-5 text-gray-600"
                />
              )}

              <p className="font-semibold text-gray-900">
                {isBookmarkMode
                  ? '저장한 공고'
                  : '숨긴 공고'}

                <span className="ml-2 text-blue-600">
                  {items.length}개
                </span>
              </p>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-gray-500">
              {isBookmarkMode
                ? '관심 있는 장학금 공고를 모아서 확인할 수 있어요.'
                : '숨긴 공고는 추천 목록에 표시되지 않아요. 복구하면 다시 추천 목록에 표시될 수 있어요.'}
            </p>
          </div>

          {/* 저장된 공고가 없는 경우 */}
          {items.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-gray-300 px-4 py-12 text-center">
              {isBookmarkMode ? (
                <BookmarkIcon
                  className="h-10 w-10 text-gray-300"
                />
              ) : (
                <EyeOffIcon
                  className="h-10 w-10 text-gray-300"
                />
              )}

              <p className="mt-4 font-semibold text-gray-700">
                {isBookmarkMode
                  ? '북마크한 공고가 없어요.'
                  : '숨긴 공고가 없어요.'}
              </p>

              <p className="mt-2 text-xs text-gray-500">
                {isBookmarkMode
                  ? '관심 있는 장학금의 북마크 버튼을 눌러 보세요.'
                  : '숨기기 버튼을 누른 공고가 여기에 표시돼요.'}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.scholarshipId}
                  className="rounded-xl border border-gray-200 bg-white p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-base font-bold text-gray-900">
                        {item.title || '장학금 공고'}
                      </h3>

                      <p className="mt-1 text-xs text-gray-500">
                        저장 당시 마감일{' '}
                        {item.applicationEndAt
                          ? formatDate(
                              item.applicationEndAt
                            )
                          : '정보 없음'}
                      </p>
                    </div>

                    {isBookmarkMode ? (
                      <BookmarkIcon
                        filled
                        className="h-5 w-5 shrink-0 text-blue-600"
                      />
                    ) : (
                      <EyeOffIcon
                        className="h-5 w-5 shrink-0 text-gray-400"
                      />
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    {/* 공고 상세 */}
                    <button
                      type="button"
                      onClick={() =>
                        setDetailId(item.scholarshipId)
                      }
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                    >
                      공고 상세
                    </button>

                    {/* 북마크 해제 또는 숨김 복구 */}
                    <button
                      type="button"
                      onClick={() =>
                        handleRemove(item.scholarshipId)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:bg-gray-100"
                    >
                      {isBookmarkMode ? (
                        <>
                          <BookmarkIcon className="h-4 w-4" />
                          북마크 해제
                        </>
                      ) : (
                        <>
                          <RestoreIcon />
                          공고 복구
                        </>
                      )}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="text-center text-xs leading-relaxed text-gray-400">
            저장된 공고 정보는 현재 브라우저에 보관됩니다.
            최신 공고 내용은 공고 상세에서 확인해 주세요.
          </p>
        </div>
      </Modal>

      {/* 기존 공고 상세 모달 재사용 */}
      {open && detailId != null && (
        <ScholarshipModal
          scholarshipId={detailId}
          onClose={handleDetailClose}
        />
      )}
    </>
  );
}