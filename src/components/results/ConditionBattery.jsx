// 조건 충족도 막대 (필수 조건 하나가 한 칸, 부모 폭을 모두 사용)
// fulfillment: { met, total, ratio } 또는 null(불러오는 중)

export default function ConditionBattery({ fulfillment }) {
  if (!fulfillment) {
    return (
      <div className="w-full text-sm text-gray-500">
        충족도 계산 중
        <div className="mt-1.5 h-2.5 w-full animate-pulse rounded-full bg-gray-200" />
      </div>
    );
  }

  const { met, total } = fulfillment;

  if (total === 0) {
    return (
      <div className="w-full text-sm font-semibold text-gray-600">
        조건 정보 없음
        <div className="mt-1.5 h-2.5 w-full rounded-full bg-gray-200" />
      </div>
    );
  }

  const isFull = met === total;
  const filled = isFull ? 'bg-green-600' : 'bg-blue-600';
  const empty = 'bg-blue-100';

  return (
    <div className="w-full">
      <div className="mb-1.5 flex flex-wrap justify-between gap-x-2 text-sm font-bold">
        <span className="text-gray-900">
          조건 {met}/{total} 충족
        </span>

        <span
          className={
            isFull ? 'text-green-700' : 'text-blue-700'
          }
        >
          {isFull
            ? '모두 충족했어요'
            : `${total - met}개 남았어요`}
        </span>
      </div>

      <div
        role="meter"
        aria-label="조건 충족도"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={met}
        aria-valuetext={`필수 조건 ${total}개 중 ${met}개 충족`}
        className={`flex w-full overflow-hidden rounded-full ${total > 12 ? 'gap-0.5' : 'gap-1'}`}
      >
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`h-2.5 min-w-0 flex-1 ${index < met ? filled : empty}`}
          />
        ))}
      </div>
    </div>
  );
}
