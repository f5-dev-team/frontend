import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  Button,
  Field,
  FieldLabel,
  Select,
  RadioGroup,
  Badge,
} from '../../components/ui';

import Card from '../../components/Card';
import Alert from '../../components/Alert';
import Modal from '../../components/Modal';
import IncomeGuideModal from '../../components/IncomeGuideModal';

import {
  globalColleges,
  medicalColleges,
  allDepartments,
  getDepartments,
  getDepartmentByCode,
} from '../../data/departments';

import {
  provinces,
  getDistricts,
  getResidenceByCode,
} from '../../data/residences';

import {
  getStudentProfile,
  saveStudentProfile,
} from '../../api';

import useAuthStore from '../../store/useAuthStore';
import { getErrorMessage } from '../../utils/format';

// 문자열 배열을 Select 옵션으로 변환
const toOptions = (items) =>
  items.map((item) => ({
    value: item,
    label: item,
  }));

// API 코드와 화면 표시명
const enrollmentOptions = [
  { value: 'ENROLLED', label: '재학' },
  { value: 'ON_LEAVE', label: '휴학' },
  { value: 'GRADUATED', label: '졸업' },
  { value: 'OTHER', label: '기타' },
];

const genderOptions = [
  { value: 'MALE', label: '남성' },
  { value: 'FEMALE', label: '여성' },
  { value: '', label: '미입력' },
];

const incomeStatusOptions = [
  { value: 'CALCULATED', label: '산정 완료' },
  { value: 'NOT_CALCULATED', label: '미산정' },
  { value: 'UNKNOWN', label: '모름' },
];

const specialEligibilityOptions = [
  {
    value: 'BASIC_LIVELIHOOD',
    label: '기초생활수급자',
  },
  {
    value: 'NEAR_POOR',
    label: '차상위계층',
  },
  {
    value: 'NONE',
    label: '해당 없음',
  },
  {
    value: 'UNKNOWN',
    label: '모름',
  },
];

const residenceStatusOptions = [
  {
    value: 'REGISTERED',
    label: '주민등록 되어 있음',
  },
  {
    value: 'NOT_REGISTERED',
    label: '주민등록 되어 있지 않음',
  },
  {
    value: 'UNKNOWN',
    label: '모름',
  },
];

const semesterOptions = [
  { value: '1', label: '1학기' },
  { value: '2', label: '2학기' },
];

const scaleOptions = toOptions(['4.5', '4.3']);

const provinceOptions = toOptions(provinces);

// 캠퍼스별 대학 목록
const campusOptions = [
  { value: 'GLOBAL', label: '글로벌캠퍼스' },
  { value: 'MEDICAL', label: '메디컬캠퍼스' },
];

const nationalityOptions = [
  { value: 'KOREAN', label: '내국인' },
  { value: 'FOREIGNER', label: '외국인' },
];

const collegesByCampus = {
  GLOBAL: globalColleges,
  MEDICAL: medicalColleges,
};

