import { useCallback, useMemo } from 'react';

import useAuthStore from '../store/useAuthStore';
import useScholarshipActionStore from '../store/useScholarshipActionStore';

// 빈 객체의 참조를 유지하여 불필요한 렌더링 방지
const EMPTY_ACTIONS = Object.freeze({});

export default function useScholarshipActions() {
  const userId = useAuthStore((state) => state.userId);
  const role = useAuthStore((state) => state.role);
  const accessToken = useAuthStore(
    (state) => state.accessToken
  );

  const isAuthenticated =
    role === 'USER' &&
    userId != null &&
    Boolean(accessToken);

  // 현재 로그인한 사용자의 상태만 조회
  const actions = useScholarshipActionStore(
    (state) =>
      isAuthenticated
        ? state.userActions[String(userId)] ?? EMPTY_ACTIONS
        : EMPTY_ACTIONS
  );

  const storeToggleBookmark = useScholarshipActionStore(
    (state) => state.toggleBookmark
  );

  const storeHideScholarship = useScholarshipActionStore(
    (state) => state.hideScholarship
  );

  const storeRestoreScholarship = useScholarshipActionStore(
    (state) => state.restoreScholarship
  );

  const storeRemoveBookmark = useScholarshipActionStore(
    (state) => state.removeBookmark
  );

  // 실행 시점에도 동일한 로그인 세션인지 확인
  const canModify = useCallback(() => {
    const auth = useAuthStore.getState();

    return (
      isAuthenticated &&
      auth.role === 'USER' &&
      auth.userId === userId &&
      auth.accessToken === accessToken &&
      (!auth.expiresAt || Date.now() < auth.expiresAt)
    );
  }, [isAuthenticated, userId, accessToken]);

  // 북마크한 공고 목록
  const bookmarkedItems = useMemo(
    () =>
      Object.values(actions)
        .filter((item) => item.status === 'BOOKMARKED')
        .sort(
          (a, b) =>
            Date.parse(b.updatedAt) -
            Date.parse(a.updatedAt)
        ),
    [actions]
  );

  // 숨긴 공고 목록
  const hiddenItems = useMemo(
    () =>
      Object.values(actions)
        .filter((item) => item.status === 'HIDDEN')
        .sort(
          (a, b) =>
            Date.parse(b.updatedAt) -
            Date.parse(a.updatedAt)
        ),
    [actions]
  );

  // 북마크 여부 확인
  const isBookmarked = useCallback(
    (scholarshipId) =>
      scholarshipId != null &&
      actions[String(scholarshipId)]?.status ===
        'BOOKMARKED',
    [actions]
  );

  // 숨김 여부 확인
  const isHidden = useCallback(
    (scholarshipId) =>
      scholarshipId != null &&
      actions[String(scholarshipId)]?.status ===
        'HIDDEN',
    [actions]
  );

  // 북마크 등록 및 해제
  const toggleBookmark = useCallback(
    (scholarship) => {
      if (!canModify()) return;

      storeToggleBookmark(userId, scholarship);
    },
    [canModify, userId, storeToggleBookmark]
  );

  // 공고 숨기기
  const hideScholarship = useCallback(
    (scholarship) => {
      if (!canModify()) return;

      storeHideScholarship(userId, scholarship);
    },
    [canModify, userId, storeHideScholarship]
  );

  // 숨긴 공고 복구
  const restoreScholarship = useCallback(
    (scholarshipId) => {
      if (!canModify()) return;

      storeRestoreScholarship(userId, scholarshipId);
    },
    [canModify, userId, storeRestoreScholarship]
  );

  // 북마크 해제
  const removeBookmark = useCallback(
    (scholarshipId) => {
      if (!canModify()) return;

      storeRemoveBookmark(userId, scholarshipId);
    },
    [canModify, userId, storeRemoveBookmark]
  );

  // 추천 결과에서 숨긴 공고 제외
  const filterVisibleItems = useCallback(
    (items) =>
      Array.isArray(items)
        ? items.filter(
            (item) => !isHidden(item.scholarshipId)
          )
        : [],
    [isHidden]
  );

  return {
    isAuthenticated,

    bookmarkedItems,
    hiddenItems,

    bookmarkCount: bookmarkedItems.length,
    hiddenCount: hiddenItems.length,

    isBookmarked,
    isHidden,

    toggleBookmark,
    hideScholarship,
    restoreScholarship,
    removeBookmark,

    filterVisibleItems,
  };
}