// 장학금 판정·기간 상태를 화면 문구로 바꾸는 공통 함수

// 자격 판정 (API-007 eligibilityStatus)
export const ELIGIBILITY = {
  ELIGIBLE: { label: '적격', badge: 'eligible', card: '!border-blue-400' },
  NEEDS_REVIEW: { label: '확인 필요', badge: 'uncertain', card: '!border-gray-300' },
  INELIGIBLE: { label: '부적격', badge: 'ineligible', card: '!border-orange-300' },
};

// 신청 기간 상태 (applicationPeriodStatus)
export const PERIOD = {
  OPEN: { label: '모집중', badge: 'success' },
  NOT_STARTED: { label: '모집 예정', badge: 'neutral' },
  CLOSED: { label: '마감', badge: 'danger' },
  UNKNOWN: { label: '기간 확인 필요', badge: 'warning' },
};

// 분석에서 빠진 공고 사유 (API-006 exclusions)
export const EXCLUSION_LABELS = {
  DEADLINE_PASSED: '마감이 지난 공고',
  PROCESSING_PENDING: '아직 분석 준비 중인 공고',
  PROCESSING_FAILED: '공고 분석에 실패한 공고',
};

const DAY_MS = 24 * 60 * 60 * 1000;

// 마감일까지 남은 날짜 → 'D-3', 'D-Day', null(마감 지남·정보 없음)
export const getDday = (iso, now = Date.now()) => {
  if (!iso) return null;
  const toKoreaDay = (ms) => Math.floor((ms + 9 * 60 * 60 * 1000) / DAY_MS);
  const diff = toKoreaDay(Date.parse(iso)) - toKoreaDay(now);
  if (Date.parse(iso) < now) return null;
  return diff === 0 ? 'D-Day' : `D-${diff}`;
};

// 확인 필요 조건(reasonCode)별 안내 문구. 학생에게 정보 입력을 안내하는 건 PROFILE_VALUE_MISSING일 때만.
// - UNSUPPORTED_RULE: 복합 조건 등 자동 판정이 어려움 → 공고 확인 안내
// - REQUIREMENTS_INCOMPLETE: 공고에서 자격조건을 다 추출하지 못함
export const getConditionMessage = (condition) => {
  switch (condition.reasonCode) {
    case 'CONDITION_NOT_MET':
      return null;
    case 'UNSUPPORTED_RULE':
      return '공고의 자격조건을 확인해 주세요.';
    case 'REQUIREMENTS_INCOMPLETE':
      return condition.message || '공고에서 자격조건을 모두 확인하지 못했어요. 공고 원문을 확인해 주세요.';
    case 'PROFILE_VALUE_MISSING':
      return condition.message || '학생 정보에 이 항목을 입력하면 더 정확히 판정할 수 있어요.';
    default:
      return condition.message ?? null;
  }
};
