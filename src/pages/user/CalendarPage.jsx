// 장학 공고 마감 캘린더
// 마지막으로 불러온 추천 결과의 마감일을 달력에 표시한다. (숨긴 공고 제외)

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import ScholarshipModal from '../../components/ScholarshipModal';
import { BookmarkIcon } from '../../components/ScholarshipActionButtons';

import useAuthStore from '../../store/useAuthStore';
import useRecommendationStore from '../../store/useRecommendationStore';
import useScholarshipActions from '../../hooks/useScholarshipActions';
import useScholarshipDetails from '../../hooks/useScholarshipDetails';

import { formatDate } from '../../utils/format';
import { ELIGIBILITY } from '../../utils/scholarship';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const MONTH_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];

const STATUS_COLOR = {
  ELIGIBLE: 'bg-blue-50 text-blue-700',
  NEEDS_REVIEW: 'bg-gray-100 text-gray-600',
  INELIGIBLE: 'bg-orange-50 text-orange-700',
};

const pad = (value) => String(value).padStart(2, '0');

// 'YYYY-MM-DD' (한국 시간)
const dateKeyOf = (iso) => {
  const key = formatDate(iso);
  return key === '-' ? null : key;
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

export default function CalendarPage() {
  const userId = useAuthStore((state) => state.userId);

  const savedUserId = useRecommendationStore((state) => state.userId);
  const savedItems = useRecommendationStore((state) => state.items);

  const { isHidden, isBookmarked } = useScholarshipActions();

  const today = todayKey();
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(today.slice(5, 7)));
  const [selectedDay, setSelectedDay] = useState(null);
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [detailId, setDetailId] = useState(null);

  const hasData = savedUserId != null && savedUserId === String(userId);

  // 숨긴 공고 제외, 마감일 있는 공고만
  const scholarships = useMemo(
    () =>
      (hasData ? savedItems : [])
        .filter((item) => !isHidden(item.scholarshipId))
        .filter((item) => !onlyBookmarked || isBookmarked(item.scholarshipId))
        .map((item) => ({ ...item, endKey: dateKeyOf(item.applicationEndAt) }))
        .filter((item) => item.endKey),
    [hasData, savedItems, isHidden, isBookmarked, onlyBookmarked]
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
  const details = useScholarshipDetails(listItems.map((item) => item.scholarshipId));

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

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">마감 캘린더</h1>
          <p className="mt-1 text-sm text-gray-500">
            추천 결과에 있는 장학금의 신청 마감일이에요. 숨긴 공고는 표시하지 않아요.
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-700">
          <input
            type="checkbox"
            checked={onlyBookmarked}
            onChange={(event) => {
              setOnlyBookmarked(event.target.checked);
              setSelectedDay(null);
            }}
            className="h-4 w-4 accent-blue-600"
          />
          북마크한 공고만 보기
        </label>
      </div>

      {!hasData ? (
        <div className="mt-8 flex flex-col items-center rounded-xl border border-dashed border-gray-300 bg-white px-4 py-16 text-center">
          <p className="font-semibold text-gray-700">아직 불러온 추천 결과가 없어요.</p>
          <p className="mt-2 text-xs text-gray-500">
            추천 결과를 한 번 확인하면 장학금 마감일이 캘린더에 표시돼요.
          </p>
          <Link
            to="/results"
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            추천 결과 확인하기
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-8 lg:grid-cols-[400px_1fr]">
          {/* 달력 */}
          <section
            aria-label={`${year}년 ${month}월 달력`}
            className="self-start border border-gray-200 bg-white"
          >
            <div className="flex items-center justify-between px-4 py-5">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                aria-label="이전 달"
                className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <ChevronIcon direction="left" />
              </button>

              <button
                type="button"
                onClick={goToday}
                title="이번 달로"
                className="text-xl font-semibold"
              >
                <span className="text-teal-600">{month}월</span>{' '}
                <span className="text-gray-800">{MONTH_NAMES[month - 1]}</span>
                {year !== Number(today.slice(0, 4)) && (
                  <span className="ml-1 text-sm text-gray-400">{year}</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => moveMonth(1)}
                aria-label="다음 달"
                className="rounded-full p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <ChevronIcon direction="right" />
              </button>
            </div>

            <div className="grid grid-cols-7 bg-[#1e2942] py-3 text-center text-sm font-bold text-white">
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

                const color =
                  weekday === 0
                    ? 'text-red-500'
                    : weekday === 6
                      ? 'text-blue-600'
                      : 'text-gray-600';

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={count === 0}
                    onClick={() => setSelectedDay(isSelected ? null : key)}
                    aria-pressed={isSelected}
                    aria-label={`${month}월 ${day}일${count ? `, 마감 ${count}건` : ''}`}
                    className={`mx-auto flex h-12 w-12 flex-col items-center justify-center rounded-full text-base ${
                      isSelected ? 'bg-blue-600 text-white' : count ? 'hover:bg-blue-50' : ''
                    } ${!isSelected ? color : ''} ${count && !isSelected ? 'font-bold text-gray-900' : ''} ${
                      isToday && !isSelected ? 'ring-1 ring-blue-300' : ''
                    }`}
                  >
                    {day}
                    {count > 0 && (
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                          isSelected ? 'bg-white' : 'bg-blue-500'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 마감 목록 */}
          <section aria-label="마감 공고 목록">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                {selectedDay ? (
                  <>
                    <span className="font-semibold text-gray-900">
                      {Number(selectedDay.slice(5, 7))}월 {Number(selectedDay.slice(8, 10))}일
                    </span>{' '}
                    마감 {listItems.length}건
                  </>
                ) : (
                  <>
                    <span className="font-semibold text-gray-900">{month}월</span> 마감{' '}
                    {listItems.length}건
                  </>
                )}
              </p>

              {selectedDay && (
                <button
                  type="button"
                  onClick={() => setSelectedDay(null)}
                  className="text-sm text-blue-600 hover:underline"
                >
                  {month}월 전체 보기
                </button>
              )}
            </div>

            <ul className="mt-3 border-y-2 border-gray-700">
              {listItems.length === 0 && (
                <li className="py-12 text-center text-sm text-gray-500">
                  이 달에 마감하는 장학금이 없어요.
                </li>
              )}

              {listItems.map((item) => {
                const startKey = dateKeyOf(details[String(item.scholarshipId)]?.applicationStartAt);
                const status = ELIGIBILITY[item.eligibilityStatus];
                const bookmarked = isBookmarked(item.scholarshipId);

                return (
                  <li key={item.scholarshipId} className="border-b border-gray-200 last:border-b-0">
                    <button
                      type="button"
                      onClick={() => setDetailId(item.scholarshipId)}
                      className="flex w-full flex-col gap-1 px-3 py-5 text-left hover:bg-slate-50 sm:flex-row sm:items-center sm:gap-6"
                    >
                      <span className="shrink-0 text-lg font-semibold tabular-nums text-gray-900 sm:w-36">
                        {startKey ? `${shortDate(startKey)} ~ ` : '~ '}
                        {shortDate(item.endKey)}
                      </span>

                      <span className="hidden h-4 w-px bg-gray-300 sm:block" aria-hidden="true" />

                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        {bookmarked && (
                          <BookmarkIcon filled className="h-4 w-4 shrink-0 text-blue-600" />
                        )}
                        <span className="break-words text-base text-gray-800">
                          {item.title || '장학금 공고'}
                        </span>
                      </span>

                      {status && (
                        <span
                          className={`shrink-0 self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:self-auto ${
                            STATUS_COLOR[item.eligibilityStatus] ?? 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {status.label}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <p className="mt-4 text-right text-sm text-blue-600">
              일정은 학교 사정에 따라 바뀔 수 있어요. 정확한 내용은 공고 상세에서 확인해 주세요.
            </p>
          </section>
        </div>
      )}

      {detailId != null && (
        <ScholarshipModal scholarshipId={detailId} onClose={() => setDetailId(null)} />
      )}
    </main>
  );
}
