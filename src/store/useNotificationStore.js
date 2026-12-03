import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

// 알림 읽음 표시. 설계서 API에 '읽음 처리'가 없어서 브라우저(localStorage)에 사용자별로 저장합니다.
// { readIds: { [userId]: ['n101', ...] } }
const useNotificationStore = create(
  persist(
    (set, get) => ({
      readIds: {},

      isRead: (userId, notificationId) => (get().readIds[userId] ?? []).includes(notificationId),

      markRead: (userId, notificationIds) =>
        set((state) => {
          const current = new Set(state.readIds[userId] ?? []);
          notificationIds.forEach((id) => current.add(id));
          return { readIds: { ...state.readIds, [userId]: [...current] } };
        }),
    }),
    { name: 'notification-read', storage: createJSONStorage(() => localStorage) },
  ),
);

export default useNotificationStore;
