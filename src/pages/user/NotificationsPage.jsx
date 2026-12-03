// W-005: 알림 목록 페이지 (신규 공고, 마감 임박, 판정 결과)

import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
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
  { value: 'ALL', label: '전체' },
  ...Object.entries(NOTIFICATION_TYPES).map(([value, { label }]) => ({ value, label })),
];

function NotificationsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { items, unreadCount, isLoading, error, markRead, markAllRead } = useNotifications();
  const [filter, setFilter] = useState('ALL');
  // 상단 알림에서 공고를 눌러 들어오면 그 공고를 바로 띄웁니다.
  const [openScholarshipId, setOpenScholarshipId] = useState(location.state?.scholarshipId ?? null);

  const visibleItems = filter === 'ALL' ? items : items.filter((item) => item.type === filter);

  const handleClick = (item) => {
    markRead([item.notificationId]);
    if (item.type === 'ELIGIBLE_SCHOLARSHIP') navigate('/results');
    else setOpenScholarshipId(item.scholarshipId);
  };

  const closeModal = () => {
    setOpenScholarshipId(null);
    navigate(location.pathname, { replace: true, state: null });
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">알림</h1>
          <p className="mt-1 text-sm text-gray-600">
            새 공고, 마감 임박, 판정 결과를 알려 드려요. 안 읽은 알림 {unreadCount}개
          </p>
        </div>
        <Button variant="outline" onClick={markAllRead} disabled={unreadCount === 0}>
          모두 읽음
        </Button>
      </div>

      <div role="tablist" aria-label="알림 종류" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={filter === option.value}
            onClick={() => setFilter(option.value)}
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

      {error && <Alert type="error" message={error} className="mb-4" />}

      <Card padding="none" className="overflow-hidden">
        {isLoading && items.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">불러오는 중...</p>
        )}
        {!isLoading && visibleItems.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">표시할 알림이 없습니다.</p>
        )}
        <ul className="divide-y divide-gray-200">
          {visibleItems.map((item) => {
            const type = getNotificationType(item.type);
            return (
              <li key={item.notificationId}>
                <button
                  type="button"
                  onClick={() => handleClick(item)}
                  className={`flex w-full items-start gap-4 px-5 py-4 text-left hover:bg-gray-50 ${item.isRead ? '' : 'bg-blue-50/60'}`}
                >
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${type.color}`}
                  >
                    {type.icon} {type.label}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block ${item.isRead ? 'text-gray-600' : 'font-semibold text-gray-900'}`}
                    >
                      {item.message}
                    </span>
                    <span className="mt-1 block text-xs text-gray-400">
                      {formatRelativeTime(item.createdAt)}
                    </span>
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
      </Card>

      <ScholarshipModal scholarshipId={openScholarshipId} onClose={closeModal} />
    </main>
  );
}

export default NotificationsPage;
