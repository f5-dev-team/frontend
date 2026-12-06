// 판정 조건 값·필드 표시 문구

// API 필드의 화면 표시명
export const FIELD_LABELS = {
  department: '학과',
  departmentCode: '학과',
  grade: '학년',
  enrollmentStatus: '학적 상태',
  cumulativeGpa: '전체 학점',
  previousSemesterGpa: '직전 학기 학점',
  incomeBracket: '소득구간',
  incomeAssessment: '소득구간',
  specialEligibility: '특수 자격조건',
  volunteerHours: '봉사시간',
  volunteerMinutes: '봉사시간',
  birthDate: '생년월일',
  age: '나이',
  residence: '주소지',
  residenceAddress: '주소지',
  gender: '성별',
  other: '기타 지원 조건',
};

// API 코드의 화면 표시명
const VALUE_LABELS = {
  ENROLLED: '재학',
  ON_LEAVE: '휴학',
  GRADUATED: '졸업',
  MALE: '남성',
  FEMALE: '여성',
  OTHER: '기타',
  BASIC_LIVELIHOOD: '기초생활수급자',
  NEAR_POOR: '차상위계층',
  NONE: '해당 없음',
  UNKNOWN: '모름',
  REGISTERED: '주민등록 되어 있음',
  NOT_REGISTERED: '주민등록 되어 있지 않음',
  CALCULATED: '산정 완료',
  NOT_CALCULATED: '미산정',
};

// 숫자 표시 정리
const formatNumber = (value) =>
  Number.isFinite(value)
    ? String(Number(value.toFixed(2)))
    : String(value);

// 분 단위 데이터를 시간 단위로 표시
const formatMinutes = (minutes) => {
  const value = Number(minutes);

  if (!Number.isFinite(value)) {
    return String(minutes);
  }

  return `${formatNumber(value / 60)}시간`;
};

// 서버 값을 사용자에게 읽기 쉬운 형태로 표시
export const formatValue = (value, unit, field) => {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return '정보 없음';
  }

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        formatValue(item, null, field)
      )
      .join(', ');
  }

  if (typeof value === 'object') {
    return '상세 확인 필요';
  }

  if (
    field === 'volunteerMinutes' &&
    typeof value === 'number'
  ) {
    return formatMinutes(value);
  }

  if (
    typeof value === 'string' &&
    VALUE_LABELS[value]
  ) {
    return VALUE_LABELS[value];
  }

  if (typeof value === 'number') {
    return `${formatNumber(value)}${unit ?? ''}`;
  }

  return unit
    ? `${value}${unit}`
    : String(value);
};

// 조건 부족 수치 표시
export const formatGap = (condition) => {
  if (
    typeof condition.gap !== 'number' ||
    !Number.isFinite(condition.gap) ||
    condition.gap <= 0
  ) {
    return null;
  }

  if (
    condition.field === 'volunteerMinutes'
  ) {
    return formatMinutes(condition.gap);
  }

  return `${formatNumber(
    condition.gap
  )}${condition.unit ?? ''}`;
};
