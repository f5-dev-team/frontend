// W-005: 알림 목록 페이지

import {
  useEffect,
  useState,
} from 'react';

import {
  useLocation,
  useNavigate,
} from 'react-router-dom';

import Card from '../../components/Card';
import Alert from '../../components/Alert';
import ScholarshipModal from '../../components/ScholarshipModal';

import { Button } from '../../components/ui';

import useNotifications from '../../hooks/useNotifications';

import {
  NOTIFICATION_TYPES,
  formatRelativeTime,
  getNotificationType,
} from '../../utils/notification';

const FILTERS = [
  {
    value: 'ALL',
    label: '전체',
  },

  ...Object.entries(
    NOTIFICATION_TYPES
  ).map(([value, { label }]) => ({
    value,
    label,
  })),
];

const PAGE_SIZE = 20;

function NotificationsPage() {
  const location = useLocation();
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

  const [filter, setFilter] =
    useState('ALL');

  const [page, setPage] =
    useState(0);

  const [
    openScholarshipId,
    setOpenScholarshipId,
  ] = useState(
    location.state?.scholarshipId ?? null
  );

  // 상단 알림에서 공고를 선택한 경우
  // 이미 알림 페이지에 있어도 상세 모달 표시
  useEffect(() => {
    if (location.state?.scholarshipId) {
      setOpenScholarshipId(
        location.state.scholarshipId
      );
    }
  }, [location.key, location.state]);

  const filteredItems =
    filter === 'ALL'
      ? items
      : items.filter(
          (item) => item.type === filter
        );

  const totalPages = Math.ceil(
    filteredItems.length / PAGE_SIZE
  );

  const currentPage = Math.min(
    page,
    Math.max(0, totalPages - 1)
  );

  const visibleItems =
    filteredItems.slice(
      currentPage * PAGE_SIZE,
      (currentPage + 1) * PAGE_SIZE
    );

  const handleFilter = (value) => {
    setFilter(value);
    setPage(0);
  };

  const handleClick = (item) => {
    markRead([item.notificationId]);

    if (item.scholarshipId) {
      setOpenScholarshipId(
        item.scholarshipId
      );
    }
  };

  const closeModal = () => {
    setOpenScholarshipId(null);

    navigate(location.pathname, {
      replace: true,
      state: null,
    });
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">

      {/* 상단 제목 */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">

        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            알림
          </h1>

          <p className="mt-1 text-sm text-gray-600">
            새 공고, 마감 임박, 판정 결과를
            알려 드려요.
          </p>

          <p className="mt-1 text-sm text-gray-600">
            안 읽은 알림 {unreadCount}개
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={refresh}
            disabled={isLoading}
          >
            새로고침
          </Button>

          <Button
            variant="outline"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >
            모두 읽음
          </Button>
        </div>
      </div>

      {/* 알림 종류 필터 */}
      <div
        role="tablist"
        aria-label="알림 종류"
        className="mb-4 flex flex-wrap gap-2"
      >
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={
              filter === option.value
            }
            onClick={() =>
              handleFilter(option.value)
            }
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              filter === option.value
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      {/* 알림 조회 오류 */}
      {error && (
        <Alert
          type="error"
          message={error}
          className="mb-4"
        />
      )}

      {/* 알림 목록 */}
      <Card
        padding="none"
        className="overflow-hidden"
      >
        {isLoading &&
          items.length === 0 &&
          !error && (
            <p className="p-8 text-center text-sm text-gray-500">
              알림을 불러오는 중...
            </p>
          )}

        {!isLoading &&
          !error &&
          visibleItems.length === 0 && (
            <div className="px-5 py-12 text-center">

              <span
                aria-hidden="true"
                className="text-3xl"
              >
                🔔
              </span>

              <p className="mt-3 font-semibold text-gray-800">
                {filter === 'ALL'
                  ? '아직 새로운 알림이 없어요'
                  : '해당 종류의 알림이 없어요'}
              </p>

              <p className="mt-2 text-sm text-gray-500">
                새로운 장학금 소식이 있으면
                이곳에서 확인할 수 있어요.
              </p>
            </div>
          )}

        {visibleItems.length > 0 && (
          <ul className="divide-y divide-gray-200">

            {visibleItems.map((item) => {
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
                      handleClick(item)
                    }
                    className={`flex w-full items-start gap-4 px-5 py-4 text-left hover:bg-gray-50 ${
                      item.isRead
                        ? ''
                        : 'bg-blue-50/60'
                    }`}
                  >
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${type.color}`}
                    >
                      {type.icon} {type.label}
                    </span>

                    <span className="min-w-0 flex-1">

                      <span
                        className={`block break-words ${
                          item.isRead
                            ? 'text-gray-600'
                            : 'font-semibold text-gray-900'
                        }`}
                      >
                        {item.message}
                      </span>

                      <span className="mt-1 block text-xs text-gray-400">
                        {formatRelativeTime(
                          item.createdAt
                        )}
                      </span>

                      {item.scholarshipId && (
                        <span className="mt-2 block text-xs font-semibold text-blue-600">
                          공고 상세 보기 →
                        </span>
                      )}
                    </span>

                    {!item.isRead && (
                      <span
                        className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-blue-500"
                        aria-label="안 읽음"
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* 페이지 이동 */}
      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-4">

          <Button
            variant="outline"
            disabled={currentPage === 0}
            onClick={() =>
              setPage(currentPage - 1)
            }
          >
            이전
          </Button>

          <span className="text-sm text-gray-600">
            {currentPage + 1} / {totalPages}
          </span>

          <Button
            variant="outline"
            disabled={
              currentPage >= totalPages - 1
            }
            onClick={() =>
              setPage(currentPage + 1)
            }
          >
            다음
          </Button>
        </div>
      )}

      {/* 공고 상세 모달 */}
      <ScholarshipModal
        scholarshipId={openScholarshipId}
        onClose={closeModal}
      />
    </main>
  );
}

export default NotificationsPage;