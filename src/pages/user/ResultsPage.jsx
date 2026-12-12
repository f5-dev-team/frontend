// W-004: 장학금 추천 및 판정 결과 페이지
// 학생 정보(API-003)
// 분석 요청(API-005)
// 진행 상태 확인(API-006)
// 추천 목록(API-007)
// 판정 근거(API-008)
// 공고 상세(API-009)

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { Link, useSearchParams } from 'react-router-dom';

import Card from '../../components/Card';
import Alert from '../../components/Alert';
import ScholarshipModal from '../../components/ScholarshipModal';
import ResultCard from '../../components/results/ResultCard';
import EvidenceModal from '../../components/results/EvidenceModal';
import TopRecommendations from '../../components/results/TopRecommendations';
import ResultsHelp from '../../components/results/ResultsHelp';
import ClassifiedNoticeList from '../../components/results/ClassifiedNoticeList';
import ScholarshipActionButtons from '../../components/ScholarshipActionButtons';

import { Button } from '../../components/ui';

import useScholarshipDetails from '../../hooks/useScholarshipDetails';
import useScholarshipActions from '../../hooks/useScholarshipActions';

import {
  getAnalysis,
  getRecommendations,
  getTopRecommendations,
  getStudentProfile,
  requestAnalysis,
} from '../../api';

import useAuthStore from '../../store/useAuthStore';
import useRecommendationStore from '../../store/useRecommendationStore';

import {
  requestNotificationRefresh,
} from '../../hooks/useNotifications';

import { getErrorMessage } from '../../utils/format';

import {
  ELIGIBILITY,
  EXCLUSION_LABELS,
} from '../../utils/scholarship';

import {
  SORT_OPTIONS,
  getFitScore,
  getFulfillment,
  sortRecommendations,
} from '../../utils/recommendation';

const POLL_MS = 700;

// 모집 / 선발결과 안내 / 기타 공고 탭 (예전 상단 '선발결과 안내' 메뉴를 여기로 통합)
const ENABLE_NOTICE_TABS = true;

const NOTICE_TABS = [
  { value: 'RECRUITMENT', label: '모집 공고' },
  { value: 'RESULT', label: '선발결과 안내' },
  { value: 'OTHER', label: '기타 공고' },
];

// 현재 로그인 세션의 분석 요청 정보 임시 보관
const analysisCache = new Map();

// 로그인 계정 또는 인증 상태 변경 시 분석 캐시 제거
useAuthStore.subscribe(
  (state, previousState) => {
    if (
      state.userId !== previousState.userId ||
      state.accessToken !== previousState.accessToken
    ) {
      analysisCache.clear();
    }
  }
);

const FILTERS = [
  {
    value: 'ALL',
    label: '전체',
  },
  {
    value: 'ELIGIBLE',
    label: '적격',
  },
  {
    value: 'NEEDS_REVIEW',
    label: '확인 필요',
  },
  {
    value: 'INELIGIBLE',
    label: '부적격',
  },
];

// 적격 → 확인 필요 → 부적격
const ORDER = {
  ELIGIBLE: 0,
  NEEDS_REVIEW: 1,
  INELIGIBLE: 2,
};

// 날짜가 없거나 잘못된 경우 뒤로 정렬
const getDeadlineTime = (value) => {
  const time = Date.parse(value);

  return Number.isFinite(time)
    ? time
    : Infinity;
};

// 같은 판정 상태에서는 마감이 빠른 순
const sortItems = (items) =>
  [...items].sort(
    (a, b) =>
      (ORDER[a.eligibilityStatus] ?? 99) -
        (ORDER[b.eligibilityStatus] ?? 99) ||
      getDeadlineTime(a.applicationEndAt) -
        getDeadlineTime(b.applicationEndAt)
  );

const STEP_TEXT = {
  PROFILE:
    '학생 정보를 확인하고 있어요...',

  QUEUED:
    '분석을 준비하고 있어요...',

  RUNNING:
    '장학금 공고와 자격조건을 비교하고 있어요...',
};

