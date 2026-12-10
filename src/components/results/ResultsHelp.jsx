// 추천 결과 화면 도움말: 오른쪽 아래 "도움이 필요해요" 버튼 + 안내 모달

import { useState } from 'react';

import Modal from '../Modal';
import { BookmarkIcon, EyeOffIcon } from '../ScholarshipActionButtons';

// 판정 상태 설명 (홈 화면 안내와 같은 색)
const STATUSES = [
  {
    title: '적격',
    badge: 'bg-blue-600 text-white',
    card: 'border-blue-200 bg-blue-50',
    body: '확인된 필수 지원 자격을 모두 충족했어요. 공고 원문에서 서류와 신청 방법을 확인하고 지원해 보세요.',
  },
  {
    title: '확인 필요',
    badge: 'bg-gray-600 text-white',
    card: 'border-gray-300 bg-gray-50',
    body: '공고에 자동으로 판정하기 어려운 조건이 있거나, 내 학생 정보가 비어 있는 항목이 있어요. 판정 근거를 보고 직접 확인해 주세요.',
  },
  {
    title: '부적격',
    badge: 'bg-orange-600 text-white',
    card: 'border-orange-200 bg-orange-50',
    body: '하나 이상의 필수 지원 자격을 충족하지 못했어요. 판정 근거에서 어떤 조건이 맞지 않는지 볼 수 있어요.',
  },
];

// 화면 요소 설명
const TERMS = [
  {
    title: '조건 충족도',
    body: '필수 조건 하나가 막대 한 칸이에요. 채워진 칸이 많을수록 조건을 많이 충족한 공고이고, 모두 충족하면 초록색으로 바뀌어요.',
  },
  {
    title: '지원 적합도',
    body: '내 정보와 공고 조건이 얼마나 잘 맞는지 점수로 나타낸 값이에요. 추천순 정렬과 1·2·3순위에 쓰여요.',
  },
  {
    title: '1·2·3순위',
    body: '부적격이거나 이미 마감된 공고를 빼고, 적합도가 높은 공고 세 개를 먼저 보여 줘요.',
  },
  {
    title: '판정 근거 보기',
    body: '조건마다 공고 내용과 내 정보를 나란히 보여 주고, 충족·미충족·확인 필요 이유를 알려 줘요.',
  },
  {
    title: '필터와 정렬',
    body: '전체·적격·확인 필요·부적격으로 골라 보고, 추천순·마감 임박순·최신순으로 바꿀 수 있어요.',
  },
];

function QuestionIcon({ className = 'h-5 w-5' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function SectionTitle({ children }) {
  return (
    <h3 className="mb-3 text-base font-bold text-gray-900">
      {children}
    </h3>
  );
}

export default function ResultsHelp() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* 오른쪽 아래 고정 버튼 */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 sm:bottom-8 sm:right-8"
      >
        <QuestionIcon />
        도움이 필요해요
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="추천 결과 이용 안내"
        size="2xl"
      >
        <div className="space-y-8">

          {/* 판정 상태 */}
          <section>
            <SectionTitle>적격 · 확인 필요 · 부적격이란?</SectionTitle>

            <div className="space-y-3">
              {STATUSES.map((status) => (
                <div
                  key={status.title}
                  className={`rounded-xl border p-4 ${status.card}`}
                >
                  <span
                    className={`inline-flex rounded-lg px-2.5 py-1 text-xs font-semibold ${status.badge}`}
                  >
                    {status.title}
                  </span>
                  <p className="mt-2 text-sm leading-relaxed text-gray-700">
                    {status.body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 북마크 */}
          <section>
            <SectionTitle>북마크란?</SectionTitle>

            <div className="flex gap-3 rounded-xl border border-gray-200 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <BookmarkIcon />
              </span>
              <ul className="space-y-1.5 text-sm leading-relaxed text-gray-700">
                <li>관심 있는 공고를 저장해 두는 기능이에요.</li>
                <li>
                  공고 카드 오른쪽 위 책갈피 버튼을 누르면 저장되고, 한 번 더
                  누르면 해제돼요.
                </li>
                <li>
                  저장한 공고는 상단 <b>내 공고 관리 &gt; 북마크</b>에서 모아 볼 수
                  있고, <b>마감 캘린더</b>에서 북마크한 공고만 골라 볼 수도 있어요.
                </li>
              </ul>
            </div>
          </section>

          {/* 가리기 */}
          <section>
            <SectionTitle>가리기(숨기기) 기능이란?</SectionTitle>

            <div className="flex gap-3 rounded-xl border border-gray-200 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-600">
                <EyeOffIcon />
              </span>
              <ul className="space-y-1.5 text-sm leading-relaxed text-gray-700">
                <li>
                  관심 없는 공고를 추천 목록과 1·2·3순위에서 빼는 기능이에요.
                </li>
                <li>
                  공고 카드 오른쪽 위 눈 모양 버튼을 누르면 가려져요.
                </li>
                <li>
                  가린 공고는 <b>내 공고 관리 &gt; 숨긴 공고</b>에서{' '}
                  <b>공고 복구</b>를 누르면 다시 보여요.
                </li>
                <li className="text-gray-500">
                  북마크한 공고는 가릴 수 없어요. 북마크를 먼저 해제해 주세요.
                </li>
              </ul>
            </div>
          </section>

          {/* 화면 요소 */}
          <section>
            <SectionTitle>화면 보는 법</SectionTitle>

            <dl className="divide-y divide-gray-100 rounded-xl border border-gray-200">
              {TERMS.map((term) => (
                <div
                  key={term.title}
                  className="grid gap-1 px-4 py-3 sm:grid-cols-[8rem_1fr] sm:gap-4"
                >
                  <dt className="text-sm font-semibold text-gray-900">
                    {term.title}
                  </dt>
                  <dd className="text-sm leading-relaxed text-gray-600">
                    {term.body}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <p className="rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-gray-500">
            장학핏의 판정 결과는 참고용이에요. 최종 지원 자격은 해당 장학금 공고
            원문을 꼭 확인해 주세요. 학생 정보를 바꾸면 <b>다시 분석</b>으로 결과를
            새로 받을 수 있어요.
          </p>
        </div>
      </Modal>
    </>
  );
}