function ChoiceBlocks({ label, options, value, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold text-gray-800">
        {label}
      </legend>

      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => {
          const selected = value === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onChange(selected ? '' : option.value)
              }
              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                selected
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <span
                aria-hidden="true"
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  selected
                    ? 'border-blue-500'
                    : 'border-gray-400'
                }`}
              >
                {selected && (
                  <span className="h-2 w-2 rounded-full bg-blue-500" />
                )}
              </span>

              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

// 등록된 학과 중 확인된 최대 학년
const maximumKnownGrade = Math.max(
  4,
  ...allDepartments
    .map((item) => item.maxGrade)
    .filter((value) => Number.isInteger(value))
);

// 학생 정보 초기값
const initialForm = {
  campus: '',
  nationalityType: '',
  college: '',
  departmentCode: '',
  grade: '',
  enrollmentStatus: '',

  totalGpa: '',
  totalScale: '4.5',

  semesterGpa: '',
  semesterScale: '4.5',

  incomeStatus: '',
  incomeYear: '',
  incomeSemester: '',
  incomeBracket: '',

  specialEligibility: '',

  volunteerHours: '',

  birthDate: '',

  residenceStatus: '',
  province: '',
  residenceCode: '',

  gender: '',
};

// 장학금 판정 상태 안내
const scholarshipStatuses = [
  {
    label: '적격',
    badgeVariant: 'eligible',
    cardVariant: 'blue',
    description:
      '모든 필수 지원 조건을 충족한 장학금',
  },
  {
    label: '부적격',
    badgeVariant: 'ineligible',
    cardVariant: 'orange',
    description:
      '하나 이상의 필수 지원 조건을 충족하지 못한 장학금',
  },
  {
    label: '확인 필요',
    badgeVariant: 'uncertain',
    cardVariant: 'gray',
    description:
      '현재 정보만으로 지원 자격을 확정하기 어려운 장학금',
  },
];

// null 값을 입력 가능한 문자열로 변환
const toInputValue = (value) =>
  value == null ? '' : String(value);

// 빈 문자열을 null로 변환
const nullableString = (value) =>
  String(value).trim() === ''
    ? null
    : String(value).trim();

// 빈 문자열을 null 또는 숫자로 변환
const nullableNumber = (value) =>
  String(value).trim() === ''
    ? null
    : Number(value);

// 학점 범위 검사
function validateGpa(value, scale) {
  if (value === '') return true;

  const number = Number(value);
  const maximum = Number(scale);

  return (
    Number.isFinite(number) &&
    number >= 0 &&
    number <= maximum
  );
}

// 4.5 만점 기준 학점 환산
function convertTo45(value, scale) {
  return (Number(value) / Number(scale)) * 4.5;
}

// 학점 API 전송값 생성
function toApiGpa(value, scale) {
  if (value === '') return null;

  return Math.round(
    convertTo45(value, scale) * 100
  ) / 100;
}

// 0 이상의 정수 검사
function validateNonNegativeInteger(value) {
  if (value === '') return true;

  const number = Number(value);

  return (
    Number.isSafeInteger(number) &&
    number >= 0
  );
}

// 오늘 날짜를 yyyy-MM-dd 형식으로 반환
function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(
    now.getMonth() + 1
  ).padStart(2, '0');

  const day = String(
    now.getDate()
  ).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// 생년월일 검사
function validateBirthDate(value) {
  if (value === '') return true;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value &&
    value >= '0001-01-01' &&
    value <= getToday()
  );
}

// 연도에 따른 소득구간 체계
function getIncomeScale(year) {
  if (
    year === '' ||
    !Number.isInteger(Number(year)) ||
    Number(year) < 1
  ) {
    return null;
  }

  return Number(year) >= 2027
    ? 'FIVE_GROUPS'
    : 'TEN_BRACKETS';
}

// 연도에 따른 소득구간 선택지
function getIncomeBracketOptions(year) {
  const scale = getIncomeScale(year);

  if (scale === 'FIVE_GROUPS') {
    return ['가', '나', '다', '라', '마'].map(
      (item) => ({
        value: item,
        label: `${item}구간`,
      })
    );
  }

  if (scale === 'TEN_BRACKETS') {
    return Array.from(
      { length: 10 },
      (_, index) => ({
        value: String(index + 1),
        label: `${index + 1}구간`,
      })
    );
  }

  return [];
}

// 봉사시간을 분 단위로 변환
function getTotalVolunteerMinutes(form) {
  if (form.volunteerHours === '') {
    return null;
  }

  return Math.round(
    Number(form.volunteerHours) * 60
  );
}

// 소득구간 API 객체 생성
function buildIncomeAssessment(form) {
  if (!form.incomeStatus) {
    return null;
  }

  const calculated =
    form.incomeStatus === 'CALCULATED';

  return {
    status: form.incomeStatus,
    year: nullableNumber(form.incomeYear),
    semester: nullableNumber(form.incomeSemester),
    scale: calculated
      ? getIncomeScale(form.incomeYear)
      : null,
    bracket: calculated
      ? nullableString(form.incomeBracket)
      : null,
  };
}

// 거주지 API 객체 생성
function buildResidence(form) {
  if (!form.residenceStatus) {
    return null;
  }

  if (form.residenceStatus !== 'REGISTERED') {
    return {
      status: form.residenceStatus,
      sidoCode: null,
      sigunguCode: null,
    };
  }

  return {
    status: 'REGISTERED',
    sidoCode: form.residenceCode.slice(0, 2),
    sigunguCode: form.residenceCode,
  };
}

// 학생 프로필 API 요청 데이터 생성
function buildProfilePayload(form) {
  return {
    departmentCode: nullableString(
      form.departmentCode
    ),

    grade: nullableNumber(form.grade),

    enrollmentStatus: nullableString(
      form.enrollmentStatus
    ),

    cumulativeGpa: toApiGpa(
      form.totalGpa,
      form.totalScale
    ),

    previousSemesterGpa: toApiGpa(
      form.semesterGpa,
      form.semesterScale
    ),

    incomeAssessment: buildIncomeAssessment(form),

    specialEligibility: nullableString(
      form.specialEligibility
    ),

    volunteerMinutes: getTotalVolunteerMinutes(form),

    birthDate: nullableString(form.birthDate),

    residence: buildResidence(form),

    gender: nullableString(form.gender),

    nationalityType: nullableString(
      form.nationalityType
    ),
  };
}

// 서버 프로필을 화면 입력값으로 변환
function profileToForm(profile) {
  if (!profile) {
    return { ...initialForm };
  }

  const department = getDepartmentByCode(
    profile.departmentCode
  );

  const residence = getResidenceByCode(
    profile.residence?.sigunguCode
  );

  const volunteerMinutes =
    profile.volunteerMinutes;

  return {
    ...initialForm,

    campus: department?.campus ?? '',

    nationalityType: profile.nationalityType ?? '',

    college: department?.college ?? '',

    departmentCode:
      profile.departmentCode ?? '',

    grade: toInputValue(profile.grade),

    enrollmentStatus:
      profile.enrollmentStatus ?? '',

    totalGpa: toInputValue(
      profile.cumulativeGpa
    ),

    totalScale: '4.5',

    semesterGpa: toInputValue(
      profile.previousSemesterGpa
    ),

    semesterScale: '4.5',

    incomeStatus:
      profile.incomeAssessment?.status ?? '',

    incomeYear: toInputValue(
      profile.incomeAssessment?.year
    ),

    incomeSemester: toInputValue(
      profile.incomeAssessment?.semester
    ),

    incomeBracket: toInputValue(
      profile.incomeAssessment?.bracket
    ),

    specialEligibility:
      profile.specialEligibility ?? '',

    volunteerHours:
      volunteerMinutes == null
        ? ''
        : String(
            Number((volunteerMinutes / 60).toFixed(6))
          ),

    birthDate: profile.birthDate ?? '',

    residenceStatus:
      profile.residence?.status ?? '',

    province: residence?.province ?? '',

    residenceCode:
      profile.residence?.sigunguCode ?? '',

    gender: profile.gender ?? '',
  };
}

// 학점 공통 입력 컴포넌트
function GpaField({
  id,
  label,
  value,
  scale,
  placeholder,
  onValueChange,
  onScaleChange,
}) {
  const invalid = !validateGpa(value, scale);

  return (
    <div className="min-w-0">
      <FieldLabel
        htmlFor={id}
        className="mb-2"
      >
        {label}
      </FieldLabel>

      <div className="flex min-w-0 items-center gap-2">
        <Field
          id={id}
          type="number"
          step="0.01"
          min="0"
          max={scale}
          placeholder={placeholder}
          value={value}
          aria-invalid={invalid}
          aria-describedby={
            invalid ? `${id}-error` : undefined
          }
          onChange={(event) =>
            onValueChange(event.target.value)
          }
          wrapperClassName="min-w-0 flex-1"
          className={
            invalid
              ? '!border-orange-500 !bg-orange-50'
              : ''
          }
        />

        <span className="text-sm text-gray-600">
          /
        </span>

        <Select
          id={`${id}-scale`}
          aria-label={`${label} 만점`}
          options={scaleOptions}
          placeholder=""
          value={scale}
          onChange={(event) =>
            onScaleChange(event.target.value)
          }
          wrapperClassName="w-24 shrink-0"
        />
      </div>

      {invalid && (
        <p
          id={`${id}-error`}
          role="alert"
          className="mt-2 text-xs font-medium text-orange-700"
        >
          0점 이상 {scale}점 이하로 입력해 주세요.
        </p>
      )}

      {!invalid &&
        value !== '' &&
        scale === '4.3' && (
          <p className="mt-2 text-xs text-blue-700">
            4.5 만점 환산:{' '}
            {convertTo45(value, scale).toFixed(2)}
            점
          </p>
        )}
    </div>
  );
}

function ProfilePage() {
  const navigate = useNavigate();

  const role = useAuthStore(
    (state) => state.role
  );

  const userId = useAuthStore(
    (state) => state.userId
  );

  const [form, setForm] = useState({
    ...initialForm,
  });

  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isIncomeGuideOpen, setIsIncomeGuideOpen] =
    useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [isResetModalOpen, setIsResetModalOpen] =
    useState(false);

  const savingRef = useRef(false);

  // 저장된 학생 정보 불러오기
  useEffect(() => {
    let active = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setLoadError('');
      setFormError('');
      setForm({ ...initialForm });

      try {
        if (role !== 'USER') return;

        const profile = await getStudentProfile();

        if (!active) return;

        setForm(profileToForm(profile));
      } catch (error) {
        if (!active) return;

        if (error.response?.status === 404) {
          setForm({ ...initialForm });
        } else {
          setLoadError(
            getErrorMessage(
              error,
              '학생 정보를 불러오지 못했습니다.'
            )
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      active = false;
    };
  }, [role, userId]);

  // 개별 입력값 변경
  const updateField = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError('');
  };

  // 캠퍼스 변경
  const handleCampusChange = (value) => {
    setForm((previous) => ({
      ...previous,
      campus: value,
      college: '',
      departmentCode: '',
      grade: '',
    }));

    setFormError('');
  };

  // 소속 대학 변경
  const handleCollegeChange = (value) => {
    setForm((previous) => ({
      ...previous,
      college: value,
      departmentCode: '',
      grade: '',
    }));

    setFormError('');
  };

  // 학과 변경
  const handleDepartmentChange = (value) => {
    const department = getDepartmentByCode(value);

    setForm((previous) => ({
      ...previous,
      departmentCode: value,
      grade:
        department?.maxGrade != null &&
        Number(previous.grade) > department.maxGrade
          ? ''
          : previous.grade,
    }));

    setFormError('');
  };

  // 소득구간 산정 상태 변경
  const handleIncomeStatusChange = (value) => {
    setForm((previous) => ({
      ...previous,
      incomeStatus: value,

      incomeYear:
        value === ''
          ? ''
          : previous.incomeYear,

      incomeSemester:
        value === ''
          ? ''
          : previous.incomeSemester,

      incomeBracket:
        value === 'CALCULATED'
          ? previous.incomeBracket
          : '',
    }));

    setFormError('');
  };

  // 소득구간 산정 연도 변경
  const handleIncomeYearChange = (value) => {
    setForm((previous) => ({
      ...previous,
      incomeYear: value,

      incomeBracket:
        getIncomeScale(previous.incomeYear) ===
        getIncomeScale(value)
          ? previous.incomeBracket
          : '',
    }));

    setFormError('');
  };

  // 주민등록 상태 변경
  const handleResidenceStatusChange = (value) => {
    setForm((previous) => ({
      ...previous,
      residenceStatus: value,

      province:
        value === 'REGISTERED'
          ? previous.province
          : '',

      residenceCode:
        value === 'REGISTERED'
          ? previous.residenceCode
          : '',
    }));

    setFormError('');
  };

  // 시·도 변경
  const handleProvinceChange = (value) => {
    const districts = getDistricts(value);

    // 세종특별자치시처럼 별도 시·군·구가
    // 없는 지역은 자동으로 해당 코드 선택
    const standaloneRegion =
      districts.length === 1 &&
      districts[0].district === '';

    setForm((previous) => ({
      ...previous,
      province: value,
      residenceCode: standaloneRegion
        ? districts[0].code
        : '',
    }));

    setFormError('');
  };

  // 선택된 학과 정보
  const selectedDepartment =
    getDepartmentByCode(form.departmentCode);

  const unknownDepartment =
    form.departmentCode !== '' &&
    !selectedDepartment;

  const unknownResidence =
    form.residenceCode !== '' &&
    !getResidenceByCode(form.residenceCode);

  // 학과별 최대 학년
  const maxGrade =
    selectedDepartment?.maxGrade ??
    maximumKnownGrade;

  const gradeOptions = Array.from(
    { length: maxGrade },
    (_, index) => ({
      value: String(index + 1),
      label: `${index + 1}학년`,
    })
  );

  // 캠퍼스별 대학 선택지
  const availableColleges =
    collegesByCampus[form.campus] ?? [];

  const collegeOptions = toOptions(
    availableColleges
  );

  // 대학별 학과 선택지
  const availableDepartments =
    getDepartments(form.college);

  const departmentOptions =
    availableDepartments.map((item) => ({
      value: item.code,
      label: item.name,
    }));

  // 시·도별 주소 선택지
  const availableDistricts =
    getDistricts(form.province);

  const districtOptions =
    availableDistricts.map((item) => ({
      value: item.code,
      label: item.district || item.name,
    }));

  // 소득구간 선택지
  const incomeBracketOptions =
    getIncomeBracketOptions(form.incomeYear);

  // 입력값 오류 검사
  const volunteerHoursInvalid =
    form.volunteerHours !== '' &&
    (
      !Number.isFinite(Number(form.volunteerHours)) ||
      Number(form.volunteerHours) < 0
    );

  const birthDateInvalid =
    !validateBirthDate(form.birthDate);

  // 초기화 확인 모달
  const handleReset = () => {
    setIsResetModalOpen(true);
  };

  const closeResetModal = useCallback(() => {
    setIsResetModalOpen(false);
  }, []);

  const confirmReset = () => {
    setForm({ ...initialForm });
    setFormError('');
    closeResetModal();
  };

  // 저장 전 전체 입력값 검사
  const validateForm = () => {
    if (
      form.college &&
      !availableColleges.includes(form.college)
    ) {
      return '선택한 캠퍼스에 해당하는 소속 대학을 선택해 주세요.';
    }

    if (
      form.campus &&
      !form.departmentCode
    ) {
      return '캠퍼스를 선택했다면 소속 대학과 학과도 선택해 주세요. 모르는 경우 캠퍼스 선택을 해제해 주세요.';
    }

    if (
      form.nationalityType &&
      !nationalityOptions.some(
        (item) => item.value === form.nationalityType
      )
    ) {
      return '국적을 다시 선택해 주세요.';
    }

    if (unknownDepartment) {
      return '저장된 학과 코드를 확인할 수 없습니다. 소속 대학과 학과를 다시 선택해 주세요.';
    }

    if (
      form.departmentCode &&
      !availableDepartments.some(
        (item) =>
          item.code === form.departmentCode
      )
    ) {
      return '선택한 소속 대학에 해당하는 학과를 선택해 주세요.';
    }

    if (
      form.college &&
      !form.departmentCode
    ) {
      return '소속 대학을 선택했다면 학과도 선택해 주세요. 모르는 경우 소속 대학을 미입력 상태로 변경해 주세요.';
    }

    if (
      form.grade !== '' &&
      (
        !Number.isInteger(Number(form.grade)) ||
        Number(form.grade) < 1 ||
        Number(form.grade) > maxGrade
      )
    ) {
      return `학년은 1~${maxGrade}학년 범위에서 선택해 주세요.`;
    }

    if (
      !validateGpa(
        form.totalGpa,
        form.totalScale
      ) ||
      !validateGpa(
        form.semesterGpa,
        form.semesterScale
      )
    ) {
      return '학점은 0점 이상, 선택한 만점 이하로 입력해 주세요.';
    }

    if (volunteerHoursInvalid) {
      return '봉사시간은 0 이상의 숫자로 입력해 주세요.';
    }

    const totalVolunteerMinutes =
      getTotalVolunteerMinutes(form);

    if (
      totalVolunteerMinutes !== null &&
      !Number.isSafeInteger(totalVolunteerMinutes)
    ) {
      return '봉사시간의 입력 범위를 확인해 주세요.';
    }

    if (birthDateInvalid) {
      return '올바른 생년월일을 입력해 주세요. 미래 날짜는 입력할 수 없습니다.';
    }

    // 소득구간 검사
    if (form.incomeStatus) {
      const hasYear =
        form.incomeYear !== '';

      const hasSemester =
        form.incomeSemester !== '';

      if (hasYear !== hasSemester) {
        return '소득구간 산정 연도와 학기는 함께 입력해 주세요.';
      }

      if (
        hasYear &&
        (
          !Number.isInteger(
            Number(form.incomeYear)
          ) ||
          Number(form.incomeYear) < 1
        )
      ) {
        return '소득구간 산정 연도를 올바르게 입력해 주세요.';
      }

      if (
        hasSemester &&
        !['1', '2'].includes(
          form.incomeSemester
        )
      ) {
        return '소득구간 산정 학기를 확인해 주세요.';
      }

      if (
        form.incomeStatus === 'CALCULATED'
      ) {
        if (
          !hasYear ||
          !hasSemester ||
          !form.incomeBracket
        ) {
          return '산정 완료를 선택한 경우 연도, 학기, 소득구간을 모두 입력해 주세요.';
        }

        const validBracket =
          incomeBracketOptions.some(
            (item) =>
              item.value === form.incomeBracket
          );

        if (!validBracket) {
          return '산정 연도에 해당하는 소득구간을 선택해 주세요.';
        }
      }
    }

    // 거주지 검사
    if (
      form.residenceStatus === 'REGISTERED'
    ) {
      if (
        !form.province ||
        !form.residenceCode ||
        unknownResidence
      ) {
        return '주민등록 되어 있는 시·도와 시·군·구를 선택해 주세요.';
      }

      const validResidence =
        availableDistricts.some(
          (item) =>
            item.code === form.residenceCode
        );

      if (!validResidence) {
        return '선택한 시·도에 해당하는 주소지를 선택해 주세요.';
      }
    }

    return '';
  };

  // 학생 정보 저장 및 장학금 조회
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (savingRef.current) return;

    setFormError('');

    if (role !== 'USER') {
      setFormError(
        '로그인 후 장학금을 조회할 수 있어요.'
      );
      return;
    }

    const validationError = validateForm();

    if (validationError) {
      setFormError(validationError);
      return;
    }

    savingRef.current = true;
    setIsSaving(true);

    try {
      const payload =
        buildProfilePayload(form);

      // API-004: 학생 정보 전체 교체
      // 기존 11개 키와 nationalityType을 전송
      await saveStudentProfile(payload);

      // 결과 화면에서 최신 프로필 버전으로 분석
      navigate('/results');
    } catch (error) {
      const errors =
        error.response?.data?.errors;

      const fieldErrors =
        Array.isArray(errors)
          ? errors
              .map((item) =>
                item.field
                  ? `${item.field}: ${item.reason ?? '입력값 확인 필요'}`
                  : item.reason
              )
              .filter(Boolean)
              .join(' / ')
          : '';

      const message = getErrorMessage(
        error,
        '학생 정보를 저장하지 못했습니다.'
      );

      setFormError(
        fieldErrors
          ? `${message} (${fieldErrors})`
          : message
      );
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  };

  // 비로그인 사용자 안내
  if (role !== 'USER') {
    return (
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto max-w-3xl">
          <Card padding="large">
            <h1 className="text-2xl font-bold text-gray-900">
              학생 정보
            </h1>

            <p className="mt-4 text-gray-600">
              로그인 후 학생 정보를 입력하고
              맞춤 장학금을 확인할 수 있어요.
            </p>

            <Button
              type="button"
              className="mt-5"
              onClick={() => navigate('/login')}
            >
              로그인하기
            </Button>
          </Card>
        </div>
      </main>
    );
  }

  // 로딩 및 조회 오류 화면
  if (isLoading || loadError) {
    return (
      <main className="min-h-screen px-4 py-10">
        <div className="mx-auto max-w-6xl">
          <Card padding="large">
            <h1 className="text-2xl font-bold text-gray-900">
              학생 정보
            </h1>

            {isLoading ? (
              <p className="mt-4 text-gray-600">
                학생 정보를 불러오는 중입니다.
              </p>
            ) : (
              <>
                <Alert
                  type="error"
                  message={loadError}
                  className="mt-4"
                />

                <Button
                  type="button"
                  className="mt-4"
                  onClick={() =>
                    window.location.reload()
                  }
                >
                  다시 시도
                </Button>
              </>
            )}
          </Card>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">

        {/* 학생 정보 입력 카드 */}
        <Card padding="large">
          <h1 className="text-2xl font-bold text-gray-900">
            학생 정보 입력
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            입력한 정보를 장학금 자격요건과 비교해요.
          </p>

          <Alert
            type="info"
            message="모르는 항목은 비워 두어도 괜찮아요. 입력하지 않은 정보가 필요한 장학금은 확인 필요로 표시될 수 있어요."
            className="mt-4"
          />

          {unknownDepartment && (
            <Alert
              type="error"
              message={`저장된 학과 코드(${form.departmentCode})를 현재 학과 목록에서 찾을 수 없습니다. 학과를 다시 선택해 주세요.`}
              className="mt-4"
            />
          )}

          {unknownResidence && (
            <Alert
              type="error"
              message="저장된 주소 코드를 현재 주소 목록에서 찾을 수 없습니다. 주소지를 다시 선택해 주세요."
              className="mt-4"
            />
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-7"
          >
            <div className="grid grid-cols-1 gap-x-5 gap-y-6 sm:grid-cols-2">

              {/* 캠퍼스 */}
              <div className="min-w-0 sm:col-span-2">
                <ChoiceBlocks
                  label="캠퍼스"
                  options={campusOptions}
                  value={form.campus}
                  onChange={handleCampusChange}
                />
              </div>

              {/* 학과 */}
              <fieldset className="min-w-0 sm:col-span-2">
                <legend className="mb-2 block text-sm font-semibold text-gray-800">
                  학과
                </legend>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                  <div className="min-w-0">
                    <FieldLabel
                      htmlFor="college"
                      className="mb-2 !text-xs !font-medium !text-gray-600"
                    >
                      소속 대학
                    </FieldLabel>

                    <Select
                      id="college"
                      disabled={!form.campus}
                      options={collegeOptions}
                      placeholder="소속 대학 선택"
                      placeholderDisabled={false}
                      value={form.college}
                      onChange={(event) =>
                        handleCollegeChange(
                          event.target.value
                        )
                      }
                    />
                  </div>

                  <div className="min-w-0">
                    <FieldLabel
                      htmlFor="department"
                      className="mb-2 !text-xs !font-medium !text-gray-600"
                    >
                      학과 및 전공
                    </FieldLabel>

                    <Select
                      id="department"
                      disabled={!form.college}
                      options={departmentOptions}
                      placeholder="학과 및 전공 선택"
                      placeholderDisabled={false}
                      value={form.departmentCode}
                      onChange={(event) =>
                        handleDepartmentChange(
                          event.target.value
                        )
                      }
                    />
                  </div>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-gray-600">
                  가천대학교 학과 및 전공 목록 기준
                </p>

                {selectedDepartment &&
                  selectedDepartment.maxGrade == null && (
                    <p className="mt-2 text-xs text-orange-700">
                      최대 학년 확인이 필요한 학과입니다.
                      저장 시 서버의 학년 기준이 적용됩니다.
                    </p>
                  )}
              </fieldset>

              {/* 학년 */}
              <Select
                id="grade"
                label="학년"
                options={gradeOptions}
                placeholder="학년 선택"
                placeholderDisabled={false}
                value={form.grade}
                onChange={(event) =>
                  updateField(
                    'grade',
                    event.target.value
                  )
                }
              />

              {/* 학적 상태 */}
              <Select
                id="enrollment"
                label="학적 상태"
                options={enrollmentOptions}
                placeholder="학적 상태 선택"
                placeholderDisabled={false}
                value={form.enrollmentStatus}
                onChange={(event) =>
                  updateField(
                    'enrollmentStatus',
                    event.target.value
                  )
                }
              />

              {/* 전체 학점 */}
              <GpaField
                id="totalGpa"
                label="전체 학점"
                value={form.totalGpa}
                scale={form.totalScale}
                placeholder="3.30"
                onValueChange={(value) =>
                  updateField('totalGpa', value)
                }
                onScaleChange={(value) =>
                  updateField('totalScale', value)
                }
              />

              {/* 직전 학기 학점 */}
              <GpaField
                id="semesterGpa"
                label="직전 학기 학점"
                value={form.semesterGpa}
                scale={form.semesterScale}
                placeholder="3.60"
                onValueChange={(value) =>
                  updateField('semesterGpa', value)
                }
                onScaleChange={(value) =>
                  updateField('semesterScale', value)
                }
              />

              {/* 소득구간 */}
              <fieldset className="min-w-0 sm:col-span-2">
                <legend className="mb-2 block text-sm font-semibold text-gray-800">
                  소득구간
                </legend>

                <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">

                  <Select
                    id="incomeStatus"
                    label="소득구간 산정 상태"
                    options={incomeStatusOptions}
                    placeholder="산정 상태 선택"
                    placeholderDisabled={false}
                    value={form.incomeStatus}
                    onChange={(event) =>
                      handleIncomeStatusChange(
                        event.target.value
                      )
                    }
                  />

                  {form.incomeStatus !== '' && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                      <Field
                        id="incomeYear"
                        label="산정 연도"
                        type="number"
                        min="1"
                        step="1"
                        placeholder="2026"
                        value={form.incomeYear}
                        onChange={(event) =>
                          handleIncomeYearChange(
                            event.target.value
                          )
                        }
                      />

                      <Select
                        id="incomeSemester"
                        label="산정 학기"
                        options={semesterOptions}
                        placeholder="학기 선택"
                        placeholderDisabled={false}
                        value={form.incomeSemester}
                        onChange={(event) =>
                          updateField(
                            'incomeSemester',
                            event.target.value
                          )
                        }
                      />
                    </div>
                  )}

                  {form.incomeStatus ===
                    'CALCULATED' && (
                      <Select
                        id="incomeBracket"
                        label="소득구간"
                        disabled={
                          !getIncomeScale(
                            form.incomeYear
                          )
                        }
                        options={incomeBracketOptions}
                        placeholder="소득구간 선택"
                        placeholderDisabled={false}
                        value={form.incomeBracket}
                        onChange={(event) =>
                          updateField(
                            'incomeBracket',
                            event.target.value
                          )
                        }
                      />
                    )}

                  <p className="text-xs leading-relaxed text-gray-600">
                    2026년까지는 1~10구간,
                    2027년부터는 가~마 구간을 적용해요.
                    산정 완료를 선택하면 연도와 학기,
                    소득구간을 모두 입력해 주세요.
                  </p>

                  <button
                    type="button"
                    onClick={() => setIsIncomeGuideOpen(true)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full border border-blue-600 text-xs">
                      ?
                    </span>
                    소득분위를 모르시나요?
                  </button>
                </div>
              </fieldset>

              {/* 특수 자격조건 */}
              <div className="min-w-0 sm:col-span-2">
                <Select
                  id="specialEligibility"
                  label="특수 자격조건"
                  options={specialEligibilityOptions}
                  placeholder="해당 자격조건 선택"
                  placeholderDisabled={false}
                  value={form.specialEligibility}
                  onChange={(event) =>
                    updateField(
                      'specialEligibility',
                      event.target.value
                    )
                  }
                />
              </div>

              {/* 봉사시간 */}
              <div className="min-w-0">
                <Field
                  id="volunteerHours"
                  label="봉사시간"
                  type="number"
                  min="0"
                  step="any"
                  placeholder="27.5"
                  suffix="시간"
                  value={form.volunteerHours}
                  className={
                    volunteerHoursInvalid
                      ? '!border-orange-500 !bg-orange-50'
                      : ''
                  }
                  onChange={(event) =>
                    updateField(
                      'volunteerHours',
                      event.target.value
                    )
                  }
                />

                <p className="mt-2 text-xs text-gray-600">
                  소수점 입력 가능 (예: 27.5시간)
                </p>

                {volunteerHoursInvalid && (
                  <p className="mt-2 text-xs text-orange-700">
                    0 이상의 숫자로 입력해 주세요.
                  </p>
                )}
              </div>

              {/* 생년월일 */}
              <Field
                id="birthDate"
                label="생년월일"
                type="date"
                min="0001-01-01"
                max={getToday()}
                value={form.birthDate}
                error={
                  birthDateInvalid
                    ? '올바른 생년월일을 입력해 주세요.'
                    : ''
                }
                className={
                  birthDateInvalid
                    ? '!border-orange-500 !bg-orange-50'
                    : ''
                }
                onChange={(event) =>
                  updateField(
                    'birthDate',
                    event.target.value
                  )
                }
              />

              {/* 국적 */}
              <div className="min-w-0 sm:col-span-2">
                <ChoiceBlocks
                  label="국적"
                  options={nationalityOptions}
                  value={form.nationalityType}
                  onChange={(value) =>
                    updateField('nationalityType', value)
                  }
                />
              </div>

              {/* 성별 */}
              <div className="min-w-0 sm:col-span-2">
                <RadioGroup
                  label="성별"
                  name="gender"
                  options={genderOptions}
                  value={form.gender}
                  onChange={(event) =>
                    updateField(
                      'gender',
                      event.target.value
                    )
                  }
                />
                {form.gender === 'OTHER' && (
                  <p className="mt-2 text-xs text-gray-600">
                    기존 성별 정보가 저장되어 있습니다.
                    변경하려면 위 항목을 선택해 주세요.
                  </p>
                )}
              </div>

              {/* 주소지 */}
              <fieldset className="min-w-0 sm:col-span-2">
                <legend className="mb-2 block text-sm font-semibold text-gray-800">
                  주소지
                </legend>

                <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">

                  <Select
                    id="residenceStatus"
                    label="주민등록 상태"
                    options={residenceStatusOptions}
                    placeholder="주민등록 상태 선택"
                    placeholderDisabled={false}
                    value={form.residenceStatus}
                    onChange={(event) =>
                      handleResidenceStatusChange(
                        event.target.value
                      )
                    }
                  />

                  {form.residenceStatus ===
                    'REGISTERED' && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">

                        <Select
                          id="province"
                          label="시·도"
                          options={provinceOptions}
                          placeholder="시·도 선택"
                          placeholderDisabled={false}
                          value={form.province}
                          onChange={(event) =>
                            handleProvinceChange(
                              event.target.value
                            )
                          }
                        />

                        <Select
                          id="district"
                          label="시·군·구"
                          disabled={!form.province}
                          options={districtOptions}
                          placeholder="시·군·구 선택"
                          placeholderDisabled={false}
                          value={form.residenceCode}
                          onChange={(event) =>
                            updateField(
                              'residenceCode',
                              event.target.value
                            )
                          }
                        />
                      </div>
                    )}

                  <p className="text-xs leading-relaxed text-gray-600">
                    주민등록상 주소지를 선택해 주세요.
                    거주기간 등 별도 자격조건은
                    장학금 공고에서 추가로 확인해 주세요.
                  </p>
                </div>
              </fieldset>
            </div>

            {/* 오류 메시지 */}
            <Alert
              type="error"
              message={formError}
              className="mt-5"
            />

            {/* 하단 버튼 */}
            <div className="mt-7 flex flex-wrap justify-end gap-2 border-t border-gray-300 pt-5">

              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={handleReset}
                className="!px-5"
              >
                초기화
              </Button>

              <Button
                type="submit"
                disabled={isSaving}
                loading={isSaving}
                loadingText="저장 중..."
              >
                장학금 조회하기
              </Button>
            </div>
          </form>
        </Card>

        {/* 오른쪽 안내 카드 */}
        <aside className="min-w-0 space-y-4">

          {/* 장학금 판정 안내 */}
          <Card>
            <h2 className="text-lg font-bold text-gray-900">
              조회하면 이렇게 나눠 보여드려요
            </h2>

            <div className="mt-5 space-y-4">
              {scholarshipStatuses.map(
                (status) => (
                  <Card
                    key={status.label}
                    variant={status.cardVariant}
                    padding="small"
                    className={`
                      flex flex-col items-start gap-3
                      !rounded-xl
                      ${
                        status.cardVariant === 'gray'
                          ? '!border-gray-400'
                          : ''
                      }
                    `}
                  >
                    <Badge
                      variant={status.badgeVariant}
                      className="!px-3 !py-2 !text-sm !font-bold"
                    >
                      {status.label}
                    </Badge>

                    <p className="text-base font-medium leading-relaxed text-gray-800">
                      {status.description}
                    </p>
                  </Card>
                )
              )}
            </div>

            <p className="mt-5 border-t border-gray-300 pt-4 text-sm leading-relaxed text-gray-600">
              미충족 조건과 상세 판정 근거,
              공고 원문 출처를 함께 제공해요.
            </p>
          </Card>

          {/* 학점 입력 안내 */}
          <Card>
            <h2 className="text-base font-bold text-gray-900">
              학점 입력 안내
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              전체 학점과 직전 학기 학점을
              각각 입력해 주세요.
              4.5 또는 4.3 만점 기준을
              선택할 수 있어요.
            </p>

            <Alert
              type="info"
              message="4.3 만점으로 입력하면 4.5 만점 환산값을 확인할 수 있어요."
              className="mt-4 !border-blue-200 !p-3"
            />
          </Card>

          {/* 미입력 항목 안내 */}
          <Card>
            <h2 className="text-base font-bold text-gray-900">
              미입력 항목 안내
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              정확히 알지 못하는 정보는
              입력하지 않아도 괜찮아요.
              필요한 정보가 부족하면
              일부 장학금의 지원 자격을
              확정하기 어려울 수 있어요.
            </p>
          </Card>

          {/* 개인정보 안내 */}
          <Card>
            <h2 className="text-base font-bold text-gray-900">
              개인정보 안내
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              입력한 정보는 장학금 자격 분석을
              위한 정보예요.
              로그인한 계정에 저장되며,
              학생 정보 화면에서 다시 수정할 수 있어요.
            </p>
          </Card>
        </aside>
      </div>

      {/* 초기화 확인 모달 */}
      <IncomeGuideModal
        open={isIncomeGuideOpen}
        onClose={() => setIsIncomeGuideOpen(false)}
      />

      <Modal
        open={isResetModalOpen}
        onClose={closeResetModal}
        title="학생 정보 초기화"
        size="sm"
        footer={
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              fullWidth
              onClick={closeResetModal}
            >
              취소
            </Button>

            <Button
              type="button"
              variant="primary"
              fullWidth
              onClick={confirmReset}
            >
              초기화
            </Button>
          </div>
        }
      >
        <p className="font-medium text-gray-800">
          입력한 내용을 모두 지우시겠습니까?
        </p>

        <p className="mt-2 text-sm text-gray-600">
          현재 화면의 입력값이 초기화됩니다.
          서버에 저장된 정보는 장학금 조회하기
          버튼을 눌러 다시 저장할 때 변경됩니다.
        </p>
      </Modal>
    </main>
  );
}

export default ProfilePage;