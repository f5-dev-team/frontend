// A-001 관리자 공고 목록 (API-013)

import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Field, Select } from '../../components/ui';
import { getAdminScholarships } from '../../api';
import { formatDate, formatDateTime, getErrorMessage } from '../../utils/format';
import { getNoticeStatus, getProcessingMeta, noticeStatusMeta } from './scholarshipStatus';

const statusFilterOptions = [
  { value: 'all', label: '전체 상태' },
  { value: 'open', label: '모집중' },
  { value: 'closed', label: '마감' },
  { value: 'failed', label: 'AI 처리 실패' },
  { value: 'unknown', label: '기간 미정' },
  { value: 'processing', label: 'AI 처리 대기·중' },
];

const sortOptions = [
  { value: 'collectedDesc', label: '수집일 최신순' },
  { value: 'deadlineAsc', label: '마감 임박순' },
  { value: 'deadlineDesc', label: '마감일 늦은순' },
];

const toTime = (value) => (value ? new Date(value).getTime() : null);

// 마감일이 없는 공고는 어느 정렬이든 맨 뒤로 보낸다.
const compareNotices = (sortKey) => (a, b) => {
  if (sortKey === 'collectedDesc') return (toTime(b.collectedAt) ?? 0) - (toTime(a.collectedAt) ?? 0);
  const aEnd = toTime(a.applicationEndAt);
  const bEnd = toTime(b.applicationEndAt);
  if (aEnd === null && bEnd === null) return 0;
  if (aEnd === null) return 1;
  if (bEnd === null) return -1;
  return sortKey === 'deadlineAsc' ? aEnd - bEnd : bEnd - aEnd;
};

// 목록에서는 모집 기간 상태와 AI 처리 상태를 칸을 나눠 보여 준다.
const getPeriodStatus = (notice) => getNoticeStatus({ ...notice, processingStatus: null });

const matchesStatus = (notice, filter) => {
  if (filter === 'all') return true;
  if (filter === 'failed') return notice.processingStatus === 'FAILED';
  if (filter === 'processing') return ['PENDING', 'PROCESSING'].includes(notice.processingStatus);
  return getPeriodStatus(notice) === filter;
};

function AdminNoticesPage() {
  const [notices, setNotices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortKey, setSortKey] = useState('collectedDesc');

  useEffect(() => {
    let ignore = false;

    // 서버 최대 size가 100이라 한 번에 불러온다. (현재 공고 수가 적어 검색·필터는 화면에서 처리)
    getAdminScholarships({ page: 0, size: 100 })
      .then((result) => {
        if (!ignore) setNotices(result.items);
      })
      .catch((error) => {
        if (!ignore) setLoadError(getErrorMessage(error, '공고 목록을 불러오지 못했습니다.'));
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, []);

  // 검색어/상태 필터를 적용한 공고 목록
  const filteredNotices = useMemo(() => {
    const trimmed = keyword.trim();

    return notices.filter((notice) => {
      const matchKeyword = !trimmed || notice.title.includes(trimmed);
      const matchStatus = matchesStatus(notice, statusFilter);

      return matchKeyword && matchStatus;
    }).sort(compareNotices(sortKey));
  }, [notices, keyword, statusFilter, sortKey]);

  // 요약 카드 숫자 (검색어와 상관없이 전체 공고 기준)
  const summaryCards = useMemo(
    () => [
      { filter: 'all', label: '전체 공고', tone: 'text-gray-900' },
      { filter: 'open', label: '모집중', tone: 'text-blue-600' },
      { filter: 'closed', label: '마감', tone: 'text-gray-500' },
      { filter: 'processing', label: 'AI 처리 대기·중', tone: 'text-amber-600' },
      { filter: 'failed', label: 'AI 처리 실패', tone: 'text-red-600' },
    ].map((card) => ({
      ...card,
      count: notices.filter((notice) => matchesStatus(notice, card.filter)).length,
    })),
    [notices],
  );

  return (
    <main className="min-h-screen bg-slate-50 p-6 sm:p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-blue-600">장학금 공고 관리</h1>
        <p className="mt-2 text-sm text-gray-600">
          수집된 장학금 공고를 확인하고 관리합니다.
        </p>
      </div>

      {/* 요약 카드 (누르면 해당 상태로 필터) */}
      {!isLoading && !loadError && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {summaryCards.map((card) => (
            <button
              key={card.filter}
              type="button"
              onClick={() => setStatusFilter(card.filter)}
              className={`rounded-xl border bg-white px-4 py-3 text-left transition hover:border-blue-300 ${
                statusFilter === card.filter ? 'border-blue-500 ring-1 ring-blue-500' : 'border-gray-200'
              }`}
            >
              <p className="whitespace-nowrap text-xs font-medium text-gray-500">{card.label}</p>
              <p className={`mt-1 text-2xl font-bold ${card.tone}`}>{card.count}</p>
            </button>
          ))}
        </div>
      )}

      {/* 검색/필터/정렬 */}
      <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_180px_180px]">
        <Field
          id="search"
          label="검색"
          placeholder="공고 제목으로 검색"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Select
          id="statusFilter"
          label="상태"
          options={statusFilterOptions}
          placeholder="전체 상태"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        />
        <Select
          id="sortKey"
          label="정렬"
          options={sortOptions}
          value={sortKey}
          onChange={(event) => setSortKey(event.target.value)}
        />
      </div>

      {/* 공고 테이블 */}
      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-gray-200 bg-gray-50 text-gray-600">
            <tr>
              <th className="whitespace-nowrap px-4 py-3 font-semibold">제목</th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold">모집</th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold">AI 처리</th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold">마감 일시</th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold">수집일</th>
              <th className="whitespace-nowrap px-4 py-3 font-semibold text-right">관리</th>
            </tr>
          </thead>
          <tbody>
            {!isLoading &&
              !loadError &&
              filteredNotices.map((notice) => {
                const meta = noticeStatusMeta[getPeriodStatus(notice)];
                const processing = getProcessingMeta(notice.processingStatus);

                return (
                  <tr
                    key={notice.scholarshipId}
                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50"
                  >
                    <td className="break-keep px-4 py-3 font-medium text-gray-900">{notice.title}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={meta.badge}>{meta.label}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <Badge variant={processing.badge}>{processing.label}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">
                      {formatDateTime(notice.applicationEndAt)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-600">{formatDate(notice.collectedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        to={`/admin/notices/${notice.scholarshipId}`}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        상세
                      </Link>
                    </td>
                  </tr>
                );
              })}

            {(isLoading || loadError || filteredNotices.length === 0) && (
              <tr>
                <td
                  colSpan={6}
                  className={`px-4 py-10 text-center ${loadError ? 'text-red-600' : 'text-gray-400'}`}
                >
                  {isLoading
                    ? '공고를 불러오는 중입니다...'
                    : loadError || '조건에 맞는 공고가 없습니다.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {!isLoading && !loadError && (
        <p className="mt-4 text-sm text-gray-500">총 {filteredNotices.length}건의 공고</p>
      )}
    </main>
  );
}

export default AdminNoticesPage;
