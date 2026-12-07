import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import useAuthStore from './useAuthStore';

// 마지막으로 불러온 추천 결과 요약 (캘린더 화면에서 사용)
// 로그인 정보처럼 sessionStorage에 두어 브라우저를 닫으면 지워진다.
const useRecommendationStore = create(
  persist(
    (set) => ({
      userId: null,
      items: [],
      savedAt: null,

      saveItems: (userId, items) =>
        set({
          userId: String(userId),
          items: (Array.isArray(items) ? items : []).map(
            (item) => ({
              scholarshipId: item.scholarshipId,
              title: item.title,
              applicationEndAt: item.applicationEndAt ?? null,
              eligibilityStatus: item.eligibilityStatus ?? null,
            })
          ),
          savedAt: new Date().toISOString(),
        }),

      clear: () => set({ userId: null, items: [], savedAt: null }),
    }),
    {
      name: 'janghakfit-recommendations',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);

// 계정이 바뀌거나 로그아웃하면 지운다.
useAuthStore.subscribe((state, previous) => {
  if (state.userId !== previous.userId) {
    useRecommendationStore.getState().clear();
  }
});

export default useRecommendationStore;
