// 1·2·3순위 추천 (조건 충족도·지원 적합도 기준)

import { Badge } from '../ui';

import ConditionBattery from './ConditionBattery';
import ScholarshipActionButtons from '../ScholarshipActionButtons';

import {
  ELIGIBILITY,
} from '../../utils/scholarship';
import { hasAiOpinion } from '../../utils/recommendation';

// 순위별 강조 색상
const RANK_STYLES = {
  1: {
    border: 'border-[#e5d6a9]',
    accent: 'bg-[#c5a059]',
    text: 'text-[#997326]',
  },

  2: {
    border: 'border-[#d1d5db]',
    accent: 'bg-[#a8b0bc]',
    text: 'text-[#6b7280]',
  },

  3: {
    border: 'border-[#e3c8b4]',
    accent: 'bg-[#bd9274]',
    text: 'text-[#99694b]',
  },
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
      {/* 추천 영역 제목 */}
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <h2 className="text-lg font-bold text-gray-900">
          지금 지원하기 좋은 장학금
        </h2>

        <p className="text-xs text-gray-500">
          판정 결과 · 조건 충족도 · 마감일 기준
        </p>
      </div>

      {/* 상위 추천 카드 */}
      <ol className="grid gap-3 sm:grid-cols-3">
        {items.map((item, index) => {
          const rank = index + 1;

          const rankStyle =
            RANK_STYLES[rank] ?? RANK_STYLES[3];

          const eligibility =
            ELIGIBILITY[item.eligibilityStatus] ??
            ELIGIBILITY.NEEDS_REVIEW;

          const dday =
            Number.isInteger(item.dDay) && item.dDay >= 0
              ? item.dDay === 0
                ? 'D-day'
                : `D-${item.dDay}`
              : null;

          return (
            <li
              key={item.scholarshipId}
              className={`flex min-w-0 flex-col overflow-hidden rounded-xl border bg-white ${rankStyle.border}`}
            >
              {/* 순위별 상단 강조선 */}
              <div
                aria-hidden="true"
                className={`h-1 ${rankStyle.accent}`}
              />

              <div className="flex flex-1 flex-col p-4">
                {/* 추천 순위 및 관리 버튼 */}
                <div className="mb-3 flex items-center justify-between gap-1">
                  <span
                    className={`shrink-0 text-sm font-semibold ${rankStyle.text}`}
                  >
                    추천 {rank}순위
                  </span>

                  <ScholarshipActionButtons
                    scholarship={item}
                  />
                </div>

                {/* 장학금 제목 */}
                <button
                  type="button"
                  onClick={() => onOpenDetail(item)}
                  title={item.title}
                  className="line-clamp-2 min-h-[48px] break-words text-left text-base font-bold leading-6 text-gray-900 hover:text-blue-600"
                >
                  {item.title}
                </button>

                <p className="mt-2 text-xs text-gray-500">
  게시일 {item.publishedDate
    ? item.publishedDate.replace(/-/g, '.')
    : '확인 필요'}
</p>
{/* 판정 상태 및 마감일 */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant={eligibility.badge}>
                    {eligibility.label}
                  </Badge>

                  {dday && (
                    <span className="text-xs font-semibold text-gray-500">
                      {dday}
                    </span>
                  )}

                  {hasAiOpinion(item) && (
                    <Badge
                      variant="ai"
                      title="AI가 공고 원문을 읽고 남긴 의견이 있어요. 판정 근거 보기에서 확인할 수 있어요."
                    >
                      AI 의견
                    </Badge>
                  )}
                </div>

                {/* 지원 적합도 및 조건 충족도 */}
                <div className="mt-auto pt-4">
                  <div className="border-t border-gray-100 pt-4">
                    <p className="text-xs font-medium text-gray-500">
                      지원 적합도
                    </p>

                    <div className="mt-1 flex items-baseline gap-1">
                      <span className="text-3xl font-bold tracking-tight text-gray-900">
                        {scoreOf(item)}
                      </span>

                      <span className="text-sm text-gray-500">
                        점
                      </span>
                    </div>

                    <div className="mt-3">
                      <ConditionBattery
                        fulfillment={fulfillmentOf(item)}
                      />
                    </div>
                  </div>

                  {/* 판정 근거 */}
                  <button
                    type="button"
                    onClick={() => onOpenEvidence(item)}
                    className="mt-4 flex w-full items-center justify-between border-t border-gray-100 pt-3 text-left text-sm font-semibold text-blue-600 transition-colors hover:text-blue-800"
                  >
                    <span>판정 근거 보기</span>

                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="m9 18 6-6-6-6" />
                    </svg>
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