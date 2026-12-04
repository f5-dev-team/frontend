// 학과 선택지와 백엔드 departmentCode를 같은 값으로 맞추기 위한 목록.
// 기준: 동건님 '장학핏 가천대 학부 학과 목록 초안' (2026-12-04)
// - code: 서버로 보내는 서비스 코드(departmentCode). 기존 CS는 그대로 유지.
// - name: 화면 표시명, maxGrade: 선택 가능한 최대 학년(초안 값)
// - pending: 학적 확인 후 최대 학년을 확정할 학과(지금은 4로 둠)
// 백엔드에 아직 등록되지 않은 코드는 저장 시 400(VALIDATION_ERROR)이 날 수 있다.

export const campuses = [
  {
    name: '글로벌캠퍼스',
    colleges: [
      {
        name: '가천리버럴아츠칼리지',
        departments: [
          { code: 'FREE_MAJOR', name: '자유전공', maxGrade: 1 },
        ],
      },
      {
        name: '경영대학',
        departments: [
          { code: 'BUSINESS', name: '경영학과', maxGrade: 4 },
          { code: 'ACCOUNTING_TAX', name: '회계세무학과', maxGrade: 4 },
          { code: 'FINANCE_BIG_DATA_UNDECLARED', name: '금융·빅데이터학부(전공 미결정)', maxGrade: 1 },
          { code: 'FINANCIAL_MATH', name: '금융수학전공', maxGrade: 4 },
          { code: 'BIG_DATA_MANAGEMENT', name: '빅데이터경영전공', maxGrade: 4 },
          { code: 'HEALTHCARE_MANAGEMENT', name: '의료산업경영학과', maxGrade: 4 },
          { code: 'TOURISM_MANAGEMENT', name: '관광경영학과', maxGrade: 4 },
        ],
      },
      {
        name: '사회과학대학',
        departments: [
          { code: 'MEDIA_COMMUNICATION', name: '미디어커뮤니케이션학과', maxGrade: 4 },
          { code: 'ECONOMICS', name: '경제학과', maxGrade: 4 },
          { code: 'APPLIED_STATISTICS', name: '응용통계학과', maxGrade: 4 },
          { code: 'SOCIAL_WELFARE', name: '사회복지학과', maxGrade: 4 },
          { code: 'EARLY_CHILDHOOD_EDUCATION', name: '유아교육학과', maxGrade: 4 },
          { code: 'PSYCHOLOGY', name: '심리학과', maxGrade: 4 },
          { code: 'FASHION', name: '패션산업학과', maxGrade: 4 },
        ],
      },
      {
        name: 'AI인문대학',
        departments: [
          { code: 'AI_HUMANITIES_UNDECLARED', name: 'AI인문대학(전공 미결정)', maxGrade: 1 },
          { code: 'KOREAN_LANGUAGE_LITERATURE', name: '한국어문학과', maxGrade: 4 },
          { code: 'ENGLISH_LANGUAGE_LITERATURE', name: '영미어문학과', maxGrade: 4 },
          { code: 'EAST_ASIAN_LANGUAGES', name: '동양어문학과', maxGrade: 4 },
          { code: 'EUROPEAN_LANGUAGES', name: '유럽어문학과', maxGrade: 4 },
          { code: 'JAPANESE_LANGUAGE_LITERATURE', name: '일본어문학과', maxGrade: 4 },
          { code: 'CHINESE_LANGUAGE_LITERATURE', name: '중국어문학과', maxGrade: 4 },
        ],
      },
      {
        name: '법과대학',
        departments: [
          { code: 'LAW_UNDECLARED', name: '법과대학(전공 미결정)', maxGrade: 1 },
          { code: 'LAW', name: '법학과', maxGrade: 4 },
          { code: 'POLICE_ADMINISTRATION', name: '경찰행정학과', maxGrade: 4 },
          { code: 'PUBLIC_ADMINISTRATION', name: '행정학과', maxGrade: 4 },
        ],
      },
      {
        name: '공과대학',
        departments: [
          { code: 'URBAN_LANDSCAPE_UNDECLARED', name: '도시계획·조경학부(전공 미결정)', maxGrade: 1 },
          { code: 'URBAN_PLANNING', name: '도시계획학전공', maxGrade: 4 },
          { code: 'LANDSCAPE_ARCHITECTURE', name: '조경학전공', maxGrade: 4 },
          { code: 'ARCH_UNDECLARED', name: '건축학부(전공 미결정)', maxGrade: 1 },
          { code: 'INTERIOR_ARCHITECTURE', name: '실내건축학전공', maxGrade: 4 },
          { code: 'ARCHITECTURE', name: '건축학전공', maxGrade: 5 },
          { code: 'ARCHITECTURAL_ENGINEERING', name: '건축공학과', maxGrade: 4 },
          { code: 'HVAC_FIRE_ENGINEERING', name: '설비·소방공학전공', maxGrade: 4 },
          { code: 'CHEM_BIO_BATTERY_UNDECLARED', name: '화공생명배터리공학부(전공 미결정)', maxGrade: 2 },
          { code: 'CHEMICAL_BIO_ENGINEERING', name: '화공생명공학전공', maxGrade: 4 },
          { code: 'BATTERY_ENGINEERING', name: '배터리공학전공', maxGrade: 4 },
          { code: 'MECHANICAL_UNDECLARED', name: '기계공학부(전공 미결정)', maxGrade: 1 },
          { code: 'MECHANICAL_ENGINEERING', name: '기계공학과', maxGrade: 4 },
          { code: 'INDUSTRIAL_ENGINEERING', name: '산업공학전공', maxGrade: 4 },
          { code: 'CIVIL_ENVIRONMENTAL_ENGINEERING', name: '건설환경공학과', maxGrade: 4 },
          { code: 'MATERIALS_ENGINEERING', name: '신소재공학과', maxGrade: 4 },
          { code: 'SMART_FACTORY', name: '스마트팩토리학과', maxGrade: 4 },
          { code: 'FUTURE_AUTOMOTIVE', name: '미래자동차학과', maxGrade: 4 },
        ],
      },
      {
        name: '바이오나노대학',
        departments: [
          { code: 'BIO_NANO', name: '바이오나노학과', maxGrade: 4 },
          { code: 'CHEMISTRY', name: '화학과', maxGrade: 4 },
          { code: 'PHYSICS', name: '물리학과', maxGrade: 4 },
          { code: 'LIFE_SCIENCE', name: '생명과학과', maxGrade: 4 },
          { code: 'FOOD_BIO_ENGINEERING', name: '식품생명공학과', maxGrade: 4 },
          { code: 'FOOD_NUTRITION', name: '식품영양학과', maxGrade: 4 },
        ],
      },
      {
        name: '반도체대학',
        departments: [
          { code: 'SEMICONDUCTOR_UNDECLARED', name: '반도체대학(전공 미결정)', maxGrade: 2 },
          { code: 'ELECTRONIC_ENGINEERING', name: '전자공학과', maxGrade: 4 },
          { code: 'SEMICONDUCTOR_ENGINEERING', name: '반도체공학과', maxGrade: 4 },
          { code: 'SYSTEM_SEMICONDUCTOR', name: '시스템반도체학과', maxGrade: 4 },
          { code: 'SEMICONDUCTOR_DISPLAY', name: '반도체·디스플레이학과', maxGrade: 4 },
          { code: 'SEMICONDUCTOR_DESIGN', name: '반도체설계학과', maxGrade: 4 },
        ],
      },
      {
        name: 'IT융합대학',
        departments: [
          { code: 'AI', name: '인공지능학과', maxGrade: 4 },
          { code: 'CS', name: '컴퓨터공학과', maxGrade: 4 },
          { code: 'ELECTRICAL_ENGINEERING', name: '전기공학과', maxGrade: 4 },
          { code: 'ENERGY_IT', name: '에너지IT학과', maxGrade: 4, pending: true },
          { code: 'BIOMEDICAL_ENGINEERING', name: '의공학과', maxGrade: 4 },
          { code: 'SMART_CITY', name: '스마트시티학과', maxGrade: 4 },
          { code: 'SMART_SECURITY', name: '스마트보안학과', maxGrade: 4 },
          { code: 'CLOUD_ENGINEERING', name: '클라우드공학과', maxGrade: 4, pending: true },
          { code: 'GAME_VIDEO', name: '게임·영상학과', maxGrade: 4 },
          { code: 'BIOMEDICAL_DEVICE', name: '바이오의료기기학과', maxGrade: 4 },
        ],
      },
      {
        name: '한의과대학',
        departments: [
          { code: 'KOREAN_MED_PRE', name: '한의예과', maxGrade: 2 },
          { code: 'KOREAN_MED', name: '한의학과', maxGrade: 4 },
        ],
      },
      {
        name: '예술·체육대학',
        departments: [
          { code: 'PAINTING', name: '회화전공', maxGrade: 4 },
          { code: 'SCULPTURE', name: '조소전공', maxGrade: 4 },
          { code: 'VISUAL_DESIGN', name: '시각디자인전공', maxGrade: 4 },
          { code: 'INDUSTRIAL_DESIGN', name: '산업디자인전공', maxGrade: 4 },
          { code: 'INSTRUMENTAL_MUSIC', name: '기악전공', maxGrade: 4 },
          { code: 'VOCAL_MUSIC', name: '성악전공', maxGrade: 4 },
          { code: 'MUSIC_COMPOSITION', name: '작곡전공', maxGrade: 4 },
          { code: 'PHYSICAL_EDUCATION', name: '체육전공', maxGrade: 4 },
          { code: 'TAEKWONDO', name: '태권도전공', maxGrade: 4 },
          { code: 'EXERCISE_REHABILITATION', name: '운동재활학과', maxGrade: 4 },
          { code: 'ACTING_ARTS', name: '연기예술학과', maxGrade: 4 },
        ],
      },
      {
        name: '국제대학',
        departments: [
          { code: 'INTL_FREE_MAJOR', name: '국제자유전공', maxGrade: 1 },
          { code: 'INTL_KOREAN_STUDIES', name: '한국학전공', maxGrade: 4 },
          { code: 'INTL_BUSINESS', name: '경영학과(국제대학)', maxGrade: 4 },
          { code: 'INTL_CS', name: '컴퓨터공학과(국제대학)', maxGrade: 4 },
          { code: 'INTL_MEDIA_COMMUNICATION', name: '미디어커뮤니케이션학과(국제대학)', maxGrade: 4 },
          { code: 'INTL_PSYCHOLOGY', name: '심리학과(국제대학)', maxGrade: 4 },
          { code: 'INTL_TOURISM_MANAGEMENT', name: '관광경영학과(국제대학)', maxGrade: 4 },
          { code: 'INTL_KOREAN_EDUCATION', name: '한국어교육학과', maxGrade: 4 },
        ],
      },
    ],
  },
  {
    name: '메디컬캠퍼스',
    colleges: [
      {
        name: '의과대학',
        departments: [
          { code: 'MED_PRE', name: '의예과', maxGrade: 2 },
          { code: 'MEDICINE', name: '의학과', maxGrade: 4 },
        ],
      },
      {
        name: '약학대학',
        departments: [
          { code: 'PHARMACY', name: '약학과', maxGrade: 6 },
          { code: 'BIOLOGICS', name: '바이오로직스학과', maxGrade: 4 },
        ],
      },
      {
        name: '간호대학',
        departments: [
          { code: 'NURSING', name: '간호학과', maxGrade: 4 },
        ],
      },
      {
        name: '의과학대학',
        departments: [
          { code: 'DENTAL_HYGIENE', name: '치위생학과', maxGrade: 4 },
          { code: 'EMERGENCY_MEDICAL_SERVICES', name: '응급구조학과', maxGrade: 4 },
          { code: 'RADIOLOGICAL_SCIENCE', name: '방사선학과', maxGrade: 4 },
          { code: 'PHYSICAL_THERAPY', name: '물리치료학과', maxGrade: 4 },
        ],
      },
    ],
  },
];

const allColleges = campuses.flatMap((campus) =>
  campus.colleges.map((college) => ({ ...college, campus: campus.name })),
);

// 코드 → { code, name, maxGrade, college, campus }
export const departmentByCode = Object.fromEntries(
  allColleges.flatMap((college) =>
    college.departments.map((department) => [
      department.code,
      { ...department, college: college.name, campus: college.campus },
    ]),
  ),
);

export const getDepartmentName = (code) => departmentByCode[code]?.name ?? code ?? '';

// 대학 이름 → 학과 목록 (대학 이름은 캠퍼스 안에서 겹치지 않는다)
export const departmentsByCollege = Object.fromEntries(
  allColleges.map((college) => [college.name, college.departments]),
);

// Select의 groups 형식: 캠퍼스별 대학 목록
export const collegeGroups = campuses.map((campus) => ({
  label: campus.name,
  options: campus.colleges.map((college) => ({ value: college.name, label: college.name })),
}));