// 서버 데이터가 배열인지 확인
const toArray = (value) =>
  Array.isArray(value) ? value : [];

// 추천 결과 전체 페이지 조회
async function loadAllRecommendations(
  analysisId,
  isCurrent,
  serverSort = 'LATEST'
) {
  const pageSize = 100;

  const firstPage = await getRecommendations(
    analysisId,
    {
      page: 0,
      size: pageSize,
      sort: serverSort,
    }
  );

  if (!isCurrent()) {
    return [];
  }

  const allItems = [
    ...toArray(firstPage.items),
  ];

  const totalPages = Number(
    firstPage.totalPages ?? 1
  );

  if (
    Number.isInteger(totalPages) &&
    totalPages > 1
  ) {
    for (
      let page = 1;
      page < totalPages;
      page += 1
    ) {
      if (!isCurrent()) {
        return [];
      }

      const result =
        await getRecommendations(
          analysisId,
          {
            page,
            size: pageSize,
            sort: serverSort,
          }
        );

      allItems.push(
        ...toArray(result.items)
      );
    }
  }

  return allItems;
}

// 추천 결과가 없을 때 안내
function EmptyResults({
  analysis,
  filter,
  totalItems,
  hiddenItemsCount = 0,
}) {
  // 현재 분석 결과의 모든 공고를 숨긴 경우
  if (
    totalItems === 0 &&
    hiddenItemsCount > 0
  ) {
    return (
      <Card className="px-5 py-12 text-center">
        <h3 className="font-bold text-gray-800">
          모든 추천 공고를 숨겼어요
        </h3>

        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          현재 분석 결과에서 {hiddenItemsCount}개의
          장학금 공고를 숨겼어요.
        </p>

        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          상단의 숨긴 공고 메뉴에서 공고를
          복구하면 다시 확인할 수 있어요.
        </p>
      </Card>
    );
  }

  // 선택한 판정 상태에 해당하는 공고가 없는 경우
  if (totalItems > 0) {
    return (
      <Card className="py-10 text-center">
        <p className="text-sm text-gray-500">
          선택한 판정 상태에 해당하는
          장학금이 없어요.
        </p>
      </Card>
    );
  }

  const exclusions = toArray(
    analysis?.exclusions
  );

  const pendingCount =
    exclusions
      .filter(
        (item) =>
          item.reason ===
          'PROCESSING_PENDING'
      )
      .reduce(
        (sum, item) =>
          sum + Number(item.count ?? 0),
        0
      );

  const failedCount =
    exclusions
      .filter(
        (item) =>
          item.reason ===
          'PROCESSING_FAILED'
      )
      .reduce(
        (sum, item) =>
          sum + Number(item.count ?? 0),
        0
      );

  const expiredCount =
    exclusions
      .filter(
        (item) =>
          item.reason ===
          'DEADLINE_PASSED'
      )
      .reduce(
        (sum, item) =>
          sum + Number(item.count ?? 0),
        0
      );

  return (
    <Card className="px-5 py-10 text-center">
      <h3 className="font-bold text-gray-800">
        현재 표시할 장학금이 없어요
      </h3>

      <p className="mt-3 text-sm leading-relaxed text-gray-600">
        현재 분석 결과에서 확인할 수 있는
        장학금 공고가 없습니다.
      </p>

      {pendingCount > 0 && (
        <p className="mt-2 text-sm text-gray-600">
          {pendingCount}개의 공고는
          아직 분석 준비 중이에요.
        </p>
      )}

      {failedCount > 0 && (
        <p className="mt-2 text-sm text-gray-600">
          {failedCount}개의 공고는
          공고 분석에 실패하여 제외되었어요.
        </p>
      )}

      {expiredCount > 0 && (
        <p className="mt-2 text-sm text-gray-600">
          {expiredCount}개의 공고는
          신청 기간이 지나 제외되었어요.
        </p>
      )}

      <p className="mt-4 text-xs leading-relaxed text-gray-500">
        추천 결과가 0건이라고 해서
        모든 장학금에 부적격이라는
        의미는 아니에요.
      </p>
    </Card>
  );
}

