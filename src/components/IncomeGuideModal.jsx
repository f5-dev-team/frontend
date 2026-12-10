import Modal from './Modal';

const KOSAF_URL = 'https://www.kosaf.go.kr';

const steps = [
  {
    title: '접속 및 로그인',
    body: '한국장학재단 홈페이지 또는 모바일 앱에 공동·금융·간편인증으로 로그인해요.',
  },
  {
    title: '메뉴 이동',
    body: '[장학금] → [학자금 지원구간] → [지원구간 심사 결과 조회] (또는 장학금 신청 현황)에서 확인해요.',
  },
  {
    title: '준비 조건',
    body: '본인 신청뿐 아니라 가구원 정보제공 동의와 필요 서류 제출이 끝나야 심사가 진행돼요. 보통 수 주가 걸려요.',
  },
];

// 소득분위(학자금 지원구간) 확인 방법 안내
export default function IncomeGuideModal({ open, onClose }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="소득분위 확인 방법"
      size="lg"
    >
      <div className="space-y-5 text-sm leading-relaxed text-gray-700">
        <p>
          소득분위(학자금 지원구간)는 <b>한국장학재단</b> 홈페이지나
          모바일 앱에서 로그인 후 조회할 수 있어요.
        </p>

        <section>
          <h3 className="mb-2 font-semibold text-gray-900">
            1. 실제 소득분위 조회하기
          </h3>
          <p className="mb-3 text-gray-600">
            국가장학금 등 학자금 지원을 신청한 뒤 심사가 완료되면 확정
            구간을 확인할 수 있어요.
          </p>
          <ol className="space-y-2">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex gap-3 rounded-lg bg-gray-50 p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <p className="font-semibold text-gray-900">{step.title}</p>
                  <p className="text-gray-600">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h3 className="mb-2 font-semibold text-gray-900">
            2. 아직 신청 전이거나 심사 중이라면
          </h3>
          <p className="text-gray-600">
            한국장학재단의 <b>모의계산</b>으로 대략적인 구간을 미리 볼 수
            있어요. 이 경우 학생 정보에서 산정 상태를 &lsquo;미산정&rsquo;이나
            &lsquo;모름&rsquo;으로 두고 나중에 확정되면 바꿔 주세요.
          </p>
        </section>

        <a
          href={KOSAF_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700"
        >
          한국장학재단 바로가기 ↗
        </a>
      </div>
    </Modal>
  );
}
