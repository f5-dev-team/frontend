// 장학핏 가천대학교 학과 데이터
// 2026년 12월 4일 백엔드 추가 협의 사항 기준
// maxGrade가 null인 항목은 최대 학년 확인 필요

const department = (code, name, maxGrade = 4) => ({
  code,
  name,
  maxGrade,
});

export const departmentDetailsByCollege = {
  '경영대학': [
    department('BUSINESS', '경영학과'),
    department('ACCOUNTING_TAX', '회계세무학과'),
    department(
      'FINANCE_BIG_DATA_UNDECLARED',
      '금융·빅데이터학부(전공 미결정)',
      1
    ),
    department('FINANCIAL_MATH', '금융수학전공'),
    department('BIG_DATA_MANAGEMENT', '빅데이터경영전공'),
    department('TOURISM_MANAGEMENT', '관광경영학과'),
    department('HEALTHCARE_MANAGEMENT', '의료산업경영학과'),
  ],

  '사회과학대학': [
    department('MEDIA_COMMUNICATION', '미디어커뮤니케이션학과'),
    department('ECONOMICS', '경제학과'),
    department('APPLIED_STATISTICS', '응용통계학과'),
    department('SOCIAL_WELFARE', '사회복지학과'),
    department('EARLY_CHILDHOOD_EDUCATION', '유아교육학과'),
    department('PSYCHOLOGY', '심리학과'),
    department('FASHION', '패션산업학과'),
  ],

  'AI인문대학': [
    department(
      'AI_HUMANITIES_UNDECLARED',
      'AI인문대학(전공 미결정)',
      1
    ),
    department('KOREAN_LANGUAGE_LITERATURE', '한국어문학과'),
    department('ENGLISH_LANGUAGE_LITERATURE', '영미어문학과'),
    department('EAST_ASIAN_LANGUAGES', '동양어문학과'),
    department('CHINESE_LANGUAGE_LITERATURE', '중국어문학과'),
    department('JAPANESE_LANGUAGE_LITERATURE', '일본어문학과'),
    department('EUROPEAN_LANGUAGES', '유럽어문학과'),
  ],

  '법과대학': [
    department('LAW_UNDECLARED', '법과대학(전공 미결정)', 1),
    department('LAW', '법학과'),
    department('PUBLIC_ADMINISTRATION', '행정학과'),
    department('POLICE_ADMINISTRATION', '경찰행정학과'),
  ],

  '공과대학': [
    department(
      'URBAN_LANDSCAPE_UNDECLARED',
      '도시계획·조경학부(전공 미결정)',
      1
    ),
    department('URBAN_PLANNING', '도시계획학전공'),
    department('LANDSCAPE_ARCHITECTURE', '조경학전공'),

    department(
      'ARCH_UNDECLARED',
      '건축학부(전공 미결정)',
      1
    ),
    department('ARCHITECTURE', '건축학전공', 5),
    department('INTERIOR_ARCHITECTURE', '실내건축학전공'),
    department('ARCHITECTURAL_ENGINEERING', '건축공학과'),

    department(
      'CHEM_BIO_BATTERY_UNDECLARED',
      '화공생명배터리공학부(전공 미결정)',
      2
    ),
    department('CHEMICAL_BIO_ENGINEERING', '화공생명공학전공'),
    department('BATTERY_ENGINEERING', '배터리공학전공'),

    department(
      'MECHANICAL_UNDECLARED',
      '기계공학부(전공 미결정)',
      1
    ),
    department('MECHANICAL_ENGINEERING', '기계공학과'),
    department('INDUSTRIAL_ENGINEERING', '산업공학전공'),
    department('HVAC_FIRE_ENGINEERING', '설비·소방공학전공'),

    department('SMART_FACTORY', '스마트팩토리학과'),
    department('CIVIL_ENVIRONMENTAL_ENGINEERING', '건설환경공학과'),
    department('MATERIALS_ENGINEERING', '신소재공학과'),
    department('FUTURE_AUTOMOTIVE', '미래자동차학과'),
  ],

  '바이오나노대학': [
    department('BIO_NANO', '바이오나노학과'),
    department('FOOD_BIO_ENGINEERING', '식품생명공학과'),
    department('FOOD_NUTRITION', '식품영양학과'),
    department('LIFE_SCIENCE', '생명과학과'),
    department('PHYSICS', '물리학과'),
    department('CHEMISTRY', '화학과'),
  ],

  '반도체대학': [
    department(
      'SEMICONDUCTOR_UNDECLARED',
      '반도체대학(전공 미결정)',
      2
    ),
    department('ELECTRONIC_ENGINEERING', '전자공학과'),
    department('SEMICONDUCTOR_ENGINEERING', '반도체공학과'),
    department('SYSTEM_SEMICONDUCTOR', '시스템반도체학과'),
    department('SEMICONDUCTOR_DISPLAY', '반도체·디스플레이학과'),
    department('SEMICONDUCTOR_DESIGN', '반도체설계학과'),
  ],

  'IT융합대학': [
    department('AI', '인공지능학과'),
    department('CS', '컴퓨터공학과'),
    department('SMART_SECURITY', '스마트보안학과'),
    department('ELECTRICAL_ENGINEERING', '전기공학과'),
    department('ENERGY_IT', '에너지IT학과', null),
    department('SMART_CITY', '스마트시티학과'),
    department('BIOMEDICAL_ENGINEERING', '의공학과'),
    department('CLOUD_ENGINEERING', '클라우드공학과', null),
    department('BIOMEDICAL_DEVICE', '바이오의료기기학과'),
    department('GAME_VIDEO', '게임·영상학과'),
  ],

  '한의과대학': [
    department('KOREAN_MED_PRE', '한의예과', 2),
    department('KOREAN_MED', '한의학과', 4),
  ],

  '예술·체육대학': [
    department('PAINTING', '회화전공'),
    department('SCULPTURE', '조소전공'),
    department('VISUAL_DESIGN', '시각디자인전공'),
    department('INDUSTRIAL_DESIGN', '산업디자인전공'),
    department('VOCAL_MUSIC', '성악전공'),
    department('INSTRUMENTAL_MUSIC', '기악전공'),
    department('MUSIC_COMPOSITION', '작곡전공'),
    department('PHYSICAL_EDUCATION', '체육전공'),
    department('TAEKWONDO', '태권도전공'),
    department('ACTING_ARTS', '연기예술학과'),
    department('EXERCISE_REHABILITATION', '운동재활학과'),
  ],

  '가천리버럴아츠칼리지': [
    department('FREE_MAJOR', '자유전공', 1),
  ],

  '국제대학': [
    department('INTL_FREE_MAJOR', '국제자유전공', 1),
    department('INTL_KOREAN_STUDIES', '한국학전공'),
    department('INTL_BUSINESS', '경영학과(국제대학)'),
    department('INTL_TOURISM_MANAGEMENT', '관광경영학과(국제대학)'),
    department(
      'INTL_MEDIA_COMMUNICATION',
      '미디어커뮤니케이션학과(국제대학)'
    ),
    department('INTL_PSYCHOLOGY', '심리학과(국제대학)'),
    department('INTL_KOREAN_EDUCATION', '한국어교육학과'),
    department('INTL_CS', '컴퓨터공학과(국제대학)'),
  ],

  '의과대학': [
    department('MED_PRE', '의예과', 2),
    department('MEDICINE', '의학과', 4),
  ],

  '약학대학': [
    department('PHARMACY', '약학과', 6),
    department('BIOLOGICS', '바이오로직스학과'),
  ],

  '간호대학': [
    department('NURSING', '간호학과'),
  ],

  '의과학대학': [
    department('DENTAL_HYGIENE', '치위생학과'),
    department('RADIOLOGICAL_SCIENCE', '방사선학과'),
    department('PHYSICAL_THERAPY', '물리치료학과'),
    department('EMERGENCY_MEDICAL_SERVICES', '응급구조학과'),
  ],
};

