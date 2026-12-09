import { useCallback, useEffect, useMemo } from 'react';

import useAuthStore from '../store/useAuthStore';
import useScholarshipActionStore from '../store/useScholarshipActionStore';

const EMPTY_ACTIONS = Object.freeze({});

// 동일 세션의 중복 초기 조회 방지
let loadedSession = null;
let loadingSession = null;

useAuthStore.subscribe((state, previous) => {
  if (
    state.accessToken !== previous.accessToken ||
    state.userId !== previous.userId
  ) {
    loadedSession = null;
    loadingSession = null;

    useScholarshipActionStore.setState({
      userActions: {},
      loading: false,
      error: null,
    });
  }
});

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

  const actions = useScholarshipActionStore(
    (state) =>
      isAuthenticated
        ? state.userActions[String(userId)] ?? EMPTY_ACTIONS
        : EMPTY_ACTIONS
  );

  const loading = useScholarshipActionStore(
    (state) => state.loading
  );

  const error = useScholarshipActionStore(
    (state) => state.error
  );

  const loadActions = useScholarshipActionStore(
    (state) => state.loadActions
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

  // 현재 로그인 세션 확인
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

  // 로그인 세션별 서버 목록 최초 조회
  useEffect(() => {
    if (!canModify()) return;

    const sessionKey = `${userId}:${accessToken}`;

    if (
      loadedSession === sessionKey ||
      loadingSession === sessionKey
    ) {
      return;
    }

    loadingSession = sessionKey;

    loadActions(userId)
      .then((success) => {
        if (success && canModify()) {
          loadedSession = sessionKey;
        }
      })
      .finally(() => {
        if (loadingSession === sessionKey) {
          loadingSession = null;
        }
      });
  }, [
    userId,
    accessToken,
    canModify,
    loadActions,
  ]);

  // 서버 목록 수동 갱신
  const refreshActions = useCallback(async () => {
    if (!canModify()) return false;

    return loadActions(userId);
  }, [canModify, userId, loadActions]);

  // 북마크 목록
  const bookmarkedItems = useMemo(
    () =>
      Object.values(actions)
        .filter((item) => item.status === 'BOOKMARKED')
        .sort(
          (a, b) =>
            (Date.parse(b.updatedAt) || 0) -
            (Date.parse(a.updatedAt) || 0)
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
            (Date.parse(b.updatedAt) || 0) -
            (Date.parse(a.updatedAt) || 0)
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
    async (scholarship) => {
      if (!canModify()) return false;

      if (useScholarshipActionStore.getState().loading) {
        return false;
      }

      return storeToggleBookmark(userId, scholarship);
    },
    [canModify, userId, storeToggleBookmark]
  );

  // 공고 숨김
  const hideScholarship = useCallback(
    async (scholarship) => {
      if (!canModify()) return false;

      if (useScholarshipActionStore.getState().loading) {
        return false;
      }

      return storeHideScholarship(userId, scholarship);
    },
    [canModify, userId, storeHideScholarship]
  );

  // 숨긴 공고 복구
  const restoreScholarship = useCallback(
    async (scholarshipId) => {
      if (!canModify()) return false;

      if (useScholarshipActionStore.getState().loading) {
        return false;
      }

      return storeRestoreScholarship(
        userId,
        scholarshipId
      );
    },
    [canModify, userId, storeRestoreScholarship]
  );

  // 북마크 해제
  const removeBookmark = useCallback(
    async (scholarshipId) => {
      if (!canModify()) return false;

      if (useScholarshipActionStore.getState().loading) {
        return false;
      }

      return storeRemoveBookmark(
        userId,
        scholarshipId
      );
    },
    [canModify, userId, storeRemoveBookmark]
  );

  // 추천 목록에서 숨긴 공고 제외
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

    loading,
    error,
    refreshActions,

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