import { create } from 'zustand';

import {
  getBookmarks,
  getHiddenScholarships,
  addBookmark,
  removeBookmark as removeBookmarkApi,
  hideScholarship as hideScholarshipApi,
  restoreScholarship as restoreScholarshipApi,
} from '../api';

import useAuthStore from './useAuthStore';

const normalizeId = (id) => String(id);

const pendingRequests = new Set();

const getSession = (userId) => {
  const auth = useAuthStore.getState();

  if (
    userId == null ||
    auth.role !== 'USER' ||
    String(auth.userId) !== String(userId) ||
    !auth.accessToken
  ) {
    return null;
  }

  return auth.accessToken;
};

const isSameSession = (userId, token) =>
  Boolean(token) && getSession(userId) === token;

// 서버 목록 전체 조회
const fetchAll = async (fetchPage) => {
  const items = [];
  let page = 0;

  while (true) {
    const result = await fetchPage({
      page,
      size: 100,
    });

    if (Array.isArray(result)) {
      return result;
    }

    if (!Array.isArray(result?.items)) {
      throw new Error('공고 목록 응답 형식이 올바르지 않습니다.');
    }

    items.push(...result.items);

    page += 1;

    if (page >= (result.totalPages ?? 1)) {
      break;
    }
  }

  return items;
};

const normalizeItem = (item, status) => ({
  ...item,
  scholarshipId: item.scholarshipId,
  title: item.title ?? '장학금 공고',
  applicationEndAt: item.applicationEndAt ?? null,
  status,
  updatedAt:
    item.updatedAt ??
    item.bookmarkedAt ??
    item.hiddenAt ??
    item.createdAt ??
    null,
});

const useScholarshipActionStore = create((set, get) => ({
  userActions: {},
  loading: false,
  error: null,

  // 서버에 저장된 북마크 및 숨김 목록 조회
  loadActions: async (userId) => {
    const token = getSession(userId);

    if (!token) return false;

    const userKey = normalizeId(userId);

    set({ loading: true, error: null });

    try {
      const [bookmarks, hidden] = await Promise.all([
        fetchAll(getBookmarks),
        fetchAll(getHiddenScholarships),
      ]);

      if (!isSameSession(userId, token)) {
        return false;
      }

      const actions = {};

      for (const item of bookmarks) {
        if (item.scholarshipId == null) continue;

        actions[normalizeId(item.scholarshipId)] =
          normalizeItem(item, 'BOOKMARKED');
      }

      for (const item of hidden) {
        if (item.scholarshipId == null) continue;

        actions[normalizeId(item.scholarshipId)] =
          normalizeItem(item, 'HIDDEN');
      }

      set((state) => ({
        userActions: {
          ...state.userActions,
          [userKey]: actions,
        },
        loading: false,
        error: null,
      }));

      return true;
    } catch (error) {
      if (isSameSession(userId, token)) {
        set({
          loading: false,
          error:
            error.response?.data?.detail ??
            error.message ??
            '공고 목록을 불러오지 못했습니다.',
        });
      }

      return false;
    }
  },

  // 북마크 여부 확인
  isBookmarked: (userId, scholarshipId) =>
    get().userActions[normalizeId(userId)]?.[
      normalizeId(scholarshipId)
    ]?.status === 'BOOKMARKED',

  // 숨김 여부 확인
  isHidden: (userId, scholarshipId) =>
    get().userActions[normalizeId(userId)]?.[
      normalizeId(scholarshipId)
    ]?.status === 'HIDDEN',

  // 공통 서버 상태 변경 처리
  changeAction: async (
    userId,
    scholarshipId,
    operation
  ) => {
    const token = getSession(userId);

    if (!token || scholarshipId == null) {
      return false;
    }

    const requestKey =
      `${userId}:${scholarshipId}`;

    if (pendingRequests.has(requestKey)) {
      return false;
    }

    pendingRequests.add(requestKey);

    set({ error: null });

    try {
      await operation();

      if (!isSameSession(userId, token)) {
        return false;
      }

      await get().loadActions(userId);

      return true;
    } catch (error) {
      if (!isSameSession(userId, token)) {
        return false;
      }

      const conflict =
        error.response?.status === 409;

      const message = conflict
        ? '북마크와 숨김은 동시에 설정할 수 없습니다. 기존 상태를 먼저 해제해 주세요.'
        : error.response?.data?.detail ??
          '공고 상태 변경에 실패했습니다.';

      if (conflict) {
        await get().loadActions(userId);
      }

      set({ error: message });

      window.alert(message);

      return false;
    } finally {
      pendingRequests.delete(requestKey);
    }
  },

  // 북마크 등록 및 해제
  toggleBookmark: async (userId, scholarship) => {
    const scholarshipId = scholarship?.scholarshipId;

    if (scholarshipId == null) return false;

    if (get().isHidden(userId, scholarshipId)) {
      return false;
    }

    return get().changeAction(
      userId,
      scholarshipId,
      () =>
        get().isBookmarked(userId, scholarshipId)
          ? removeBookmarkApi(scholarshipId)
          : addBookmark(scholarshipId)
    );
  },

  // 공고 숨김
  hideScholarship: async (userId, scholarship) => {
    const scholarshipId = scholarship?.scholarshipId;

    if (scholarshipId == null) return false;

    if (get().isBookmarked(userId, scholarshipId)) {
      return false;
    }

    return get().changeAction(
      userId,
      scholarshipId,
      () => hideScholarshipApi(scholarshipId)
    );
  },

  // 숨긴 공고 복구
  restoreScholarship: (userId, scholarshipId) =>
    get().changeAction(
      userId,
      scholarshipId,
      () => restoreScholarshipApi(scholarshipId)
    ),

  // 북마크 해제
  removeBookmark: (userId, scholarshipId) =>
    get().changeAction(
      userId,
      scholarshipId,
      () => removeBookmarkApi(scholarshipId)
    ),
}));

export default useScholarshipActionStore;