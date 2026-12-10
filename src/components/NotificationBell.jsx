import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Link,
  useNavigate,
} from 'react-router-dom';

import useNotifications from '../hooks/useNotifications';

import {
  formatRelativeTime,
  getNotificationType,
} from '../utils/notification';

const PREVIEW_COUNT = 5;

// 상단 메뉴와 동일한 스타일의 알림 아이콘
function BellIcon({
  className = 'h-6 w-6',
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M18 9a6 6 0 0 0-12 0c0 5-1.5 7-3 8h18c-1.5-1-3-3-3-8" />
      <path d="M10 20a2 2 0 0 0 4 0" />
    </svg>
  );
}

export default function NotificationBell() {
  const navigate = useNavigate();

  const {
    items,
    unreadCount,
    isLoading,
    error,
    refresh,
    markRead,
    markAllRead,
  } = useNotifications();

  const [isOpen, setIsOpen] = useState(false);

  const wrapperRef = useRef(null);

  // 바깥 클릭 및 ESC 입력 시 닫기
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClick = (event) => {
      if (
        !wrapperRef.current?.contains(
          event.target
        )
      ) {
        setIsOpen(false);
      }
    };

    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener(
      'mousedown',
      handleClick
    );

    document.addEventListener(
      'keydown',
      handleKey
    );

    return () => {
      document.removeEventListener(
        'mousedown',
        handleClick
      );

      document.removeEventListener(
        'keydown',
        handleKey
      );
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen) {
      refresh();
    }

    setIsOpen((open) => !open);
  };

  // 모든 알림은 해당 장학금 공고 상세로 연결
  const openNotification = (item) => {
    markRead([item.notificationId]);

    setIsOpen(false);

    navigate('/notifications', {
      state: {
        scholarshipId:
          item.scholarshipId ?? null,
        notificationId:
          item.notificationId,
      },
    });
  };

  return (
    <div
      ref={wrapperRef}
      className="relative flex h-10 w-10 shrink-0 items-center justify-center"
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`알림 ${unreadCount}개 안 읽음`}
        aria-expanded={isOpen}
        title="알림"
        className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-gray-600 transition-colors hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <BellIcon />

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 min-w-[20px] rounded-full bg-red-500 px-1.5 text-center text-xs font-bold leading-5 text-white"
          >
            {unreadCount > 99
              ? '99+'
              : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">

          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <p className="font-bold text-gray-900">
              알림
            </p>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="text-xs text-blue-600 hover:underline"
              >
                모두 읽음
              </button>
            )}
          </div>

          {error && (
            <div className="border-b border-gray-100 px-4 py-3">
              <p className="text-xs text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={refresh}
                className="mt-2 text-xs font-semibold text-blue-600 hover:underline"
              >
                다시 시도
              </button>
            </div>
          )}

          {isLoading &&
            items.length === 0 &&
            !error && (
              <p className="px-4 py-8 text-center text-sm text-gray-500">
                알림을 불러오는 중...
              </p>
            )}

          {!isLoading &&
            !error &&
            items.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-gray-500">
                새 알림이 없습니다.
              </p>
            )}

          {items.length > 0 && (
            <ul className="max-h-96 divide-y divide-gray-100 overflow-y-auto">

              {items
                .slice(0, PREVIEW_COUNT)
                .map((item) => {
                  const type =
                    getNotificationType(
                      item.type
                    );

                  return (
                    <li
                      key={item.notificationId}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          openNotification(item)
                        }
                        className={`flex w-full gap-3 px-4 py-3 text-left hover:bg-gray-50 ${
                          item.isRead
                            ? ''
                            : 'bg-blue-50/60'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="text-lg"
                        >
                          {type.icon}
                        </span>

                        <span className="min-w-0 flex-1">

                          <span className="block text-xs font-semibold text-gray-500">
                            {type.label}
                          </span>

                          <span
                            className={`block break-words text-sm ${
                              item.isRead
                                ? 'text-gray-600'
                                : 'font-semibold text-gray-900'
                            }`}
                          >
                            {item.message}
                          </span>

                          <span className="block text-xs text-gray-400">
                            {formatRelativeTime(
                              item.createdAt
                            )}
                          </span>
                        </span>

                        {!item.isRead && (
                          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                        )}
                      </button>
                    </li>
                  );
                })}
            </ul>
          )}

          <Link
            to="/notifications"
            onClick={() => setIsOpen(false)}
            className="block border-t border-gray-100 py-3 text-center text-sm font-semibold text-blue-600 hover:bg-gray-50"
          >
            전체 알림 보기
          </Link>
        </div>
      )}
    </div>
  );
}