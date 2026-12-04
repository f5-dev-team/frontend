import { useState, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';

import {
  Button,
  Field,
  FieldLabel,
  Checkbox,
} from '../../components/ui';

import Card from '../../components/Card';
import Alert from '../../components/Alert';
import Modal from '../../components/Modal';

import {
  registerUser,
  checkEmailAvailability,
} from '../../api';

import { getErrorMessage } from '../../utils/format';

// 약관 데이터
const terms = [
  {
    id: 'service',
    label: '[필수] 서비스 이용약관',
    required: true,
    content:
      '서비스 이용약관 전문은 추후 확정된 약관 문서로 연결됩니다.',
  },
  {
    id: 'privacy',
    label: '[필수] 개인정보 수집·이용',
    required: true,
    content:
      '개인정보 수집 및 이용 약관 전문은 추후 확정된 약관 문서로 연결됩니다.',
  },
  {
    id: 'marketing',
    label: '[선택] 장학금 알림 수신',
    required: false,
    content:
      '장학금 알림 수신 동의 안내는 추후 확정된 약관 문서로 연결됩니다.',
  },
];

// 서비스 이용 단계 데이터
const signupSteps = [
  {
    number: '1',
    title: '회원가입',
    description:
      '이메일, 비밀번호, 닉네임만 입력해요.',
  },
  {
    number: '2',
    title: '학생 정보 입력',
    description:
      '학과, 학년, 학점, 소득구간 등 학생 정보를 입력해요.',
  },
  {
    number: '3',
    title: '추천 결과 확인',
    description:
      '적격 · 부적격 · 확인 필요로 나눠 보여주고, 미충족 조건과 판정 근거를 알려줘요.',
  },
];

function SignupPage() {
  // 회원가입 입력값 관리
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [nickname, setNickname] = useState('');

  // 약관 동의 상태 관리
  const [agreements, setAgreements] = useState({
    service: false,
    privacy: false,
    marketing: false,
  });

  // 오류 및 안내 메시지 관리
  const [signupError, setSignupError] = useState('');
  const [signupNotice, setSignupNotice] = useState('');

  // 이메일 중복 확인 상태
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);
  const [checkedEmail, setCheckedEmail] = useState('');
  const [emailAvailable, setEmailAvailable] = useState(null);

  const checkingRef = useRef(false);

  // 회원가입 요청 상태
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSignupComplete, setIsSignupComplete] = useState(false);

  const submittingRef = useRef(false);

  // 약관 모달 상태 관리
  const [activeTerm, setActiveTerm] = useState(null);

  const allAgreed = Object.values(agreements).every(Boolean);

  const closeTermModal = useCallback(() => {
    setActiveTerm(null);
  }, []);

  // 기존 메시지 초기화
  const clearMessages = () => {
    setSignupError('');
    setSignupNotice('');
  };

  // 이메일 변경
  const handleEmailChange = (event) => {
    setEmail(event.target.value);

    // 이메일 변경 시 이전 중복 확인 결과 초기화
    setCheckedEmail('');
    setEmailAvailable(null);

    clearMessages();
  };

  // 전체 약관 동의
  const handleAllAgreement = (checked) => {
    setAgreements({
      service: checked,
      privacy: checked,
      marketing: checked,
    });

    clearMessages();
  };

  // 개별 약관 동의
  const handleAgreement = (id, checked) => {
    setAgreements((previous) => ({
      ...previous,
      [id]: checked,
    }));

    clearMessages();
  };

  // 이메일 형식 및 도메인 검사
  const validateEmail = (normalizedEmail) => {
    if (!normalizedEmail) {
      return '이메일을 입력해 주세요.';
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      return '올바른 이메일 형식을 입력해 주세요.';
    }

    if (normalizedEmail.split('@')[1] !== 'gachon.ac.kr') {
      return '가천대학교 이메일(@gachon.ac.kr)만 사용할 수 있습니다.';
    }

    return '';
  };

  // 실제 이메일 중복 확인 API
  const handleDuplicateCheck = async () => {
    if (
      checkingRef.current ||
      submittingRef.current ||
      isSignupComplete
    ) {
      return;
    }

    clearMessages();

    const normalizedEmail = email.trim().toLowerCase();

    setEmail(normalizedEmail);
    setCheckedEmail('');
    setEmailAvailable(null);

    const validationError = validateEmail(normalizedEmail);

    if (validationError) {
      setSignupError(validationError);
      return;
    }

    checkingRef.current = true;
    setIsCheckingEmail(true);

    try {
      const result = await checkEmailAvailability(
        normalizedEmail
      );

      if (typeof result?.available !== 'boolean') {
        throw new Error('Invalid email availability response');
      }

      setCheckedEmail(normalizedEmail);
      setEmailAvailable(result.available);

      if (result.available) {
        setSignupNotice('사용 가능한 이메일입니다.');
      } else {
        setSignupError(
          '이미 가입된 이메일입니다. 다른 이메일을 사용하거나 로그인해 주세요.'
        );
      }
    } catch (error) {
      setCheckedEmail('');
      setEmailAvailable(null);

      setSignupError(
        getErrorMessage(
          error,
          '이메일 중복 확인에 실패했습니다. 다시 시도해 주세요.'
        )
      );
    } finally {
      checkingRef.current = false;
      setIsCheckingEmail(false);
    }
  };

  // 회원가입 입력값 검사 및 API 요청
  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      submittingRef.current ||
      checkingRef.current ||
      isSignupComplete
    ) {
      return;
    }

    clearMessages();

    const normalizedEmail = email.trim().toLowerCase();

    setEmail(normalizedEmail);

    // 필수 항목 검사
    if (
      !normalizedEmail ||
      !password ||
      !passwordConfirm ||
      !nickname.trim()
    ) {
      setSignupError('모든 필수 항목을 입력해 주세요.');
      return;
    }

    // 이메일 형식 및 도메인 검사
    const validationError = validateEmail(normalizedEmail);

    if (validationError) {
      setSignupError(validationError);
      return;
    }

    // 이미 중복된 것으로 확인된 이메일 차단
    if (
      checkedEmail === normalizedEmail &&
      emailAvailable === false
    ) {
      setSignupError(
        '이미 가입된 이메일입니다. 다른 이메일을 사용해 주세요.'
      );
      return;
    }

    // 비밀번호 형식 검사
    const passwordPattern =
      /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z0-9\s]).{8,}$/;

    if (!passwordPattern.test(password)) {
      setSignupError(
        '비밀번호는 영문, 숫자, 특수문자를 포함해 8자 이상 입력해 주세요.'
      );
      return;
    }

    // 실제 API 비밀번호 최대 길이 검사
    const passwordBytes = new TextEncoder()
      .encode(password).length;

    if (passwordBytes > 72) {
      setSignupError(
        '비밀번호는 UTF-8 기준 72바이트 이하로 입력해 주세요.'
      );
      return;
    }

    // 비밀번호 일치 여부 검사
    if (password !== passwordConfirm) {
      setSignupError('비밀번호가 일치하지 않습니다.');
      return;
    }

    // 닉네임 검사
    if (
      /\s/.test(nickname) ||
      Array.from(nickname).length < 2 ||
      Array.from(nickname).length > 20
    ) {
      setSignupError(
        '닉네임은 공백 없이 2~20자로 입력해 주세요.'
      );
      return;
    }

    // 필수 약관 동의 검사
    if (!agreements.service || !agreements.privacy) {
      setSignupError('필수 약관에 모두 동의해 주세요.');
      return;
    }

    // 실제 회원가입 API 연동
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      // 중복 확인을 하지 않았다면 가입 전에 자동 확인
      if (
        checkedEmail !== normalizedEmail ||
        emailAvailable !== true
      ) {
        const availability =
          await checkEmailAvailability(normalizedEmail);

        if (typeof availability?.available !== 'boolean') {
          throw new Error('Invalid email availability response');
        }

        setCheckedEmail(normalizedEmail);
        setEmailAvailable(availability.available);

        if (!availability.available) {
          setSignupError(
            '이미 가입된 이메일입니다. 다른 이메일을 사용하거나 로그인해 주세요.'
          );
          return;
        }
      }

      // 실제 백엔드 API 명세에 맞는 요청 데이터
      await registerUser({
        email: normalizedEmail,
        password,
        nickname,
        serviceTermsAgreed: agreements.service,
        privacyPolicyAgreed: agreements.privacy,
        notificationAgreed: agreements.marketing,
      });

      setIsSignupComplete(true);

      // 가입 성공 후 비밀번호 초기화
      setPassword('');
      setPasswordConfirm('');

      setSignupNotice(
        '회원가입이 완료되었습니다. 로그인 후 장학핏을 이용해 주세요.'
      );
    } catch (error) {
      const errorCode = error?.response?.data?.code;
      const status = error?.response?.status;

      if (
        status === 409 &&
        errorCode === 'EMAIL_ALREADY_EXISTS'
      ) {
        setCheckedEmail(normalizedEmail);
        setEmailAvailable(false);

        setSignupError(
          '이미 가입된 이메일입니다. 다른 이메일을 사용하거나 로그인해 주세요.'
        );
      } else {
        setSignupError(
          getErrorMessage(
            error,
            '회원가입에 실패했습니다. 다시 시도해 주세요.'
          )
        );
      }
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-100 px-4 py-10 sm:px-6 lg:py-14">
      <div className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-6 lg:grid-cols-2">

        {/* 회원가입 카드 */}
        <Card padding="large">
          <h1 className="text-2xl font-bold text-gray-900">
            회원가입
          </h1>

          <p className="mt-2 text-sm leading-relaxed text-gray-600">
            이메일로 가입하고, 학적 정보는 다음 단계에서 입력해요.
          </p>

          {isSignupComplete ? (
            <div className="mt-7 flex flex-col gap-5">
              <Alert
                type="info"
                message={signupNotice}
              />

              <div className="rounded-xl border border-blue-200 bg-blue-50 p-5 text-center">
                <p className="text-lg font-bold text-blue-900">
                  회원가입 완료
                </p>

                <p className="mt-2 break-all text-sm text-blue-800">
                  {email}
                </p>

                <p className="mt-3 text-sm text-gray-600">
                  로그인 후 학생 정보를 입력하면
                  맞춤 장학금 추천을 받을 수 있어요.
                </p>
              </div>

              <Link to="/login">
                <Button fullWidth>
                  로그인하러 가기
                </Button>
              </Link>

              <Link
                to="/"
                className="text-center text-sm font-semibold text-blue-700 underline hover:text-blue-900"
              >
                홈으로 돌아가기
              </Link>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="mt-7 flex flex-col gap-5"
            >

              {/* 이메일 */}
              <div className="min-w-0">
                <FieldLabel
                  htmlFor="signup-email"
                  required
                  className="mb-2"
                >
                  이메일
                </FieldLabel>

                <div className="flex min-w-0 items-start gap-2">
                  <Field
                    id="signup-email"
                    type="email"
                    placeholder="student@gachon.ac.kr"
                    autoComplete="email"
                    required
                    disabled={isSubmitting || isCheckingEmail}
                    value={email}
                    onChange={handleEmailChange}
                    wrapperClassName="min-w-0 flex-1"
                    aria-describedby="signup-email-guide"
                  />

                  <Button
                    type="button"
                    variant="secondary"
                    onClick={handleDuplicateCheck}
                    disabled={isSubmitting || isCheckingEmail}
                    className="shrink-0 !px-3"
                  >
                    {isCheckingEmail
                      ? '확인 중...'
                      : '중복 확인'}
                  </Button>
                </div>

                <p
                  id="signup-email-guide"
                  className="mt-2 text-xs leading-relaxed text-gray-600"
                >
                  가천대학교 이메일(@gachon.ac.kr)만 사용할 수 있어요.
                </p>

                {/* 이메일 중복 확인 결과 */}
                {checkedEmail === email.trim().toLowerCase() &&
                  emailAvailable === true && (
                    <p
                      className="mt-2 text-xs font-semibold text-green-700"
                      role="status"
                    >
                      사용 가능한 이메일입니다.
                    </p>
                  )}

                {checkedEmail === email.trim().toLowerCase() &&
                  emailAvailable === false && (
                    <p
                      className="mt-2 text-xs font-semibold text-red-600"
                      role="status"
                    >
                      이미 가입된 이메일입니다.
                    </p>
                  )}
              </div>

              {/* 비밀번호 */}
              <Field
                id="signup-password"
                label="비밀번호"
                type="password"
                placeholder="비밀번호를 입력하세요"
                autoComplete="new-password"
                required
                disabled={isSubmitting}
                value={password}
                helperText="영문, 숫자, 특수문자를 포함해 8자 이상"
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearMessages();
                }}
              />

              {/* 비밀번호 확인 */}
              <Field
                id="signup-password-confirm"
                label="비밀번호 확인"
                type="password"
                placeholder="비밀번호를 다시 입력하세요"
                autoComplete="new-password"
                required
                disabled={isSubmitting}
                value={passwordConfirm}
                onChange={(event) => {
                  setPasswordConfirm(event.target.value);
                  clearMessages();
                }}
              />

              {/* 닉네임 */}
              <Field
                id="signup-nickname"
                label="닉네임"
                type="text"
                placeholder="닉네임을 입력하세요"
                autoComplete="nickname"
                required
                disabled={isSubmitting}
                value={nickname}
                helperText="공백 없이 2~20자로 입력해 주세요."
                onChange={(event) => {
                  setNickname(event.target.value);
                  clearMessages();
                }}
              />

              {/* 약관 동의 */}
              <div className="rounded-xl border border-gray-400 bg-gray-100 p-4">

                {/* 전체 동의 */}
                <Checkbox
                  id="signup-all-agreement"
                  label="전체 동의"
                  checked={allAgreed}
                  disabled={isSubmitting}
                  onChange={(event) =>
                    handleAllAgreement(event.target.checked)
                  }
                  className="border-b border-gray-300 pb-4 !font-bold !text-gray-900"
                />

                {/* 개별 약관 동의 */}
                <div className="mt-4 space-y-4">
                  {terms.map((term) => (
                    <div
                      key={term.id}
                      className="flex items-center justify-between gap-2"
                    >
                      <Checkbox
                        id={`signup-term-${term.id}`}
                        label={term.label}
                        checked={agreements[term.id]}
                        disabled={isSubmitting}
                        onChange={(event) =>
                          handleAgreement(
                            term.id,
                            event.target.checked
                          )
                        }
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setActiveTerm(term)}
                        className="shrink-0 !min-h-0 !rounded-none !p-0 !text-blue-700 underline hover:!bg-transparent hover:!text-blue-900"
                        aria-label={`${term.label} 보기`}
                      >
                        보기
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              {/* 오류 메시지 */}
              <Alert
                type="error"
                message={signupError}
              />

              {/* 정상 입력 안내 */}
              <Alert
                type="info"
                message={signupNotice}
              />

              {/* 가입 버튼 */}
              <Button
                type="submit"
                fullWidth
                disabled={isSubmitting || isCheckingEmail}
              >
                {isSubmitting
                  ? '가입 처리 중...'
                  : '가입하기'}
              </Button>

              {/* 로그인 이동 */}
              <p className="text-center text-sm text-gray-600">
                이미 계정이 있나요?{' '}

                <Link
                  to="/login"
                  className="font-semibold text-blue-700 underline hover:text-blue-900"
                >
                  로그인
                </Link>
              </p>
            </form>
          )}
        </Card>

        {/* 오른쪽 안내 영역 */}
        <aside className="min-w-0 space-y-4">

          {/* 서비스 이용 단계 */}
          <Card padding="large">
            <h2 className="text-lg font-bold text-gray-900">
              가입 후 이렇게 이용해요
            </h2>

            <div className="mt-5 space-y-4">
              {signupSteps.map((step) => (
                <Card
                  key={step.number}
                  variant="subtle"
                  padding="small"
                  className="!rounded-xl"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
                      {step.number}
                    </span>

                    <h3 className="text-base font-bold text-gray-900">
                      {step.title}
                    </h3>
                  </div>

                  <p className="mt-3 text-sm font-medium leading-relaxed text-gray-700">
                    {step.description}
                  </p>
                </Card>
              ))}
            </div>
          </Card>

          {/* 약관 및 개인정보 안내 */}
          <Card padding="large">
            <h2 className="text-base font-bold text-gray-900">
              약관 및 개인정보 안내
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              가입 시에는 이메일, 비밀번호, 닉네임과 약관 동의 여부를 입력해요.
              학적·소득 정보는 학생 정보 입력 화면에서
              따로 받고, 장학금 자격 분석에 사용해요.
            </p>

            <Alert
              type="info"
              message="학적 및 소득 정보는 회원가입 단계에서 입력하지 않아도 돼요."
              className="mt-4 !border-blue-200 !p-3"
            />

            <p className="mt-4 border-t border-gray-300 pt-3 text-xs leading-relaxed text-gray-600">
              ※ 약관 전문 및 보관 기간은 확정 후 기입
            </p>
          </Card>
        </aside>
      </div>

      {/* 공통 약관 보기 모달 */}
      <Modal
        open={Boolean(activeTerm)}
        onClose={closeTermModal}
        title={activeTerm?.label}
        size="md"
        closeButtonText="닫기"
      >
        <p>{activeTerm?.content}</p>
      </Modal>
    </main>
  );
}

export default SignupPage;