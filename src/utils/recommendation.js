// 추천 결과 정렬·순위·조건 충족도 계산 (W-004)

const toArray = (value) =>
  Array.isArray(value) ? value : [];

// 글로 된(비정형) 조건이라 자동 판정이 안 되는 사유
export const UNSTRUCTURED_REASONS = [
  'UNSUPPORTED_RULE',
  'REQUIREMENTS_INCOMPLETE',
  'AMBIGUOUS_CONDITION',
];

export const isUnstructured = (condition) =>
  UNSTRUCTURED_REASONS.includes(
    condition?.reasonCode
  );

export const SORT_OPTIONS = [
  {
    value: 'RECOMMENDED',
    label: '추천순',
  },
  {
    value: 'DEADLINE',
    label: '마감 임박순',
  },
  {
    value: 'LATEST',
    label: '최신순',
  },
  {
    value: 'OLDEST',
    label: '오래된순',
  },
];

const STATUS_ORDER = {
  ELIGIBLE: 0,
  NEEDS_REVIEW: 1,
  INELIGIBLE: 2,
};

const deadlineTime = (value) => {
  const time = Date.parse(value);

  return Number.isFinite(time)
    ? time
    : Infinity;
};

// 공고 ID는 수집 순서대로 커지므로 최신순 기준으로 사용
const idOrder = (value) => {
  const number = Number(value);

  return Number.isFinite(number)
    ? number
    : -Infinity;
};

// 공고 상세의 지원 조건과 추천 결과를 합쳐 조건별 판정 상태를 만든다.
// MET(통과) · NOT_MET(미충족) · NEEDS_REVIEW(확인 필요)
export const getConditionStatuses = (
  item,
  detail
) => {
  const requirements = toArray(
    detail?.requirements
  );

  if (requirements.length === 0) {
    return [];
  }

  const unmetIds = new Set(
    toArray(item?.unmetConditions)
      .map((condition) => condition.conditionId)
      .filter((id) => id != null)
      .map(String)
  );

  const unresolvedIds = new Set(
    toArray(item?.unresolvedConditions)
      .map((condition) => condition.conditionId)
      .filter((id) => id != null)
      .map(String)
  );

  return requirements.map((requirement) => {
    const id = String(requirement.conditionId);

    const status = unmetIds.has(id)
      ? 'NOT_MET'
      : unresolvedIds.has(id)
        ? 'NEEDS_REVIEW'
        : 'MET';

    return {
      ...requirement,
      status,
    };
  });
};

// 필수 조건 중 통과한 비율 (상세를 아직 못 불러왔으면 null)
export const getFulfillment = (
  item,
  detail
) => {
  if (!detail) {
    return null;
  }

  const required = getConditionStatuses(
    item,
    detail
  ).filter(
    (condition) => condition.required !== false
  );

  if (required.length === 0) {
    return {
      met: 0,
      total: 0,
      ratio: item?.eligibilityStatus === 'ELIGIBLE'
        ? 1
        : 0,
    };
  }

  const met = required.filter(
    (condition) => condition.status === 'MET'
  ).length;

  return {
    met,
    total: required.length,
    ratio: met / required.length,
  };
};

// 지원 적합도 점수 (0~100)
// 판정 상태가 가장 크고, 같은 상태 안에서는 조건 충족도와 확인할 조건 수로 나눈다.
export const getFitScore = (
  item,
  fulfillment
) => {
  const base = {
    ELIGIBLE: 70,
    NEEDS_REVIEW: 35,
    INELIGIBLE: 0,
  }[item?.eligibilityStatus] ?? 35;

  const ratio =
    fulfillment?.total > 0
      ? fulfillment.ratio
      : 0;

  return Math.max(
    0,
    Math.min(
      100,
      Math.round(base + ratio * 30)
    )
  );
};

const compareRecommended = (
  a,
  b,
  scoreOf
) =>
  (STATUS_ORDER[a.eligibilityStatus] ?? 1) -
    (STATUS_ORDER[b.eligibilityStatus] ?? 1) ||
  scoreOf(b) - scoreOf(a) ||
  deadlineTime(a.applicationEndAt) -
    deadlineTime(b.applicationEndAt);

export const sortRecommendations = (
  items,
  sort,
  scoreOf = () => 0
) => {
  const list = [...items];

  if (sort === 'DEADLINE') {
    return list.sort(
      (a, b) =>
        deadlineTime(a.applicationEndAt) -
          deadlineTime(b.applicationEndAt) ||
        compareRecommended(a, b, scoreOf)
    );
  }

  if (sort === 'OLDEST') {
    return list.sort((a, b) => {
      const dateA = Date.parse(a.publishedDate);
      const dateB = Date.parse(b.publishedDate);

      const timeA = Number.isFinite(dateA) ? dateA : Infinity;
      const timeB = Number.isFinite(dateB) ? dateB : Infinity;

      return timeA - timeB ||
        idOrder(a.scholarshipId) - idOrder(b.scholarshipId);
    });
  }

  if (sort === 'LATEST') {
    return list.sort(
      (a, b) =>
        idOrder(b.scholarshipId) -
          idOrder(a.scholarshipId) ||
        compareRecommended(a, b, scoreOf)
    );
  }

  return list.sort((a, b) =>
    compareRecommended(a, b, scoreOf)
  );
};

// 1·2·3순위: 부적격과 마감된 공고는 빼고 적합도 높은 순
export const pickTopRecommendations = (
  items,
  scoreOf,
  count = 3
) =>
  sortRecommendations(
    items.filter(
      (item) =>
        item.eligibilityStatus !== 'INELIGIBLE' &&
        item.applicationPeriodStatus !== 'CLOSED'
    ),
    'RECOMMENDED',
    scoreOf
  ).slice(0, count);

// 추천 목록 카드의 미충족·확인 필요 조건 중 AI 의견(이유 또는 근거 인용)이 붙은 조건이 있는지
export const hasAiOpinion = (item) =>
  [...toArray(item?.unmetConditions), ...toArray(item?.unresolvedConditions)].some(
    (condition) => {
      const opinion = condition?.aiOpinion;
      if (!opinion || typeof opinion !== 'object') return false;
      if (typeof opinion.reason === 'string' && opinion.reason.trim()) return true;
      return toArray(opinion.evidence).some((entry) => {
        const quote = typeof entry === 'string' ? entry : entry?.quote;
        return typeof quote === 'string' && quote.trim();
      });
    }
  );
