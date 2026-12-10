// 마감까지 남은 날 (한국 날짜 기준). 지났으면 음수, 날짜 없으면 null
const DAY_MS = 24 * 60 * 60 * 1000;
const toKoreaDay = (ms) => Math.floor((ms + 9 * 60 * 60 * 1000) / DAY_MS);

export const daysLeft = (iso, now = Date.now()) => {
  const end = Date.parse(iso);
  if (!Number.isFinite(end)) return null;
  return toKoreaDay(end) - toKoreaDay(now);
};

// D-day 배지 문구와 색
export const deadlineBadge = (iso) => {
  const left = daysLeft(iso);
  if (left == null) return null;
  if (left < 0) return { label: '마감', className: 'bg-gray-100 text-gray-400' };
  if (left === 0) return { label: 'D-Day', className: 'bg-red-500 text-white' };
  if (left <= 3) return { label: `D-${left}`, className: 'bg-red-50 text-red-600 ring-1 ring-red-200' };
  if (left <= 7) return { label: `D-${left}`, className: 'bg-orange-50 text-orange-600 ring-1 ring-orange-200' };
  return { label: `D-${left}`, className: 'bg-blue-50 text-blue-600 ring-1 ring-blue-100' };
};
