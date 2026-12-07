import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// 공고 ID를 문자열로 통일
const normalizeId = (id) => String(id);

// 사용자별 북마크 및 숨김 상태 관리
const useScholarshipActionStore = create(
  persist(
    (set, get) => ({
      userActions: {},

      // 북마크 여부 확인
      isBookmarked: (userId, scholarshipId) => {
        if (userId == null || scholarshipId == null) {
          return false;
        }

        const actions =
          get().userActions[normalizeId(userId)] ?? {};

        return (
          actions[normalizeId(scholarshipId)]?.status ===
          'BOOKMARKED'
        );
      },

      // 숨김 여부 확인
      isHidden: (userId, scholarshipId) => {
        if (userId == null || scholarshipId == null) {
          return false;
        }

        const actions =
          get().userActions[normalizeId(userId)] ?? {};

        return (
          actions[normalizeId(scholarshipId)]?.status ===
          'HIDDEN'
        );
      },

      // 북마크 등록 및 해제
      toggleBookmark: (userId, scholarship) => {
        if (
          userId == null ||
          scholarship?.scholarshipId == null
        ) {
          return;
        }

        const userKey = normalizeId(userId);
        const scholarshipKey = normalizeId(
          scholarship.scholarshipId
        );

        set((state) => {
          const actions = {
            ...(state.userActions[userKey] ?? {}),
          };

          const current = actions[scholarshipKey];

          // 숨긴 공고는 북마크할 수 없음 (복구 후 가능)
          if (current?.status === 'HIDDEN') {
            return state;
          }

          if (current?.status === 'BOOKMARKED') {
            delete actions[scholarshipKey];
          } else {
            actions[scholarshipKey] = {
              scholarshipId: scholarship.scholarshipId,
              title: scholarship.title ?? '장학금 공고',
              applicationEndAt:
                scholarship.applicationEndAt ?? null,
              status: 'BOOKMARKED',
              updatedAt: new Date().toISOString(),
            };
          }

          return {
            userActions: {
              ...state.userActions,
              [userKey]: actions,
            },
          };
        });
      },

      // 공고 숨기기
      hideScholarship: (userId, scholarship) => {
        if (
          userId == null ||
          scholarship?.scholarshipId == null
        ) {
          return;
        }

        const userKey = normalizeId(userId);
        const scholarshipKey = normalizeId(
          scholarship.scholarshipId
        );

        set((state) => {
          // 북마크한 공고는 숨길 수 없음 (북마크 해제 후 가능)
          if (
            state.userActions[userKey]?.[scholarshipKey]
              ?.status === 'BOOKMARKED'
          ) {
            return state;
          }

          return {
          userActions: {
            ...state.userActions,

            [userKey]: {
              ...(state.userActions[userKey] ?? {}),

              [scholarshipKey]: {
                scholarshipId: scholarship.scholarshipId,
                title: scholarship.title ?? '장학금 공고',
                applicationEndAt:
                  scholarship.applicationEndAt ?? null,
                status: 'HIDDEN',
                updatedAt: new Date().toISOString(),
              },
            },
          },
          };
        });
      },

      // 숨긴 공고 복구
      restoreScholarship: (userId, scholarshipId) => {
        if (userId == null || scholarshipId == null) {
          return;
        }

        const userKey = normalizeId(userId);
        const scholarshipKey = normalizeId(scholarshipId);

        set((state) => {
          const actions = {
            ...(state.userActions[userKey] ?? {}),
          };

          if (actions[scholarshipKey]?.status !== 'HIDDEN') {
            return state;
          }

          delete actions[scholarshipKey];

          return {
            userActions: {
              ...state.userActions,
              [userKey]: actions,
            },
          };
        });
      },

      // 북마크 해제
      removeBookmark: (userId, scholarshipId) => {
        if (userId == null || scholarshipId == null) {
          return;
        }

        const userKey = normalizeId(userId);
        const scholarshipKey = normalizeId(scholarshipId);

        set((state) => {
          const actions = {
            ...(state.userActions[userKey] ?? {}),
          };

          if (
            actions[scholarshipKey]?.status !== 'BOOKMARKED'
          ) {
            return state;
          }

          delete actions[scholarshipKey];

          return {
            userActions: {
              ...state.userActions,
              [userKey]: actions,
            },
          };
        });
      },
    }),

    {
      name: 'janghakfit-scholarship-actions',

      storage: createJSONStorage(() => localStorage),

      partialize: (state) => ({
        userActions: state.userActions,
      }),
    }
  )
);

export default useScholarshipActionStore;