import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import { getNotifications } from '../api';
import useAuthStore from '../store/useAuthStore';
import useNotificationStore from '../store/useNotificationStore';

const REFRESH_MS = 30 * 1000;
const PAGE_SIZE = 20;

// 실제 API 및 Mock 환경 모두 활성화
export const NOTIFICATIONS_ENABLED = true;

export default function useNotifications() {
  const userId = useAuthStore(
    (state) => state.userId
  );

  const role = useAuthStore(
    (state) => state.role
  );

  const accessToken = useAuthStore(
    (state) => state.accessToken
  );

  const readIds = useNotificationStore(
    (state) => state.readIds[userId]
  );

  const markRead = useNotificationStore(
    (state) => state.markRead
  );

  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const requestRef = useRef(0);

  const enabled =
    NOTIFICATIONS_ENABLED &&
    role === 'USER' &&
    userId != null &&
    Boolean(accessToken);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    const requestId = ++requestRef.current;

    const isCurrent = () => {
      const auth = useAuthStore.getState();

      return (
        requestRef.current === requestId &&
        auth.userId === userId &&
        auth.accessToken === accessToken
      );
    };

    setIsLoading(true);

    try {
      const firstPage = await getNotifications({
        page: 0,
        size: PAGE_SIZE,
      });

      if (!isCurrent()) return;

      const allItems = Array.isArray(firstPage.items)
        ? [...firstPage.items]
        : [];

      const totalPages = Number(
        firstPage.totalPages ?? 1
      );

      // 나머지 알림 페이지 조회
      for (
        let page = 1;
        page < totalPages;
        page += 1
      ) {
        if (!isCurrent()) return;

        const result = await getNotifications({
          page,
          size: PAGE_SIZE,
        });

        if (!isCurrent()) return;

        if (Array.isArray(result.items)) {
          allItems.push(...result.items);
        }
      }

      // 중복 알림 제거
      const uniqueItems = [
        ...new Map(
          allItems.map((item) => [
            String(item.notificationId),
            item,
          ])
        ).values(),
      ];

      // 최신 알림 우선 정렬
      uniqueItems.sort(
        (a, b) =>
          Date.parse(b.createdAt) -
          Date.parse(a.createdAt)
      );

      if (!isCurrent()) return;

      setItems(uniqueItems);
      setError('');
    } catch (error) {
      if (!isCurrent()) return;

      setError(
        error.response?.data?.detail ||
          '알림을 불러오지 못했습니다.'
      );
    } finally {
      if (isCurrent()) {
        setIsLoading(false);
      }
    }
  }, [enabled, userId, accessToken]);

  useEffect(() => {
    setItems([]);
    setError('');

    if (!enabled) {
      setIsLoading(false);
      return undefined;
    }

    refresh();

    const timer = setInterval(
      refresh,
      REFRESH_MS
    );

    window.addEventListener(
      'notifications:refresh',
      refresh
    );

    return () => {
      requestRef.current += 1;

      clearInterval(timer);

      window.removeEventListener(
        'notifications:refresh',
        refresh
      );
    };
  }, [enabled, refresh]);

  // 읽음 상태는 사용자별 브라우저 저장값 사용
  const readSet = new Set(
    (readIds ?? []).map(String)
  );

  const withRead = (enabled ? items : []).map(
    (item) => ({
      ...item,
      isRead: readSet.has(
        String(item.notificationId)
      ),
    })
  );

  return {
    items: withRead,

    unreadCount: withRead.filter(
      (item) => !item.isRead
    ).length,

    isLoading: enabled && isLoading,

    error: enabled ? error : '',

    refresh,

    markRead: (ids) => {
      if (enabled) {
        markRead(
          userId,
          ids.map(String)
        );
      }
    },

    markAllRead: () => {
      if (enabled) {
        markRead(
          userId,
          items.map((item) =>
            String(item.notificationId)
          )
        );
      }
    },
  };
}

// 추천 결과 등 다른 화면에서 알림 갱신 요청
export const requestNotificationRefresh = () => {
  if (!NOTIFICATIONS_ENABLED) return;

  window.dispatchEvent(
    new Event('notifications:refresh')
  );
};