// 글로벌캠퍼스 대학 목록
export const globalColleges = [
  '경영대학',
  '사회과학대학',
  'AI인문대학',
  '법과대학',
  '공과대학',
  '바이오나노대학',
  '반도체대학',
  'IT융합대학',
  '한의과대학',
  '예술·체육대학',
  '가천리버럴아츠칼리지',
  '국제대학',
];

// 메디컬캠퍼스 대학 목록
export const medicalColleges = [
  '의과대학',
  '약학대학',
  '간호대학',
  '의과학대학',
];

// 기존 화면과의 호환성을 위한 학과명 배열
export const departmentsByCollege = Object.fromEntries(
  Object.entries(departmentDetailsByCollege).map(
    ([college, departments]) => [
      college,
      departments.map((item) => item.name),
    ]
  )
);

// 전체 학과 목록
export const allDepartments = Object.entries(
  departmentDetailsByCollege
).flatMap(([college, departments]) =>
  departments.map((item) => ({
    ...item,
    college,
    campus: medicalColleges.includes(college)
      ? 'MEDICAL'
      : 'GLOBAL',
  }))
);

// 대학별 학과 상세 정보 조회
export const getDepartments = (college) =>
  departmentDetailsByCollege[college] ?? [];

// 서비스 코드로 학과 정보 조회
export const getDepartmentByCode = (code) =>
  allDepartments.find(
    (item) => item.code === code
  ) ?? null;

// 대학명과 학과명으로 학과 정보 조회
export const getDepartmentByName = (college, name) =>
  allDepartments.find(
    (item) =>
      item.college === college &&
      item.name === name
  ) ?? null;

// 대학명과 학과명으로 서비스 코드 조회
export const getDepartmentCode = (college, name) =>
  getDepartmentByName(college, name)?.code ?? null;

// 서비스 코드로 최대 학년 조회
export const getMaxGrade = (code) =>
  getDepartmentByCode(code)?.maxGrade ?? null;