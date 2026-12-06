// 1·2·3순위 추천 (조건 충족도·지원 적합도 기준)

import { Badge } from '../ui';

import ConditionBattery from './ConditionBattery';

import {
  ELIGIBILITY,
  getDday,
} from '../../utils/scholarship';

const MEDAL = {
  1: 'border-amber-300 bg-amber-50',
  2: 'border-gray-300 bg-gray-50',
  3: 'border-orange-200 bg-orange-50',
};

const RANK_BADGE = {
  1: 'bg-amber-400',
  2: 'bg-gray-400',
  3: 'bg-orange-300',
};

export default function TopRecommendations({
  items,
  fulfillmentOf,
  scoreOf,
  onOpenEvidence,
  onOpenDetail,
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section
      aria-label="추천 순위"
      className="mb-6"
    >
      <div className="mb-3 flex items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900">
          지금 지원하기 좋은 장학금
        </h2>

        <p className="text-xs text-gray-500">
          판정 결과 · 조건 충족도 · 마감일 기준
        </p>
      </div>

      <ol className="grid gap-3 sm:grid-cols-3">
        {items.map((item, index) => {
          const rank = index + 1;

          const eligibility =
            ELIGIBILITY[item.eligibilityStatus] ??
            ELIGIBILITY.NEEDS_REVIEW;

          const dday =
            item.applicationPeriodStatus === 'OPEN'
              ? getDday(item.applicationEndAt)
              : null;

          return (
            <li
              key={item.scholarshipId}
              className={`flex min-w-0 flex-col rounded-2xl border-2 p-4 ${MEDAL[rank]}`}
            >
              <div className="mb-2 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold text-white ${RANK_BADGE[rank]}`}
                >
                  {rank}순위
                </span>

                <Badge variant={eligibility.badge}>
                  {eligibility.label}
                </Badge>

                {dday && (
                  <Badge variant="warning">
                    {dday}
                  </Badge>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenDetail(item)}
                className="line-clamp-2 break-words text-left font-bold text-gray-900 hover:underline"
              >
                {item.title}
              </button>

              <div className="mt-auto space-y-2 pt-3">
                <ConditionBattery
                  fulfillment={fulfillmentOf(item)}
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-gray-600">
                    적합도{' '}
                    <b className="text-gray-900">
                      {scoreOf(item)}점
                    </b>
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenEvidence(item)}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    판정 근거 →
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
