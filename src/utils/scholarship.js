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
