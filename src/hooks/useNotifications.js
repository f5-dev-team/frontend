import { useCallback, useEffect, useState } from 'react';
import { getNotifications } from '../api';
import useAuthStore from '../store/useAuthStore';
import useNotificationStore from '../store/useNotificationStore';

const REFRESH_MS = 30 * 1000;

// 로그인한 사용자의 알림 목록(API-011)과 안 읽은 개수를 가져옵니다.
// 30초마다, 그리고 'notifications:refresh' 이벤트가 오면 다시 불러옵니다.
export default function useNotifications() {
  const userId = useAuthStore((state) => state.userId);
  const role = useAuthStore((state) => state.role);
  const readIds = useNotificationStore((state) => state.readIds[userId]);
  const markRead = useNotificationStore((state) => state.markRead);

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const enabled = role === 'USER';

  const refresh = useCallback(() => {
    if (!enabled) return Promise.resolve();
    return getNotifications({ page: 0, size: 50 })
      .then((data) => {
        setItems(data.items);
        setError('');
      })
      .catch(() => setError('알림을 불러오지 못했습니다.'))
      .finally(() => setIsLoading(false));
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    window.addEventListener('notifications:refresh', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('notifications:refresh', refresh);
    };
  }, [enabled, refresh]);

  const readSet = new Set(readIds ?? []);
  const withRead = (enabled ? items : []).map((item) => ({
    ...item,
    isRead: readSet.has(item.notificationId),
  }));

  return {
    items: withRead,
    unreadCount: withRead.filter((item) => !item.isRead).length,
    isLoading,
    error,
    refresh,
    markRead: (ids) => markRead(userId, ids),
    markAllRead: () =>
      markRead(
        userId,
        items.map((item) => item.notificationId),
      ),
  };
}

// 다른 화면(예: 분석 완료)에서 알림을 바로 새로 고칠 때 호출합니다.
export const requestNotificationRefresh = () => {
  window.dispatchEvent(new Event('notifications:refresh'));
};
