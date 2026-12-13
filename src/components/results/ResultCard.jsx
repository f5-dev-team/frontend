// 장학금 추천 결과 카드

import Card from '../Card';
import { Badge, Button } from '../ui';

import ConditionBattery from './ConditionBattery';
import ConditionRow from './ConditionRow';

import { formatDate } from '../../utils/format';

import {
  ELIGIBILITY,
  PERIOD,
  normalizeSourceUrl,
} from '../../utils/scholarship';

import {
  getConditionStatuses,
  hasAiOpinion,
  isUnstructured,
} from '../../utils/recommendation';

const toArray = (value) =>
  Array.isArray(value) ? value : [];

const RANK_STYLE = {
  1: 'bg-amber-400 text-white',
  2: 'bg-gray-400 text-white',
  3: 'bg-orange-300 text-white',
};

// 통과한 조건 (초록색)
function MetConditions({ conditions }) {
  if (conditions.length === 0) {
    return null;
  }

  const shown = conditions.slice(0, 3);
  const rest = conditions.length - shown.length;

  return (
    <div className="mt-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2.5 text-sm text-green-800">
      <p className="text-xs font-semibold">
        통과한 조건 {conditions.length}개
      </p>

      <ul className="mt-1 space-y-0.5">
        {shown.map((condition, index) => (
          <li
            key={condition.conditionId ?? index}
            className="break-words"
          >
            ✓{' '}
            {condition.description ||
              condition.sourceQuote}
          </li>
        ))}
      </ul>

      {rest > 0 && (
        <p className="mt-1 text-xs text-green-700">
          외 {rest}개는 판정 근거에서 볼 수 있어요.
        </p>
      )}
    </div>
  );
}

// 글로 된(비정형) 조건 아코디언
function UnstructuredAccordion({ conditions }) {
  if (conditions.length === 0) {
    return null;
  }

  // '자동으로 읽지 못함' 안내는 실제 조건이 아니라서 개수에서 뺀다
  // (조건 막대의 'N개 남았어요'와 숫자를 맞추기 위해)
  const count = conditions.filter(
    (condition) =>
      condition.reasonCode !== 'REQUIREMENTS_INCOMPLETE'
  ).length;

  return (
    <details className="group mt-3 rounded-lg border border-gray-200 bg-gray-50">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-semibold text-gray-700 [&::-webkit-details-marker]:hidden">
        <span>
          {count > 0
            ? `직접 확인할 조건 ${count}개`
            : '공고 원문 확인 필요'}
          {count > 0 && (
            <span className="ml-1 font-normal text-gray-500">
              (공고 문장으로만 적힌 조건)
            </span>
          )}
        </span>

        <span
          aria-hidden="true"
          className="text-gray-400 transition-transform group-open:rotate-180"
        >
          ▾
        </span>
      </summary>

      <ul className="space-y-2 border-t border-gray-200 px-3 py-3">
        {conditions.map((condition, index) => (
          <ConditionRow
            key={`text-${condition.conditionId ?? index}-${index}`}
            condition={condition}
            tone="border-gray-200 bg-white text-gray-700"
          />
        ))}
      </ul>
    </details>
  );
}

export default function ResultCard({
  item,
  detail,
  fulfillment,
  fitScore,
  rank,
  onOpenDetail,
  onOpenEvidence,
  actions,
}) {
  const eligibility =
    ELIGIBILITY[item.eligibilityStatus] ??
    ELIGIBILITY.NEEDS_REVIEW;

  const period =
    PERIOD[item.applicationPeriodStatus] ??
    PERIOD.UNKNOWN;

  const dday =
    Number.isInteger(item.dDay) && item.dDay >= 0
      ? item.dDay === 0
        ? 'D-day'
        : `D-${item.dDay}`
      : null;

  const unmetConditions = toArray(
    item.unmetConditions
  );

  const unresolvedConditions = toArray(
    item.unresolvedConditions
  );

  const profileConditions =
    unresolvedConditions.filter(
      (condition) => !isUnstructured(condition)
    );

  const textConditions =
    unresolvedConditions.filter(isUnstructured);

  const metConditions = getConditionStatuses(
    item,
    detail
  ).filter(
    (condition) =>
      condition.status === 'MET' &&
      condition.required !== false
  );

  const reasons = toArray(item.reasons);

  const sourceUrl = normalizeSourceUrl(
    item.sourceUrl
  );

  const isEligible =
    item.eligibilityStatus === 'ELIGIBLE';

  const hasConditions =
    unmetConditions.length > 0 ||
    unresolvedConditions.length > 0;

  return (
    <Card
      padding="small"
      className={`!border-2 ${eligibility.card}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {rank && (
              <span
                className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-bold ${RANK_STYLE[rank] ?? 'bg-blue-600 text-white'}`}
              >
                {rank}순위
              </span>
            )}

            <Badge variant={eligibility.badge}>
              {eligibility.label}
            </Badge>

            <Badge variant={period.badge}>
              {period.label}
            </Badge>

            {dday && (
              <Badge variant="warning">
                {dday}
              </Badge>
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

          <h3 className="break-words text-lg font-bold text-gray-900">
            {item.title}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            게시일 {item.publishedDate
              ? item.publishedDate.replace(/-/g, '.')
              : '확인 필요'}
          </p>

          <p className="mt-1 text-sm text-gray-500">
            마감 {formatDate(item.applicationEndAt)}
            {item.applicationPeriodMessage &&
              ` · ${item.applicationPeriodMessage}`}
          </p>
        </div>

        {actions && (
          <div className="flex shrink-0 items-center gap-1">
            {actions}
          </div>
        )}
      </div>

      <div className="mt-3 space-y-2">
        <ConditionBattery fulfillment={fulfillment} />

        {fitScore != null && (
          <span className="text-xs text-gray-600">
            지원 적합도{' '}
            <b className="text-gray-900">
              {fitScore}점
            </b>
          </span>
        )}
      </div>

      {isEligible && (
        <p className="mt-3 text-sm font-medium text-green-700">
          ✓{' '}
          {reasons[0] ||
            '모든 필수 지원 조건을 충족했습니다.'}
        </p>
      )}

      <MetConditions conditions={metConditions} />

      {hasConditions && (
        <ul className="mt-3 space-y-2">
          {unmetConditions.map((condition, index) => (
            <ConditionRow
              key={`unmet-${condition.conditionId ?? index}-${index}`}
              condition={condition}
              tone="border-orange-200 bg-orange-50 text-orange-800"
            />
          ))}

          {profileConditions.map((condition, index) => (
            <ConditionRow
              key={`profile-${condition.conditionId ?? index}-${index}`}
              condition={condition}
              tone="border-blue-200 bg-blue-50 text-blue-900"
            />
          ))}
        </ul>
      )}

      <UnstructuredAccordion conditions={textConditions} />

      {!isEligible && !hasConditions && (
        <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          {reasons.length > 0
            ? reasons.join(' · ')
            : '자세한 지원 자격조건은 공고 원문에서 확인해 주세요.'}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="!min-h-[38px] !py-1.5"
          onClick={() => onOpenEvidence(item)}
        >
          판정 근거 보기
        </Button>

        <Button
          variant="ghost"
          className="!min-h-[38px] !py-1.5"
          onClick={() => onOpenDetail(item)}
        >
          공고 상세
        </Button>

        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 text-sm font-semibold text-blue-600 hover:underline"
          >
            공고 원문 ↗
          </a>
        )}
      </div>
    </Card>
  );
}
