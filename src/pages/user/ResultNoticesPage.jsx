// 선발결과 안내 페이지 (API-021)
// 지원할 수 있는 모집 공고가 아니라 선발 결과·운영 안내 글을 모아 보는 곳.
// 학생 분석과 상관없이 열리고, 적격성·충족도·마감 배지는 붙이지 않는다.
import { useCallback, useEffect, useRef, useState } from 'react';

import { getScholarshipNotices } from '../../api';
import { getErrorMessage } from '../../utils/format';

const PAGE_SIZE = 20;

const TABS = [
  {
    type: 'RESULT',
    label: '선발 결과',
    guide: '장학금 선발 결과, 합격자·추천 대상자 발표 글이에요. 제목을 누르면 학교 원문이 열려요.',
    empty: '아직 올라온 선발 결과 안내가 없어요.',
  },
  {
    type: 'OTHER',
    label: '기타 안내',
    guide: '지급·등록·수혜 내역 확인, 근로 운영 같은 안내 글이에요. 신청하는 공고가 아니라 추천 목록에는 나오지 않아요.',
    empty: '아직 올라온 기타 안내가 없어요.',
  },
];

const emptyTab = () => ({
  items: [],
  page: -1,
  totalElements: null,
  totalPages: 0,
  loading: false,
  error: null,
});

// 서버에 아직 이 API가 없을 때(예전 백엔드)는 빈 목록이 아니라 준비 중으로 안내한다.
const toErrorMessage = (error) => {
  const status = error?.response?.status;
  if (status === 404) {
    return '선발결과 안내 기능이 서버에 아직 준비되지 않았어요. 잠시 후 다시 시도해 주세요.';
  }
  return getErrorMessage(error, '공고 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
};

const formatPublished = (date) =>
  date ? `게시일 ${date.replaceAll('-', '.')}` : '게시일 미확인';

function ExternalIcon({ className = 'h-4 w-4' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M14 4h6v6" />
      <path d="M20 4l-9 9" />
      <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export default function ResultNoticesPage() {
  const [activeType, setActiveType] = useState('RESULT');
  const [tabs, setTabs] = useState({
    RESULT: emptyTab(),
    OTHER: emptyTab(),
  });

  // 탭별 요청 번호: 늦게 도착한 이전 응답이 지금 목록을 덮지 않게 한다.
  const requestSeq = useRef({ RESULT: 0, OTHER: 0 });

  const load = useCallback(async (type, page) => {
    const seq = ++requestSeq.current[type];

    setTabs((prev) => ({
      ...prev,
      [type]: { ...prev[type], loading: true, error: null },
    }));

    try {
      const data = await getScholarshipNotices({
        noticeType: type,
        page,
        size: PAGE_SIZE,
      });
      if (seq !== requestSeq.current[type]) return;

      setTabs((prev) => ({
        ...prev,
        [type]: {
          items:
            page === 0
              ? data?.items ?? []
              : [...prev[type].items, ...(data?.items ?? [])],
          page: data?.page ?? page,
          totalElements: data?.totalElements ?? 0,
          totalPages: data?.totalPages ?? 0,
          loading: false,
          error: null,
        },
      }));
    } catch (error) {
      if (seq !== requestSeq.current[type]) return;

      setTabs((prev) => ({
        ...prev,
        [type]: {
          ...prev[type],
          loading: false,
          error: toErrorMessage(error),
        },
      }));
    }
  }, []);

  // 처음 들어오면 두 탭을 모두 불러와 탭 옆 건수를 채운다.
  useEffect(() => {
    load('RESULT', 0);
    load('OTHER', 0);
  }, [load]);

  const tab = TABS.find((item) => item.type === activeType);
  const state = tabs[activeType];
  const hasMore = state.page + 1 < state.totalPages;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <p className="text-sm font-semibold text-blue-600">
        SELECTION RESULTS
      </p>

      <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">
        선발결과 안내
      </h1>

      <nav
        aria-label="안내 공고 종류"
        className="mt-5 flex gap-2 border-b border-gray-200"
      >
        {TABS.map((item) => {
          const active = item.type === activeType;
          const count = tabs[item.type].totalElements;

          return (
            <button
              key={item.type}
              type="button"
              onClick={() => setActiveType(item.type)}
              aria-pressed={active}
              className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                active
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {item.label}
              {count != null && (
                <span
                  className={`rounded-full px-2 py-0.5 text-xs ${
                    active
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <p className="mt-4 rounded-xl bg-white px-4 py-3 text-sm text-gray-600 ring-1 ring-gray-200">
        {tab.guide}
      </p>

      {state.error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3"
        >
          <p className="text-sm text-red-700">{state.error}</p>
          <button
            type="button"
            disabled={state.loading}
            onClick={() => load(activeType, state.items.length ? state.page + 1 : 0)}
            className="rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            다시 시도
          </button>
        </div>
      )}

      {state.loading && state.items.length === 0 && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700"
        >
          공고 목록을 불러오는 중이에요.
        </div>
      )}

      {!state.loading &&
        !state.error &&
        state.totalElements === 0 && (
          <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-12 text-center text-sm text-gray-500">
            {tab.empty}
          </div>
        )}

      {state.items.length > 0 && (
        <ul className="mt-4 space-y-3">
          {state.items.map((notice) => (
            <li key={`${notice.scholarshipId}-${notice.scholarshipVersion}`}>
              <a
                href={notice.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div className="min-w-0">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                      notice.noticeType === 'RESULT'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {notice.noticeType === 'RESULT' ? '선발 결과' : '안내'}
                  </span>
                  <p className="mt-1.5 line-clamp-2 break-keep text-base font-semibold text-gray-900 group-hover:text-blue-700">
                    {notice.title}
                  </p>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {formatPublished(notice.publishedDate)}
                  </p>
                </div>

                <span
                  className="flex shrink-0 items-center gap-1 text-sm font-semibold text-blue-600"
                  aria-label="학교 원문 새 탭에서 열기"
                >
                  <span className="hidden sm:inline">원문 보기</span>
                  <ExternalIcon className="h-5 w-5 sm:h-4 sm:w-4" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      {hasMore && !state.error && (
        <div className="mt-5 text-center">
          <button
            type="button"
            disabled={state.loading}
            onClick={() => load(activeType, state.page + 1)}
            className="rounded-xl border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {state.loading ? '불러오는 중…' : '더 보기'}
          </button>
        </div>
      )}
    </main>
  );
}