function ResultsPage() {
  // /results?tab=RESULT 처럼 들어오면 해당 탭부터 연다 (예전 /result-notices 주소 포함)
  const [searchParams] = useSearchParams();
  const [noticeTab, setNoticeTab] =
    useState(() =>
      NOTICE_TABS.some((tab) => tab.value === searchParams.get('tab'))
        ? searchParams.get('tab')
        : 'RECRUITMENT'
    );

  const [classifiedDetail, setClassifiedDetail] =
    useState(null);

  const isRecruitment =
    !ENABLE_NOTICE_TABS ||
    noticeTab === 'RECRUITMENT';
  // PROFILE | QUEUED | RUNNING
  // NO_PROFILE | FAILED | ERROR | DONE

  const [step, setStep] =
    useState('PROFILE');

  const [errorMessage, setErrorMessage] =
    useState('');

  const [analysis, setAnalysis] =
    useState(null);

  // 서버에서 받은 원본 추천 결과
  const [items, setItems] =
    useState([]);

  const [filter, setFilter] =
    useState('ALL');

  const [detailId, setDetailId] =
    useState(null);

  const [evidenceItem, setEvidenceItem] =
    useState(null);

  const [sort, setSort] =
    useState('RECOMMENDED');

  const [sortedResult, setSortedResult] =
    useState(null);

  const [sortError, setSortError] =
    useState('');

  const [sortRetry, setSortRetry] =
    useState(0);

  const userId = useAuthStore(
    (state) => state.userId
  );

  const accessToken = useAuthStore(
    (state) => state.accessToken
  );

  // 북마크 및 숨기기 상태 관리
  const {
    filterVisibleItems,
    hiddenItems,
  } = useScholarshipActions();

  const hiddenRefreshKey = JSON.stringify(
    hiddenItems
      .map((item) => String(item.scholarshipId))
      .sort()
  );

  const runRef = useRef(0);

  // force가 true이면 새로운 분석 실행
  const runAnalysis = useCallback(
    (force = false) => {
      const runId = ++runRef.current;

      const isCurrent = () => {
        const auth =
          useAuthStore.getState();

        return (
          runRef.current === runId &&
          auth.userId === userId &&
          auth.accessToken === accessToken
        );
      };

      const cacheKey =
        String(userId);

      let usedEntry = null;

      return Promise.resolve().then(
        async () => {
          try {
            if (
              !isCurrent() ||
              !accessToken ||
              userId == null
            ) {
              return;
            }

            let profile;

            // 1. 현재 학생 정보 조회
            try {
              profile =
                await getStudentProfile();
            } catch (error) {
              if (
                error?.response?.status ===
                404
              ) {
                if (isCurrent()) {
                  analysisCache.delete(
                    cacheKey
                  );

                  setStep('NO_PROFILE');
                }

                return;
              }

              throw error;
            }

            if (!isCurrent()) return;

            // 학생 정보가 없으면 분석 제한
            if (
              !profile ||
              profile.version == null
            ) {
              analysisCache.delete(
                cacheKey
              );

              setStep('NO_PROFILE');
              return;
            }

            // 2. 기존 분석 정보 확인
            const cached =
              analysisCache.get(
                cacheKey
              );

            const canReuse =
              !force &&
              cached &&
              cached.profileVersion ===
                profile.version;

            let reused =
              Boolean(canReuse);

            if (canReuse) {
              usedEntry = cached;
            } else {
              usedEntry = {
                profileVersion:
                  profile.version,

                promise:
                  requestAnalysis(
                    profile.version
                  ),
              };

              analysisCache.set(
                cacheKey,
                usedEntry
              );
            }

            let { analysisId } =
              await usedEntry.promise;

            if (!isCurrent()) return;

            // 3. 분석 상태 조회
            let current;

            try {
              current =
                await getAnalysis(
                  analysisId
                );
            } catch (error) {
              // 기존 분석 ID가 서버에 없으면
              // 새로운 분석 실행
              if (
                reused &&
                error?.response?.status ===
                  404 &&
                isCurrent()
              ) {
                usedEntry = {
                  profileVersion:
                    profile.version,

                  promise:
                    requestAnalysis(
                      profile.version
                    ),
                };

                analysisCache.set(
                  cacheKey,
                  usedEntry
                );

                const created =
                  await usedEntry.promise;

                if (!isCurrent()) {
                  return;
                }

                analysisId =
                  created.analysisId;

                reused = false;

                current =
                  await getAnalysis(
                    analysisId
                  );
              } else {
                throw error;
              }
            }

            // 분석 진행 중이면 상태 확인
            while (
              isCurrent() &&
              (
                current.status ===
                  'QUEUED' ||
                current.status ===
                  'RUNNING'
              )
            ) {
              setStep(
                current.status
              );

              await new Promise(
                (resolve) =>
                  setTimeout(
                    resolve,
                    POLL_MS
                  )
              );

              if (!isCurrent()) {
                return;
              }

              current =
                await getAnalysis(
                  analysisId
                );
            }

            if (!isCurrent()) return;

            setAnalysis({
              ...current,
              analysisId:
                current.analysisId ??
                analysisId,
            });

            // 실패한 분석은 재사용하지 않음
            if (
              current.status ===
              'FAILED'
            ) {
              if (
                analysisCache.get(
                  cacheKey
                ) === usedEntry
              ) {
                analysisCache.delete(
                  cacheKey
                );
              }

              setErrorMessage(
                current.failure?.message ??
                  '분석에 실패했습니다.'
              );

              setStep('FAILED');
              return;
            }

            if (
              current.status !==
              'COMPLETED'
            ) {
              throw new Error(
                '분석 상태를 확인하지 못했습니다.'
              );
            }

            // 4. 추천 결과 조회
            const resultItems =
              await loadAllRecommendations(
                analysisId,
                isCurrent
              );

            if (!isCurrent()) return;

            setItems(
              sortItems(resultItems)
            );

            // 캘린더 화면에서 쓸 수 있도록 결과 요약 저장
            useRecommendationStore
              .getState()
              .saveItems(userId, resultItems, analysisId);

            setStep('DONE');

            // 기존 알림 갱신 기능 유지
            requestNotificationRefresh();

          } catch (error) {
            // 실패한 분석 요청은 재사용하지 않음
            if (
              usedEntry &&
              analysisCache.get(
                cacheKey
              ) === usedEntry
            ) {
              analysisCache.delete(
                cacheKey
              );
            }

            if (!isCurrent()) return;

            const errorCode =
              error?.response?.data?.code;

            if (
              error?.response?.status ===
                409 &&
              errorCode ===
                'PROFILE_REQUIRED'
            ) {
              setStep('NO_PROFILE');
              return;
            }

            if (
              errorCode ===
              'VERSION_CONFLICT'
            ) {
              setErrorMessage(
                '학생 정보가 변경되었습니다. 다시 분석 버튼을 눌러 주세요.'
              );

              setStep('ERROR');
              return;
            }

            if (
              errorCode ===
              'ANALYSIS_FAILED'
            ) {
              setErrorMessage(
                getErrorMessage(
                  error,
                  '분석에 실패했습니다.'
                )
              );

              setStep('FAILED');
              return;
            }

            setErrorMessage(
              getErrorMessage(
                error,
                error.message ||
                  '추천 결과를 불러오지 못했습니다.'
              )
            );

            setStep('ERROR');
          }
        }
      );
    },
    [userId, accessToken]
  );

  // 다시 분석 버튼
  const handleRetry = () => {
    setStep('PROFILE');
    setErrorMessage('');
    setAnalysis(null);
    setItems([]);
    setFilter('ALL');
    setDetailId(null);
    setEvidenceItem(null);

    runAnalysis(true);
  };

  // 페이지 진입 시 기존 분석 우선 사용
  useEffect(() => {
    setStep('PROFILE');
    setErrorMessage('');
    setAnalysis(null);
    setItems([]);
    setFilter('ALL');
    setDetailId(null);
    setEvidenceItem(null);

    runAnalysis();

    return () => {
      runRef.current += 1;
    };
  }, [runAnalysis]);

  // 숨긴 공고를 제외한 추천 대상
  // 원본 items는 유지하여 복구 시 즉시 다시 표시
  const activeItems = useMemo(
    () => filterVisibleItems(items),
    [items, filterVisibleItems]
  );

  // 현재 분석 결과에 포함된 숨긴 공고 개수
  const hiddenItemsCount =
    items.length - activeItems.length;

  // 숨긴 공고를 제외한 판정 상태별 개수
  // API-007 기준 최신 판정 상태별 공고 개수
  const [serverCounts, setServerCounts] = useState(null);
  const [countsError, setCountsError] = useState(false);
  const [countsRetry, setCountsRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setServerCounts(null);
    setCountsError(false);

    if (!analysis?.analysisId ||
        analysis?.status !== 'COMPLETED') {
      return;
    }

    const statuses = [
      'ELIGIBLE',
      'NEEDS_REVIEW',
      'INELIGIBLE',
    ];

    async function loadCounts() {
      try {
        const results = await Promise.all(
          statuses.map(async (status) => {
            const data = await getRecommendations(
              analysis.analysisId,
              {
                eligibilityStatus: status,
                page: 0,
                size: 1,
              }
            );

            if (!Number.isInteger(data?.totalElements) ||
                data.totalElements < 0) {
              throw new Error('Invalid count response');
            }

            return [status, data.totalElements];
          })
        );

        if (!cancelled) {
          setServerCounts(Object.fromEntries(results));
        }
      } catch {
        if (!cancelled) {
          setCountsError(true);
        }
      }
    }

    loadCounts();

    return () => {
      cancelled = true;
    };
  }, [
    analysis?.analysisId,
    analysis?.status,
    userId,
    accessToken,
    hiddenRefreshKey,
    countsRetry,
  ]);

  const counts = serverCounts ?? {};

  // 공고 상세로 조건 충족도 계산
  // 숨긴 공고를 복구할 때 기존 상세 정보 재사용
  const scholarshipIds = useMemo(
    () => items.map(
      (item) => item.scholarshipId
    ),
    [items]
  );

  const details =
    useScholarshipDetails(scholarshipIds);

  const detailOf = (item) =>
    details[String(item.scholarshipId)] ?? null;

  const fulfillmentOf = (item) =>
    getFulfillment(item, detailOf(item));

  const scoreOf = (item) =>
    getFitScore(item, fulfillmentOf(item));

  // 숨긴 공고를 제외한 1·2·3순위
  const [serverTopItems, setServerTopItems] = useState([]);
  const [topError, setTopError] = useState('');

  useEffect(() => {
    const analysisId = analysis?.analysisId;

    setServerTopItems([]);
    setTopError('');

    if (
      analysisId == null ||
      analysis?.status !== 'COMPLETED'
    ) {
      return;
    }

    let cancelled = false;

    getTopRecommendations(analysisId)
      .then((result) => {
        if (cancelled) return;

        if (!Array.isArray(result?.items)) {
          throw new Error('Invalid Top 3 response');
        }

        setServerTopItems(result.items);
      })
      .catch((error) => {
        if (cancelled) return;

        setTopError(
          getErrorMessage(
            error,
            '\uC0C1\uC704 \uCD94\uCC9C \uACB0\uACFC\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.'
          )
        );
      });

    return () => {
      cancelled = true;
    };
  }, [
    analysis?.analysisId,
    analysis?.status,
    userId,
    accessToken,
    filterVisibleItems,
  ]);

  const topItems = filterVisibleItems(serverTopItems);

  const rankOf = new Map(
    topItems.map((item, index) => [
      item.scholarshipId,
      index + 1,
    ])
  );

  // 숨긴 공고 제외 후 판정 상태 필터 및 정렬 적용
  const serverSort =
    sort === 'LATEST'
      ? 'LATEST'
      : sort === 'DEADLINE'
        ? 'DEADLINE_ASC'
        : null;

  const sortKey = JSON.stringify([
    userId,
    analysis?.analysisId,
    serverSort,
    sortRetry,
  ]);

  useEffect(() => {
    setSortedResult(null);
    setSortError('');

    if (
      step !== 'DONE' ||
      !analysis?.analysisId ||
      !serverSort
    ) {
      return;
    }

    let cancelled = false;

    const isCurrent = () => {
      const auth = useAuthStore.getState();

      return (
        !cancelled &&
        auth.userId === userId &&
        auth.accessToken === accessToken
      );
    };

    loadAllRecommendations(
      analysis.analysisId,
      isCurrent,
      serverSort
    )
      .then((resultItems) => {
        if (!isCurrent()) return;

        setSortedResult({
          key: sortKey,
          items: resultItems,
        });
      })
      .catch((error) => {
        if (!isCurrent()) return;

        setSortError(
          getErrorMessage(
            error,
            '\uC815\uB82C \uACB0\uACFC\uB97C \uBD88\uB7EC\uC624\uC9C0 \uBABB\uD588\uC5B4\uC694.'
          )
        );
      });

    return () => {
      cancelled = true;
    };
  }, [
    step,
    analysis?.analysisId,
    serverSort,
    sortKey,
    userId,
    accessToken,
    filterVisibleItems,
  ]);

  const sortLoading =
    Boolean(serverSort) &&
    sortedResult?.key !== sortKey &&
    !sortError;

  const orderedItems = serverSort
    ? sortedResult?.key === sortKey
      ? filterVisibleItems(sortedResult.items)
      : []
    : sortRecommendations(
        activeItems,
        sort,
        scoreOf
      );

  const visibleItems =
    filter === 'ALL'
      ? orderedItems
      : orderedItems.filter((item) => {
          const status =
            ELIGIBILITY[item.eligibilityStatus]
              ? item.eligibilityStatus
              : 'NEEDS_REVIEW';

          return status === filter;
        });

  const exclusions = toArray(
    analysis?.exclusions
  );

  return (
    <main className="mx-auto max-w-4xl px-4 pb-28 pt-10 sm:px-6">

      {/* 상단 제목 및 버튼 */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            장학금 추천 결과
          </h1>

          <p className="mt-1 text-sm text-gray-600">
            {isRecruitment
              ? '내 학생 정보로 지원 자격을 판정한 결과예요.'
              : '장학금 관련 안내 공고를 확인할 수 있어요.'}
          </p>
        </div>

        {isRecruitment && (
        <div className="flex flex-wrap gap-2">
          <Link to="/profile">
            <Button variant="outline">
              학생 정보 수정
            </Button>
          </Link>

          <Button
            onClick={handleRetry}
            disabled={
              ![
                'DONE',
                'FAILED',
                'ERROR',
              ].includes(step)
            }
          >
            다시 분석
          </Button>
        </div>
        )}
      </div>

      {ENABLE_NOTICE_TABS && (
        <div
          role="tablist"
          aria-label="공고 분류"
          className="mb-6 grid grid-cols-3 gap-2 rounded-2xl border border-gray-200 bg-white p-2"
        >
          {NOTICE_TABS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={noticeTab === option.value}
              onClick={() => {
                setNoticeTab(option.value);
                setDetailId(null);
                setEvidenceItem(null);
                setClassifiedDetail(null);
              }}
              className={`rounded-xl px-2 py-3 text-sm font-bold transition-colors ${
                noticeTab === option.value
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {!isRecruitment && (
        <ClassifiedNoticeList
          key={`${userId}-${noticeTab}`}
          noticeType={noticeTab}
          refreshKey={hiddenRefreshKey}
          onOpenDetail={setClassifiedDetail}
        />
      )}

      {isRecruitment && (
        <>

      {/* 분석 진행 화면 */}
      {STEP_TEXT[step] && (
        <Card className="flex flex-col items-center gap-4 py-14 text-center">
          <span
            className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"
            aria-hidden="true"
          />

          <p className="font-semibold text-gray-800">
            {STEP_TEXT[step]}
          </p>

          <ol className="flex gap-2 text-xs text-gray-500">
            {[
              'PROFILE',
              'QUEUED',
              'RUNNING',
            ].map((status, index) => (
              <li
                key={status}
                className={
                  status === step
                    ? 'font-bold text-blue-600'
                    : ''
                }
              >
                {index + 1}.{' '}
                {
                  [
                    '정보 확인',
                    '분석 대기',
                    '조건 비교',
                  ][index]
                }
              </li>
            ))}
          </ol>
        </Card>
      )}

      {/* 학생 정보가 없는 경우 */}
      {step === 'NO_PROFILE' && (
        <Alert
          type="info"
          title="학생 정보가 필요해요"
          message="학생 정보를 먼저 입력하면 맞는 장학금을 찾아 드려요."
        >
          <Link
            to="/profile"
            className="mt-3 inline-block"
          >
            <Button>
              학생 정보 입력하기
            </Button>
          </Link>
        </Alert>
      )}

      {/* 분석 오류 */}
      {(
        step === 'FAILED' ||
        step === 'ERROR'
      ) && (
        <Alert
          type="error"
          title="분석하지 못했어요"
          message={errorMessage}
        />
      )}

      {/* 분석 완료 */}
      {step === 'DONE' && (
        <>
          {/* 판정 상태별 개수 */}
          <div className="mb-6 grid grid-cols-3 gap-3">
            {[
              'ELIGIBLE',
              'NEEDS_REVIEW',
              'INELIGIBLE',
            ].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() =>
                  setFilter(status)
                }
                className={`rounded-2xl border bg-white p-4 text-center hover:bg-gray-50 ${
                  filter === status
                    ? 'ring-2 ring-blue-500'
                    : ''
                } ${ELIGIBILITY[status].card}`}
              >
                <p className="text-3xl font-bold text-gray-900">
                  {counts[status] ?? '—'}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {ELIGIBILITY[status].label}
                </p>
              </button>
            ))}
          </div>

          {countsError && (
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-red-600">
                공고 개수를 불러오지 못했어요.
              </p>
              <Button
                variant="outline"
                onClick={() => setCountsRetry((value) => value + 1)}
              >
                다시 시도
              </Button>
            </div>
          )}

          {/* 1·2·3순위 추천 */}
          {topError && (
            <p
              role="alert"
              className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {topError}
            </p>
          )}

          <TopRecommendations
            items={topItems}
            fulfillmentOf={fulfillmentOf}
            scoreOf={scoreOf}
            onOpenEvidence={setEvidenceItem}
            onOpenDetail={(item) =>
              setDetailId(item.scholarshipId)
            }
          />

          {/* 분석에서 제외된 공고 */}
          {analysis?.excludedCount > 0 && (
            <div className="mb-4 rounded-lg border border-gray-200 bg-gray-50 p-3">
              <p className="text-xs leading-relaxed text-gray-600">
                전체 공고{' '}
                {analysis.candidateCount ??
                  '정보 없음'}
                개 중{' '}
                {analysis.excludedCount}
                개는 판정에서 제외되었어요.
              </p>

              {exclusions.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs text-gray-500">
                  {exclusions.map(
                    (item, index) => (
                      <li
                        key={`${item.reason}-${index}`}
                      >
                        ·{' '}
                        {EXCLUSION_LABELS[
                          item.reason
                        ] ?? '기타 제외 사유'}
                        {' '}
                        {item.count}개
                      </li>
                    )
                  )}
                </ul>
              )}
            </div>
          )}

          {/* 판정 결과 필터 · 정렬 */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="판정 결과"
              className="flex flex-wrap gap-2"
            >
              {FILTERS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="tab"
                  aria-selected={
                    filter === option.value
                  }
                  onClick={() =>
                    setFilter(option.value)
                  }
                  className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                    filter === option.value
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {option.label}

                  {option.value !== 'ALL' &&
                    ` ${counts[option.value] ?? '—'}`}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-600">
              <span className="sr-only sm:not-sr-only">
                정렬
              </span>

              <select
                value={sort}
                onChange={(event) =>
                  setSort(event.target.value)
                }
                className="min-h-[38px] rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-700"
              >
                {SORT_OPTIONS.map((option) => (
                  <option
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* 사용자가 숨긴 공고 안내 */}
          {hiddenItemsCount > 0 && (
            <p className="mb-4 text-xs leading-relaxed text-gray-500">
              숨긴 공고 {hiddenItemsCount}개는
              추천 목록과 순위에서 제외되었어요.
              상단 숨긴 공고 메뉴에서 복구할 수 있어요.
            </p>
          )}

          {/* 추천 결과 목록 */}
          {serverSort && sortError ? (
            <Card className="py-8 text-center">
              <p role="alert" className="mb-3 text-sm text-red-600">
                {sortError}
              </p>
              <Button
                variant="outline"
                onClick={() => {
                  setSortError('');
                  setSortRetry((value) => value + 1);
                }}
              >
                {'\uB2E4\uC2DC \uC2DC\uB3C4'}
              </Button>
            </Card>
          ) : sortLoading ? (
            <Card className="py-8 text-center">
              <p role="status" className="text-sm text-gray-500">
                {'\uC815\uB82C \uACB0\uACFC\uB97C \uBD88\uB7EC\uC624\uACE0 \uC788\uC5B4\uC694...'}
              </p>
            </Card>
          ) : visibleItems.length === 0 ? (
            <EmptyResults
              analysis={analysis}
              filter={filter}
              totalItems={activeItems.length}
              hiddenItemsCount={hiddenItemsCount}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {visibleItems.map((item) => (
                <ResultCard
                  key={`${analysis.analysisId}-${item.scholarshipId}`}
                  item={item}
                  detail={detailOf(item)}
                  fulfillment={fulfillmentOf(item)}
                  fitScore={scoreOf(item)}
                  rank={rankOf.get(item.scholarshipId)}
                  onOpenEvidence={setEvidenceItem}
                  onOpenDetail={(target) =>
                    setDetailId(target.scholarshipId)
                  }
                  actions={
                    <ScholarshipActionButtons
                      scholarship={item}
                    />
                  }
                />
              ))}
            </div>
          )}
        </>
      )}

        </>
      )}

      {/* 판정 근거 모달 */}
      <EvidenceModal
        item={evidenceItem}
        detail={
          evidenceItem
            ? detailOf(evidenceItem)
            : null
        }
        analysisId={analysis?.analysisId}
        onClose={() => setEvidenceItem(null)}
      />

      {/* 공고 상세 모달 */}
      <ScholarshipModal
        scholarshipId={detailId}
        item={
          items.find(
            (entry) =>
              String(entry.scholarshipId) ===
              String(detailId)
          ) ?? null
        }
        onClose={() =>
          setDetailId(null)
        }
      />

      <ScholarshipModal
        scholarshipId={classifiedDetail?.scholarshipId}
        item={classifiedDetail}
        noticeOnly
        onClose={() => setClassifiedDetail(null)}
      />

      {/* 도움말 버튼 · 안내 */}
      {isRecruitment && <ResultsHelp />}
    </main>
  );
}

export default ResultsPage;