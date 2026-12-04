import { formatDate } from './format';

// 알림 종류(API-011 type)별 표시 정보
export const NOTIFICATION_TYPES = {
  NEW_SCHOLARSHIP: { label: '신규 공고', icon: '📢', color: 'bg-blue-100 text-blue-700' },
  DEADLINE_APPROACHING: { label: '마감 임박', icon: '⏰', color: 'bg-orange-100 text-orange-700' },
  ELIGIBLE_SCHOLARSHIP: { label: '판정 결과', icon: '✅', color: 'bg-green-100 text-green-700' },
};

export const getNotificationType = (type) =>
  NOTIFICATION_TYPES[type] ?? { label: '알림', icon: '🔔', color: 'bg-gray-100 text-gray-700' };

// '2026-11-03T09:00:00+09:00' → '방금 전', '3시간 전', '2일 전', '2026-11-03'
export const formatRelativeTime = (iso, now = Date.now()) => {
  if (!iso) return '';
  const diffMinutes = Math.floor((now - Date.parse(iso)) / 60000);
  if (diffMinutes < 1) return '방금 전';
  if (diffMinutes < 60) return `${diffMinutes}분 전`;
  if (diffMinutes < 60 * 24) return `${Math.floor(diffMinutes / 60)}시간 전`;
  if (diffMinutes < 60 * 24 * 7) return `${Math.floor(diffMinutes / (60 * 24))}일 전`;
  return formatDate(iso);
};
