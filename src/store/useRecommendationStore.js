import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import useAuthStore from './useAuthStore';

// 마지막으로 완료한 분석 정보 및 추천 결과 저장
const useRecommendationStore = create(
  persist(
    (set) => ({
      userId: null,
      analysisId: null,
      items: [],
      savedAt: null,

      saveItems: (userId, items, analysisId = null) =>
        set({
          userId: String(userId),

          analysisId:
            analysisId != null
              ? String(analysisId)
              : null,

          items: (Array.isArray(items) ? items : []).map(
            (item) => ({
              scholarshipId: item.scholarshipId,
              title: item.title,
              applicationStartAt:
                item.applicationStartAt ?? null,
              applicationEndAt:
                item.applicationEndAt ?? null,
              applicationPeriodText:
                item.applicationPeriodText ?? null,
              eligibilityStatus:
                item.eligibilityStatus ?? null,
              dDay: item.dDay ?? null,
            })
          ),

          savedAt: new Date().toISOString(),
        }),

      clear: () =>
        set({
          userId: null,
          analysisId: null,
          items: [],
          savedAt: null,
        }),
    }),
    {
      name: 'janghakfit-recommendations',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);

// 계정 변경 및 로그아웃 시 이전 분석 정보 제거
useAuthStore.subscribe((state, previous) => {
  if (state.userId !== previous.userId) {
    useRecommendationStore.getState().clear();
  }
});

export default useRecommendationStore;