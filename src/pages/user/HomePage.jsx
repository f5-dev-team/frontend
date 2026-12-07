// W-000: 사용자 홈페이지

import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { hasStudentProfile } from '../../utils/landing';
import useAuthStore from '../../store/useAuthStore';

// 현재 서비스 대상 대학 설정
// 추후 서비스 대상 대학 변경 시 수정 가능
const university = {
  name: '가천대학교',
  emailDomain: 'gachon.ac.kr',
  backgroundImage: '/images/campus.jpg',
};

// 서비스 아이콘
function ServiceIcon({ type, className = 'h-9 w-9' }) {
  const icons = {
    profile: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21v-2a8 8 0 0 1 16 0v2" />
      </>
    ),

    scholarship: (
      <>
        <path d="M2 9l10-5 10 5-10 5-10-5z" />
        <path d="M6 11v6c3 4 9 4 12 0v-6" />
        <path d="M22 9v7" />
      </>
    ),

    eligibility: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <rect x="9" y="2" width="6" height="4" rx="1" />
        <path d="M9 13l2 2 4-5" />
      </>
    ),

    notification: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),

    arrow: (
      <>
        <path d="M4 12h16" />
        <path d="M14 6l6 6-6 6" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M8 12l3 3 5-6" />
      </>
    ),

    question: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" />
        <path d="M12 17h.01" />
      </>
    ),

    cross: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </>
    ),

    spark: (
      <>
        <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z" />
      </>
    ),
  };

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
}

// 주요 서비스 메뉴
const services = [
  {
    icon: 'profile',
    title: '학생 정보',
    description: '내 학생 정보 입력 및 관리',
    path: '/profile',
  },
  {
    icon: 'scholarship',
    title: '장학금 추천',
    description: '나에게 맞는 장학금 확인',
    path: '/results',
  },
  {
    icon: 'eligibility',
    title: '지원 자격 판정',
    description: '자격조건 및 판정 근거 확인',
    path: '/results',
  },
  {
    icon: 'notification',
    title: '알림',
    description: '신규 공고 및 마감 정보 확인',
    path: '/notifications',
  },
];

// 서비스 이용 절차
const steps = [
  {
    number: '01',
    title: '회원가입 및 로그인',
    description: '대학 이메일로 회원가입',
  },
  {
    number: '02',
    title: '학생 정보 입력',
    description: '장학금 분석에 필요한 정보 입력',
  },
  {
    number: '03',
    title: '장학금 분석',
    description: '내 정보와 지원 자격 비교',
  },
  {
    number: '04',
    title: '추천 결과 확인',
    description: '지원 자격 및 판정 근거 확인',
  },
];

// 장학금 판정 상태
const statuses = [
  {
    title: '적격',
    description: '확인된 필수 지원 자격을 모두 충족한 상태',
    icon: 'check',
    barStyle: 'bg-blue-600',
    iconStyle: 'bg-blue-100 text-blue-700',
    cardStyle: 'border-blue-100 bg-white',
    badgeStyle: 'bg-blue-600 text-white',
  },
  {
    title: '확인 필요',
    description: '공고의 추가 자격조건을 확인해야 하는 상태',
    icon: 'question',
    barStyle: 'bg-slate-500',
    iconStyle: 'bg-slate-100 text-slate-700',
    cardStyle: 'border-slate-200 bg-white',
    badgeStyle: 'bg-slate-600 text-white',
  },
  {
    title: '부적격',
    description: '하나 이상의 필수 지원 자격을 충족하지 못한 상태',
    icon: 'cross',
    barStyle: 'bg-orange-500',
    iconStyle: 'bg-orange-100 text-orange-700',
    cardStyle: 'border-orange-100 bg-white',
    badgeStyle: 'bg-orange-600 text-white',
  },
];

