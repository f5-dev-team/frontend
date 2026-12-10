// 장학 공고 마감 캘린더
// 마지막으로 불러온 추천 결과의 마감일을 달력에 표시한다. (숨긴 공고 제외)

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import ScholarshipModal from '../../components/ScholarshipModal';
import { BookmarkIcon } from '../../components/ScholarshipActionButtons';

import useAuthStore from '../../store/useAuthStore';
import useRecommendationStore from '../../store/useRecommendationStore';
import useScholarshipActions from '../../hooks/useScholarshipActions';
import { getRecommendations } from '../../api';

import { getErrorMessage } from '../../utils/format';
import { ELIGIBILITY } from '../../utils/scholarship';
import { daysLeft, deadlineBadge } from '../../utils/deadline';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];

const STATUS_COLOR = {
  ELIGIBLE: 'bg-blue-700 text-white',
  NEEDS_REVIEW: 'bg-gray-500 text-white',
  INELIGIBLE: 'bg-orange-500 text-white',
};

const pad = (value) => String(value).padStart(2, '0');

// 'YYYY-MM-DD' (한국 시간)
const dateKeyOf = (iso) => {
  if (!iso) return null;

  if (
    typeof iso === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(iso)
  ) {
    return iso;
  }

  const timestamp = Date.parse(iso);

  if (!Number.isFinite(timestamp)) {
    return null;
  }

  return new Date(
    timestamp + 9 * 60 * 60 * 1000
  ).toISOString().slice(0, 10);
};

const todayKey = () => dateKeyOf(new Date().toISOString());

// '2026-12-15' → '12.15'
const shortDate = (key) => (key ? `${key.slice(5, 7)}.${key.slice(8, 10)}` : '');

function ChevronIcon({ direction = 'left' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d={direction === 'left' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'} />
    </svg>
  );
}

function CalendarIcon({ className = 'h-5 w-5' }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8h.01M11 12h1v4h1" />
    </svg>
  );
}

