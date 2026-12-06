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

  // 북마크 해제 예정 공고 ID
  // 모달을 닫기 전까지 실제 저장 상태는 변경하지 않음
  const [pendingRemoveIds, setPendingRemoveIds] =
    useState([]);

  const isBookmarkMode = mode === 'BOOKMARKED';

  const items = isBookmarkMode
    ? bookmarkedItems
    : hiddenItems;

  const title = isBookmarkMode
    ? '북마크한 공고'
    : '숨긴 공고';

  // 모달 종료 또는 인증 해제 시 임시 상태 초기화
  useEffect(() => {
    if (!open || !isAuthenticated) {
      setDetailId(null);
      setPendingRemoveIds([]);
    }
  }, [open, isAuthenticated, mode]);

  // 북마크 목록 모달을 닫을 때 실제 해제 적용
  const handleClose = useCallback(() => {
    if (isBookmarkMode && isAuthenticated) {
      pendingRemoveIds.forEach((scholarshipId) => {
        removeBookmark(scholarshipId);
      });
    }

    setPendingRemoveIds([]);
    setDetailId(null);
    onClose?.();
  }, [
    isBookmarkMode,
    isAuthenticated,
    pendingRemoveIds,
    removeBookmark,
    onClose,
  ]);

  // 공고 상세에서 돌아올 때 임시 해제 상태 유지
  const handleDetailClose = useCallback(() => {
    setDetailId(null);
  }, []);

  // 북마크 해제 예정 상태 확인
  const isPendingRemove = (scholarshipId) =>
    pendingRemoveIds.some(
      (id) => String(id) === String(scholarshipId)
    );

  // 북마크 해제 예약 또는 취소
  const togglePendingRemove = (scholarshipId) => {
    setPendingRemoveIds((previous) => {
      const exists = previous.some(
        (id) => String(id) === String(scholarshipId)
      );

      if (exists) {
        return previous.filter(
          (id) => String(id) !== String(scholarshipId)
        );
      }

      return [...previous, scholarshipId];
    });
  };

  const handleRemove = (scholarshipId) => {
    if (isBookmarkMode) {
      // 북마크 해제는 모달 종료 시 적용
      togglePendingRemove(scholarshipId);
    } else {
      // 숨긴 공고 복구는 기존처럼 즉시 적용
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

            {isBookmarkMode && (
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                북마크 해제는 창을 닫으면 적용돼요.
              </p>
            )}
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
              {items.map((item) => {
                const pending =
                  isBookmarkMode &&
                  isPendingRemove(item.scholarshipId);

                return (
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
                          filled={!pending}
                          className={`h-5 w-5 shrink-0 ${
                            pending
                              ? 'text-gray-400'
                              : 'text-blue-600'
                          }`}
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
                        aria-pressed={
                          isBookmarkMode
                            ? pending
                            : undefined
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                          isBookmarkMode
                            ? pending
                              ? 'border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100'
                              : 'border-gray-200 text-gray-600 hover:bg-gray-100'
                            : 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                        }`}
                      >
                        {isBookmarkMode ? (
                          pending ? (
                            <>
                              <RestoreIcon />
                              해제 취소
                            </>
                          ) : (
                            <>
                              <BookmarkIcon className="h-4 w-4" />
                              북마크 해제
                            </>
                          )
                        ) : (
                          <>
                            <RestoreIcon />
                            공고 복구
                          </>
                        )}
                      </button>

                      {/* 북마크 해제 예정 표시 */}
                      {pending && (
                        <span className="text-xs text-gray-500">
                          해제 예정
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {/* 해제 예정 공고 개수 안내 */}
          {isBookmarkMode &&
            pendingRemoveIds.length > 0 && (
              <p
                role="status"
                className="rounded-lg bg-gray-50 px-3 py-2.5 text-xs leading-relaxed text-gray-600"
              >
                창을 닫으면{' '}
                <span className="font-semibold">
                  {pendingRemoveIds.length}개
                </span>
                의 공고가 북마크에서 해제돼요.
              </p>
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