function HomePage() {
  const navigate = useNavigate();

  const accessToken = useAuthStore((state) => state.accessToken);
  const role = useAuthStore((state) => state.role);

  const isLoggedIn = Boolean(accessToken) && role !== 'ADMIN';

  // 로그인 + 학생 정보 저장 사용자는 추천 결과를 기본 화면으로
  // 'CHECKING' → 'RESULTS' 또는 'HOME'
  const [landing, setLanding] = useState(
    role === 'USER' && accessToken ? 'CHECKING' : 'HOME'
  );

  useEffect(() => {
    if (role !== 'USER' || !accessToken) {
      setLanding('HOME');
      return undefined;
    }

    let ignore = false;
    setLanding('CHECKING');

    hasStudentProfile().then((saved) => {
      if (!ignore) setLanding(saved ? 'RESULTS' : 'HOME');
    });

    return () => {
      ignore = true;
    };
  }, [role, accessToken]);

  // 비로그인 사용자는 로그인 페이지로 이동
  const handleServiceClick = (path) => {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }

    navigate(path);
  };

  if (landing === 'RESULTS') {
    return <Navigate to="/results" replace />;
  }

  if (landing === 'CHECKING') {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-white">
        <p className="text-sm text-gray-500">불러오는 중...</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-white">

      {/* =========================
          메인 배너
      ========================= */}
      <section
        className="relative overflow-hidden bg-[#123451] bg-cover bg-center"
        style={{
          backgroundImage: `
            linear-gradient(
              90deg,
              rgba(10, 36, 65, 0.86) 0%,
              rgba(15, 48, 80, 0.62) 45%,
              rgba(15, 48, 80, 0.22) 100%
            ),
            url("${university.backgroundImage}")
          `,
          backgroundPosition: 'center 35%',
        }}
      >
        <div className="relative mx-auto grid min-h-[520px] max-w-7xl items-center gap-10 px-6 py-14 md:px-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16 lg:py-20">

          {/* 왼쪽 서비스 소개 */}
          <div className="text-white">

            <p className="mb-5 text-xs font-semibold tracking-[0.2em] text-blue-200 sm:text-sm">
              SMART SCHOLARSHIP SERVICE
            </p>

            <h1 className="text-4xl font-bold leading-tight tracking-tight drop-shadow-lg sm:text-5xl lg:text-6xl">
              나에게 맞는 장학금,
              <br />
              장학핏에서 찾다.
            </h1>

            <div className="my-7 h-1 w-16 rounded-full bg-sky-400" />

            <p className="text-lg font-medium leading-relaxed text-white md:text-xl">
              복잡한 장학금 지원 조건을 한 번에.
            </p>

            <p className="mt-3 max-w-xl text-base leading-relaxed text-blue-50 md:text-lg">
              내 학생 정보를 기반으로 지원 가능한 장학금과
              <br className="hidden sm:block" />
              상세한 판정 근거를 확인해 보세요.
            </p>

            <div className="mt-8 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-4 py-2 text-sm text-white backdrop-blur-sm">
                <span className="h-2 w-2 animate-pulse rounded-full bg-sky-300" />
                현재 {university.name} 학생 대상 서비스
              </span>
              {['맞춤 추천', '판정 근거 제공', '마감 알림'].map((chip) => (
                <span
                  key={chip}
                  className="hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-sm text-blue-50 ring-1 ring-white/20 backdrop-blur-sm sm:inline-flex"
                >
                  <ServiceIcon type="spark" className="h-3.5 w-3.5 text-sky-300" />
                  {chip}
                </span>
              ))}
            </div>

          </div>

          {/* 오른쪽 서비스 이용 카드 */}
          <div className="w-full max-w-md justify-self-center rounded-3xl border border-white/70 bg-white/95 p-7 shadow-[0_30px_60px_-20px_rgba(8,30,60,0.55)] ring-1 ring-blue-100/60 backdrop-blur-md sm:p-9 lg:justify-self-end">

            <div className="mb-6 flex items-center gap-3">

              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-sky-400 text-white shadow-md shadow-blue-500/30">
                <ServiceIcon
                  type={isLoggedIn ? 'check' : 'scholarship'}
                  className="h-7 w-7"
                />
              </div>

              <div>
                <p className="text-xs font-semibold tracking-wider text-blue-600">
                  JANGHAK FIT
                </p>

                <h2 className="text-2xl font-bold text-[#123451]">
                  {isLoggedIn
                    ? '환영합니다!'
                    : '장학핏 시작하기'}
                </h2>
              </div>

            </div>

            <p className="text-sm leading-relaxed text-gray-600">
              {isLoggedIn
                ? '내 학생 정보를 관리하고 나에게 맞는 장학금을 확인해 보세요.'
                : '나에게 맞는 장학금을 찾는 첫걸음, 장학핏과 함께 시작해 보세요.'}
            </p>

            <div className="my-6 border-t border-gray-200" />

            {isLoggedIn ? (
              <div className="space-y-3">

                <button
                  type="button"
                  onClick={() => navigate('/results')}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-3 font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30"
                >
                  추천 결과 확인
                  <ServiceIcon
                    type="arrow"
                    className="h-5 w-5"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="min-h-[52px] w-full rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-700 transition-colors hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700"
                >
                  학생 정보 관리
                </button>

                <p className="pt-3 text-center text-xs leading-relaxed text-gray-500">
                  학생 정보를 최신 상태로 유지해 주세요.
                </p>

              </div>
            ) : (
              <div className="space-y-3">

                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 px-4 py-3 font-semibold text-white shadow-lg shadow-blue-600/25 transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-600/30"
                >
                  로그인
                  <ServiceIcon
                    type="arrow"
                    className="h-5 w-5"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/signup')}
                  className="min-h-[52px] w-full rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-700 transition-colors hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700"
                >
                  회원가입
                </button>

                <p className="pt-3 text-center text-xs leading-relaxed text-gray-500">
                  {university.name} 이메일
                  <br />
                  @{university.emailDomain}로 가입할 수 있어요.
                </p>

              </div>
            )}

          </div>

        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-blue-50/40" />
      </section>

      {/* =========================
          주요 서비스 메뉴
      ========================= */}
      <section className="border-b border-blue-100 bg-gradient-to-br from-blue-50 via-[#edf5fc] to-sky-100">

        <div className="mx-auto max-w-6xl px-6 py-12 md:px-10">

          <div className="mb-10 text-center">

            <h2 className="text-2xl font-bold tracking-tight text-[#164b79] md:text-3xl">
              JANGHAK FIT SERVICE
            </h2>

            <p className="mt-2 text-sm text-gray-600 md:text-base">
              장학핏의 주요 서비스를 이용해 보세요.
            </p>

          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">

            {services.map((service) => (
              <button
                key={service.title}
                type="button"
                onClick={() => handleServiceClick(service.path)}
                className="group flex flex-col items-center rounded-2xl border border-blue-100/80 bg-white/90 px-4 py-7 text-center shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-300 hover:shadow-lg hover:shadow-blue-900/10"
              >

                <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-50 to-sky-100 text-[#165a94] transition-all duration-200 group-hover:from-blue-600 group-hover:to-sky-500 group-hover:text-white group-hover:shadow-md group-hover:shadow-blue-600/30">

                  <ServiceIcon
                    type={service.icon}
                    className="h-8 w-8"
                  />

                </div>

                <h3 className="font-bold text-[#123451] md:text-lg">
                  {service.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-gray-600 md:text-sm">
                  {service.description}
                </p>

                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-500/70 transition-colors duration-200 group-hover:text-blue-600">
                  바로가기
                  <ServiceIcon type="arrow" className="h-3.5 w-3.5" />
                </span>

              </button>
            ))}

          </div>

        </div>
      </section>

      {/* =========================
          서비스 이용 방법
      ========================= */}
      <section className="bg-white">

        <div className="mx-auto max-w-6xl px-6 py-14 md:px-10">

          <div className="mb-10 text-center">

            <p className="mb-2 text-xs font-bold tracking-widest text-blue-600">
              HOW IT WORKS
            </p>

            <h2 className="text-2xl font-bold text-[#123451] md:text-3xl">
              장학핏 이용 방법
            </h2>

            <p className="mt-3 text-sm text-gray-600 md:text-base">
              간단한 네 단계로 나에게 맞는 장학금을 찾아보세요.
            </p>

          </div>

          <div className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <div className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-12 hidden h-0.5 bg-gradient-to-r from-blue-200 via-sky-300 to-blue-200 lg:block" />

            {steps.map((step) => (
              <article
                key={step.number}
                className="relative rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm transition-shadow hover:shadow-md"
              >

                <div className="relative mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-sky-500 font-bold text-white shadow-md shadow-blue-600/30 ring-4 ring-white">
                  {step.number}
                </div>

                <h3 className="font-bold text-gray-900">
                  {step.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed text-gray-600">
                  {step.description}
                </p>

              </article>
            ))}

          </div>

        </div>
      </section>

      {/* =========================
          판정 상태 안내
      ========================= */}
      <section className="border-y border-gray-200 bg-slate-50">

        <div className="mx-auto max-w-6xl px-6 py-14 md:px-10">

          <div className="mb-8 text-center">

            <p className="mb-2 text-xs font-bold tracking-widest text-blue-600">
              ELIGIBILITY
            </p>

            <h2 className="text-2xl font-bold text-[#123451] md:text-3xl">
              한눈에 확인하는 지원 자격
            </h2>

            <p className="mt-3 text-sm text-gray-600 md:text-base">
              장학금 지원 자격을 세 가지 상태로 구분해요.
            </p>

          </div>

          <div className="grid gap-5 md:grid-cols-3">

            {statuses.map((status) => (
              <article
                key={status.title}
                className={`relative overflow-hidden rounded-2xl border p-6 shadow-sm ${status.cardStyle}`}
              >

                <div className={`absolute inset-x-0 top-0 h-1 ${status.barStyle}`} />

                <div className="flex items-center gap-3">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${status.iconStyle}`}>
                    <ServiceIcon type={status.icon} className="h-6 w-6" />
                  </span>
                  <span
                    className={`inline-flex rounded-lg px-3 py-1.5 text-sm font-semibold ${status.badgeStyle}`}
                  >
                    {status.title}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-gray-700">
                  {status.description}
                </p>

              </article>
            ))}

          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-gray-500 md:text-sm">
            장학핏의 분석 결과는 참고용이며,
            최종 지원 자격은 해당 장학금 공고 원문을 확인해 주세요.
          </p>

        </div>
      </section>

      {/* =========================
          푸터
      ========================= */}
      <footer className="bg-[#123451] text-white">

        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 py-9 md:flex-row md:items-center md:justify-between md:px-10">

          <div>

            <div className="flex items-baseline gap-3">

              <p className="text-2xl font-bold">
                장학핏
              </p>

              <span className="text-xs font-semibold tracking-wider text-blue-200">
                JANGHAK FIT
              </span>

            </div>

            <p className="mt-2 text-sm text-blue-100">
              학생 정보 기반 맞춤형 장학금 추천 서비스
            </p>

            <p className="mt-2 text-xs text-blue-200">
              현재 서비스 대상: {university.name}
            </p>

          </div>

          <p className="text-xs text-blue-200">
            © 2026 JANGHAK FIT. All rights reserved.
          </p>

        </div>

      </footer>

    </main>
  );
}

export default HomePage;