export default function CalendarPage() {
  const userId = useAuthStore((state) => state.userId);

  const savedUserId = useRecommendationStore((state) => state.userId);
  const savedAnalysisId = useRecommendationStore(
    (state) => state.analysisId
  );

  const accessToken = useAuthStore(
    (state) => state.accessToken
  );

  const { isHidden, isBookmarked } = useScholarshipActions();

  const [serverItems, setServerItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [retryKey, setRetryKey] = useState(0);

  const today = todayKey();
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(today.slice(5, 7)));
  const [selectedDay, setSelectedDay] = useState(null);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const hasData =
    savedUserId != null &&
    savedUserId === String(userId) &&
    savedAnalysisId != null &&
    Boolean(accessToken);

  useEffect(() => {
    let cancelled = false;

    setServerItems([]);
    setLoadError('');
    setLoading(false);

    if (!hasData) return;

    const loadCalendar = async () => {
      setLoading(true);

      try {
        const allItems = new Map();

        for (const eligibilityStatus of [
          'ELIGIBLE',
          'NEEDS_REVIEW',
        ]) {
          let page = 0;
          let totalPages = 1;

          do {
            const result = await getRecommendations(
              savedAnalysisId,
              {
                page,
                size: 100,
                eligibilityStatus,
                sort: 'DEADLINE_ASC',
              }
            );

            if (cancelled) return;

            if (
              !Array.isArray(result?.items) ||
              !Number.isInteger(result?.totalPages) ||
              result.totalPages < 0
            ) {
              throw new Error('Invalid recommendation response');
            }

            result.items.forEach((item) => {
              if (item.scholarshipId != null) {
                allItems.set(
                  String(item.scholarshipId),
                  item
                );
              }
            });

            totalPages = result.totalPages;
            page += 1;
          } while (page < totalPages);
        }

        if (!cancelled) {
          setServerItems([...allItems.values()]);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(getErrorMessage(error));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadCalendar();

    return () => {
      cancelled = true;
    };
  }, [
    hasData,
    savedAnalysisId,
    userId,
    accessToken,
    retryKey,
  ]);

  // 숨긴 공고 제외, 마감일 있는 공고만
  const scholarships = useMemo(
    () =>
      (hasData ? serverItems : [])
        .filter((item) =>
          ['ELIGIBLE', 'NEEDS_REVIEW'].includes(
            item.eligibilityStatus
          )
        )
        .filter((item) =>
          item.hidden !== true &&
          !isHidden(item.scholarshipId)
        )
        .filter((item) => !onlyBookmarked || isBookmarked(item.scholarshipId))
        .map((item) => ({ ...item, endKey: dateKeyOf(item.applicationEndAt) }))
        .filter((item) => item.endKey),
    [hasData, serverItems, isHidden, isBookmarked, onlyBookmarked]
  );

  const monthPrefix = `${year}-${pad(month)}`;

  const monthItems = useMemo(
    () =>
      scholarships
        .filter((item) => item.endKey.startsWith(monthPrefix))
        .sort((a, b) => a.endKey.localeCompare(b.endKey)),
    [scholarships, monthPrefix]
  );

  const deadlineCount = useMemo(() => {
    const counts = {};
    monthItems.forEach((item) => {
      counts[item.endKey] = (counts[item.endKey] ?? 0) + 1;
    });
    return counts;
  }, [monthItems]);

  const listItems = selectedDay
    ? monthItems.filter((item) => item.endKey === selectedDay)
    : monthItems;

  // 신청 시작일은 공고 상세에서 가져온다
  // Application dates are provided by the recommendation API.

  // 달력 칸 (앞쪽 빈칸 + 날짜)
  const cells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

    return [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: lastDay }, (_, index) => index + 1),
    ];
  }, [year, month]);

  const moveMonth = (diff) => {
    const next = new Date(Date.UTC(year, month - 1 + diff, 1));
    setYear(next.getUTCFullYear());
    setMonth(next.getUTCMonth() + 1);
    setSelectedDay(null);
  };

  const goToday = () => {
    setYear(Number(today.slice(0, 4)));
    setMonth(Number(today.slice(5, 7)));
    setSelectedDay(null);
  };

  // 요약 숫자
  const upcomingWeek = scholarships.filter((item) => {
    const left = Number.isInteger(item.dDay) ? item.dDay : daysLeft(item.applicationEndAt);
    return left != null && left >= 0 && left <= 7;
  }).length;
  const bookmarkedCount = monthItems.filter((item) => isBookmarked(item.scholarshipId)).length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* 제목 */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-blue-600">SCHOLARSHIP CALENDAR</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 sm:text-3xl">마감 캘린더</h1>
          <p className="mt-2 text-sm text-gray-500">
            추천 결과에 있는 장학금의 신청 마감일을 한눈에 확인하세요. 숨긴 공고는 표시하지 않아요.
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-700 shadow-sm transition-colors hover:border-blue-300">
          <input
            type="checkbox"
            checked={onlyBookmarked}
            onChange={(event) => {
              setOnlyBookmarked(event.target.checked);
              setSelectedDay(null);
            }}
            className="h-4 w-4 accent-blue-600"
          />
          <BookmarkIcon filled={onlyBookmarked} className="h-4 w-4 text-blue-600" />
          북마크한 공고만
        </label>
      </div>

      {hasData && loading ? (
        <div className="mt-8 rounded-2xl border border-gray-200 bg-white px-4 py-16 text-center text-sm text-gray-500">
          캘린더를 불러오는 중...
        </div>
      ) : hasData && loadError ? (
        <div className="mt-8 rounded-2xl border border-red-200 bg-white px-4 py-10 text-center">
          <p className="text-sm text-red-600">
            {loadError}
          </p>
          <button
            type="button"
            onClick={() => setRetryKey((value) => value + 1)}
            className="mt-4 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            다시 시도
          </button>
        </div>
      ) : !hasData ? (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <CalendarIcon className="h-7 w-7" />
          </span>
          <p className="mt-4 font-semibold text-gray-800">아직 불러온 추천 결과가 없어요.</p>
          <p className="mt-2 text-sm text-gray-500">
            추천 결과를 한 번 확인하면 장학금 마감일이 캘린더에 표시돼요.
          </p>
          <Link
            to="/results"
            className="mt-6 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
          >
            추천 결과 확인하기
          </Link>
        </div>
      ) : (
        <>
          {/* 요약 */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            {[
              { label: `${month}월 마감`, value: monthItems.length, tone: 'text-gray-900' },
              { label: '7일 안에 마감', value: upcomingWeek, tone: upcomingWeek ? 'text-red-600' : 'text-gray-900' },
              { label: `${month}월 북마크`, value: bookmarkedCount, tone: 'text-blue-600' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
                <p className="text-xs font-medium text-gray-500">{stat.label}</p>
                <p className={`mt-1 text-2xl font-bold ${stat.tone}`}>
                  {stat.value}
                  <span className="ml-0.5 text-sm font-medium text-gray-400">건</span>
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-[380px_1fr]">
            {/* 달력 */}
            <section
              aria-label={`${year}년 ${month}월 달력`}
              className="self-start overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between px-4 py-5">
                <button
                  type="button"
                  onClick={() => moveMonth(-1)}
                  aria-label="이전 달"
                  className="rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100"
                >
                  <ChevronIcon direction="left" />
                </button>

                <button type="button" onClick={goToday} title="이번 달로" className="text-center">
                  <span className="block text-xs font-medium tracking-widest text-gray-400">{year}</span>
                  <span className="text-xl font-bold">
                    <span className="text-teal-600">{month}월</span>{' '}
                    <span className="text-gray-800">{MONTH_NAMES[month - 1]}</span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => moveMonth(1)}
                  aria-label="다음 달"
                  className="rounded-full p-2 text-gray-500 transition-colors hover:bg-gray-100"
                >
                  <ChevronIcon direction="right" />
                </button>
              </div>

              <div className="grid grid-cols-7 bg-[#1e2942] py-3 text-center text-xs font-bold tracking-wide text-white">
                {WEEKDAYS.map((day) => (
                  <span key={day}>{day}</span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-1 px-2 py-4 text-center">
                {cells.map((day, index) => {
                  if (day == null) return <span key={`blank-${index}`} />;

                  const key = `${monthPrefix}-${pad(day)}`;
                  const count = deadlineCount[key] ?? 0;
                  const weekday = index % 7;
                  const isSelected = selectedDay === key;
                  const isToday = key === today;
                  const isPast = key < today;

                  const color =
                    weekday === 0 ? 'text-red-500' : weekday === 6 ? 'text-blue-600' : 'text-gray-600';

                  let tone = `${color} ${isPast ? 'opacity-40' : ''}`;
                  if (count) tone = `bg-blue-50 font-bold text-blue-700 hover:bg-blue-100 ${isPast ? 'opacity-50' : ''}`;
                  if (isSelected) tone = 'bg-blue-600 font-bold text-white shadow';

                  return (
                    <button
                      key={key}
                      type="button"
                      disabled={count === 0}
                      onClick={() => setSelectedDay(isSelected ? null : key)}
                      aria-pressed={isSelected}
                      aria-label={`${month}월 ${day}일${count ? `, 마감 ${count}건` : ''}`}
                      className={`relative mx-auto flex h-11 w-11 items-center justify-center rounded-xl text-sm transition-colors ${tone} ${
                        isToday && !isSelected ? 'ring-2 ring-teal-400' : ''
                      }`}
                    >
                      {day}
                      {count > 0 && (
                        <span
                          aria-hidden="true"
                          className={`absolute -right-1 -top-1 min-w-[18px] rounded-full px-1 text-[10px] font-bold leading-[18px] ${
                            isSelected ? 'bg-white text-blue-600' : 'bg-blue-600 text-white'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-4 border-t border-gray-100 px-4 py-3 text-xs text-gray-500">
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded bg-blue-50 ring-1 ring-blue-200" /> 마감일
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded ring-2 ring-teal-400" /> 오늘
                </span>
              </div>
            </section>

            {/* 마감 목록 */}
            <section aria-label="마감 공고 목록" className="min-w-0">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-gray-900">
                  {selectedDay
                    ? `${Number(selectedDay.slice(5, 7))}월 ${Number(selectedDay.slice(8, 10))}일 마감`
                    : `${month}월 마감 공고`}
                  <span className="ml-2 text-blue-600">{listItems.length}</span>
                </h2>

                {selectedDay && (
                  <button
                    type="button"
                    onClick={() => setSelectedDay(null)}
                    className="rounded-full border border-gray-200 bg-white px-3 py-1 text-sm text-gray-600 hover:border-blue-300 hover:text-blue-600"
                  >
                    {month}월 전체 보기
                  </button>
                )}
              </div>

              <ul className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {listItems.length === 0 && (
                  <li className="flex flex-col items-center px-4 py-16 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-50 text-gray-300">
                      <CalendarIcon className="h-6 w-6" />
                    </span>
                    <p className="mt-3 text-sm text-gray-500">이 달에 마감하는 장학금이 없어요.</p>
                  </li>
                )}

                {listItems.map((item) => {
                  const startKey = dateKeyOf(item.applicationStartAt);
                  const status = ELIGIBILITY[item.eligibilityStatus];
                  const bookmarked = isBookmarked(item.scholarshipId);
                  const badge = deadlineBadge(item.applicationEndAt);

                  return (
                    <li key={item.scholarshipId} className="border-b border-gray-100 last:border-b-0">
                      <button
                        type="button"
                        onClick={() => setDetailId(item.scholarshipId)}
                        className="group flex w-full items-center gap-4 px-4 py-4 text-left transition-colors hover:bg-blue-50/50 sm:px-5"
                      >
                        {/* 날짜 블록 */}
                        <span className="flex w-14 shrink-0 flex-col items-center rounded-xl bg-slate-50 py-2 ring-1 ring-gray-100">
                          <span className="text-[11px] font-semibold text-gray-400">
                            {Number(item.endKey.slice(5, 7))}월
                          </span>
                          <span className="text-xl font-bold leading-6 text-gray-900">
                            {Number(item.endKey.slice(8, 10))}
                          </span>
                        </span>

                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-1.5">
                            {bookmarked && (
                              <BookmarkIcon filled className="h-4 w-4 shrink-0 text-blue-600" />
                            )}
                            <span className="line-clamp-2 break-words font-semibold text-gray-900 group-hover:text-blue-700">
                              {item.title || '장학금 공고'}
                            </span>
                          </span>
                          <span className="mt-1 block text-xs tabular-nums text-gray-500">
                            신청 기간 {startKey ? shortDate(startKey) : '-'} ~ {shortDate(item.endKey)}
                          </span>
                        </span>

                        <span className="flex shrink-0 flex-col items-end gap-1.5">
                          {badge && (
                            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${badge.className}`}>
                              {badge.label}
                            </span>
                          )}
                          {status && (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                STATUS_COLOR[item.eligibilityStatus] ?? 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {status.label}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <p className="mt-3 flex items-center justify-end gap-1.5 text-xs text-blue-600">
                <InfoIcon />
                일정은 학교 사정에 따라 바뀔 수 있어요. 정확한 내용은 공고 상세에서 확인해 주세요.
              </p>
            </section>
          </div>
        </>
      )}

      {detailId != null && (
        <ScholarshipModal scholarshipId={detailId} onClose={() => setDetailId(null)} />
      )}
    </main>
  );
}
