// 장학금 판정·기간 상태를 화면 문구로 바꾸는 공통 함수

export const ELIGIBILITY = {
  ELIGIBLE: {
    label: '적격',
    badge: 'eligible',
    card: '!border-blue-400',
  },
  NEEDS_REVIEW: {
    label: '확인 필요',
    badge: 'uncertain',
    card: '!border-gray-300',
  },
  INELIGIBLE: {
    label: '부적격',
    badge: 'ineligible',
    card: '!border-orange-300',
  },
};

export const PERIOD = {
  OPEN: {
    label: '모집중',
    badge: 'success',
  },
  NOT_STARTED: {
    label: '모집 예정',
    badge: 'neutral',
  },
  CLOSED: {
    label: '마감',
    badge: 'danger',
  },
  UNKNOWN: {
    label: '기간 확인 필요',
    badge: 'warning',
  },
};

export const EXCLUSION_LABELS = {
  DEADLINE_PASSED: '마감이 지난 공고',
  PROCESSING_PENDING: '아직 분석 준비 중인 공고',
  PROCESSING_FAILED: '공고 분석에 실패한 공고',
};

// 판정 사유별 사용자 안내 문구
export const REASON_MESSAGES = {
  CONDITION_NOT_MET:
    '지원 자격조건을 충족하지 못했습니다.',

  PROFILE_VALUE_MISSING:
    '학생 정보에서 해당 항목을 추가로 입력해 주세요.',

  UNSUPPORTED_RULE:
    '공고의 자격조건을 확인해 주세요.',

  // 첨부(그림 PDF 등)를 못 읽었거나 조건 일부를 못 뽑은 경우
  REQUIREMENTS_INCOMPLETE:
    '일부 첨부나 조건을 자동으로 읽지 못했습니다. 공고 원문을 확인해 주세요.',

  // 기존 Mock API 호환
  AMBIGUOUS_CONDITION:
    '공고의 자격조건을 확인해 주세요.',
};

// 판정 사유별 조건 제목 (서버 제목이 너무 일반적일 때 대신 씀)
export const REASON_TITLES = {
  REQUIREMENTS_INCOMPLETE: '자동으로 읽지 못한 조건이 있어요',
};

// 조건 제목 반환
export const getConditionTitle = (
  condition,
  fallback = '지원 자격조건 확인 필요'
) =>
  REASON_TITLES[condition?.reasonCode] ||
  condition?.expectedDescription ||
  fallback;

// 판정 사유에 따른 안내 문구 반환
export const getReasonMessage = (condition) => {
  if (!condition) return '';

  if (condition.reasonCode === 'CONDITION_NOT_MET') {
    return (
      condition.message ||
      REASON_MESSAGES.CONDITION_NOT_MET
    );
  }

  return (
    REASON_MESSAGES[condition.reasonCode] ||
    condition.message ||
    '공고의 자격조건을 확인해 주세요.'
  );
};

// 백엔드 sourceUrl의 앞뒤 꺾쇠 및 공백 제거
// HTTP, HTTPS 주소만 허용
export const normalizeSourceUrl = (value) => {
  if (typeof value !== 'string') {
    return null;
  }

  const cleaned = value
    .trim()
    .replace(/^<+/, '')
    .replace(/>+$/, '')
    .trim();

  if (!cleaned) return null;

  try {
    const url = new URL(cleaned);

    if (
      url.protocol !== 'http:' &&
      url.protocol !== 'https:'
    ) {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
};

const DAY_MS = 24 * 60 * 60 * 1000;

// 마감일까지 남은 날짜 계산
export const getDday = (
  iso,
  now = Date.now()
) => {
  if (!iso) return null;

  const end = Date.parse(iso);

  if (!Number.isFinite(end) || end < now) {
    return null;
  }

  const toKoreaDay = (ms) =>
    Math.floor(
      (ms + 9 * 60 * 60 * 1000) / DAY_MS
    );

  const diff =
    toKoreaDay(end) - toKoreaDay(now);

  return diff === 0
    ? 'D-Day'
    : `D-${diff}`;
};