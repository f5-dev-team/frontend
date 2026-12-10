// 조건 충족도 배터리 표시
// fulfillment: { met, total, ratio } 또는 null(불러오는 중)

const LEVELS = [
  { min: 1, bar: 'bg-green-500', text: 'text-green-700' },
  { min: 0.6, bar: 'bg-lime-500', text: 'text-lime-700' },
  { min: 0.3, bar: 'bg-amber-400', text: 'text-amber-700' },
  { min: 0, bar: 'bg-orange-400', text: 'text-orange-700' },
];

export default function ConditionBattery({
  fulfillment,
  size = 'md',
}) {
  if (!fulfillment) {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-gray-400">
        <span className="h-4 w-10 animate-pulse rounded-sm bg-gray-200" />
        충족도 계산 중
      </span>
    );
  }

  const { met, total, ratio } = fulfillment;

  const level =
    LEVELS.find((item) => ratio >= item.min) ??
    LEVELS[LEVELS.length - 1];

  const width = size === 'lg' ? 'w-16' : 'w-10';
  const height = size === 'lg' ? 'h-6' : 'h-4';
  const percent = Math.round(ratio * 100);

  return (
    <span
      className="inline-flex items-center gap-2"
      title={
        total > 0
          ? `필수 조건 ${total}개 중 ${met}개 충족`
          : '판정할 필수 조건이 없어요'
      }
    >
      <span
        role="meter"
        aria-label="조건 충족도"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        className={`relative inline-flex ${width} ${height} items-center rounded-sm border-2 border-gray-500 p-0.5`}
      >
        <span
          className={`h-full rounded-[1px] ${level.bar}`}
          style={{ width: `${Math.max(percent, 4)}%` }}
        />
        <span className="absolute -right-1.5 top-1/2 h-2 w-1 -translate-y-1/2 rounded-r-sm bg-gray-500" />
      </span>

      <span className={`text-xs font-semibold ${level.text}`}>
        {total > 0
          ? `조건 ${met}/${total} 충족`
          : '조건 정보 없음'}
      </span>
    </span>
  );
}
