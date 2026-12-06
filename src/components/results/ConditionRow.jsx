// 조건 한 줄 표시 (추천 카드·판정 근거 모달 공용)

import { Link } from 'react-router-dom';

import { getReasonMessage } from '../../utils/scholarship';

import { isUnstructured } from '../../utils/recommendation';

import {
  FIELD_LABELS,
  formatGap,
  formatValue,
} from '../../utils/conditionFormat';

// 판정 조건 표시
export default function ConditionRow({
  condition,
  tone,
}) {
  const reasonCode =
    condition.reasonCode;

  const message =
    getReasonMessage(condition);

  const gap = formatGap(condition);

  const missingProfile =
    reasonCode === 'PROFILE_VALUE_MISSING';

  const unmetCondition =
    reasonCode === 'CONDITION_NOT_MET';

  const requiresNoticeReview =
    isUnstructured(condition);

  const fieldLabel =
    FIELD_LABELS[condition.field];

  return (
    <li
      className={`rounded-lg border px-3 py-3 text-sm ${tone}`}
    >
      {fieldLabel && (
        <p className="mb-1 text-xs font-medium opacity-75">
          {fieldLabel}
        </p>
      )}

      <p className="font-semibold">
        {condition.expectedDescription ||
          '지원 자격조건 확인 필요'}
      </p>

      {!requiresNoticeReview && (
        <p className="mt-1 text-xs opacity-80">
          내 정보:{' '}
          {formatValue(
            condition.actualValue,
            condition.unit,
            condition.field
          )}

          {unmetCondition &&
            gap &&
            ` · ${gap} 차이`}
        </p>
      )}

      {message && (
        <p className="mt-2 text-xs leading-relaxed">
          {message}
        </p>
      )}

      {/* 학생 정보 부족인 경우에만 수정 안내 */}
      {missingProfile && (
        <Link
          to="/profile"
          className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:underline"
        >
          학생 정보 추가 입력하기 →
        </Link>
      )}
    </li>
  );
}
