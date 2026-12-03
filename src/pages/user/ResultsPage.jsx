// W-004: 장학금 추천 및 판정 결과 페이지
// 학생 정보(API-003) → 분석 요청(API-005) → 진행 상태 확인(API-006) → 추천 목록(API-007)
// 카드에서 판정 근거(API-008)와 공고 상세(API-009)를 볼 수 있습니다.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import Card from '../../components/Card';
import Alert from '../../components/Alert';
import ScholarshipModal from '../../components/ScholarshipModal';
import { Badge, Button } from '../../components/ui';
import {
  getAnalysis,
  getEvidence,
  getRecommendations,
  getStudentProfile,
  requestAnalysis,
} from '../../api';
import { requestNotificationRefresh } from '../../hooks/useNotifications';
import { formatDate, getErrorMessage } from '../../utils/format';
import { ELIGIBILITY, EXCLUSION_LABELS, PERIOD, getDday } from '../../utils/scholarship';

const POLL_MS = 700;

const FILTERS = [
  { value: 'ALL', label: '전체' },
  { value: 'ELIGIBLE', label: '적격' },
  { value: 'NEEDS_REVIEW', label: '확인 필요' },
  { value: 'INELIGIBLE', label: '부적격' },
];

// 적격 → 확인 필요 → 부적격, 같은 판정이면 마감이 빠른 순
const ORDER = { ELIGIBLE: 0, NEEDS_REVIEW: 1, INELIGIBLE: 2 };
const sortItems = (items) =>
  [...items].sort(
    (a, b) =>
      ORDER[a.eligibilityStatus] - ORDER[b.eligibilityStatus] ||
      (Date.parse(a.applicationEndAt) || Infinity) - (Date.parse(b.applicationEndAt) || Infinity),
  );

const STEP_TEXT = {
  PROFILE: '학생 정보를 확인하고 있어요...',
  QUEUED: '분석을 준비하고 있어요...',
  RUNNING: '장학금 공고와 자격조건을 비교하고 있어요...',
};

const formatValue = (value, unit) => {
  if (value === null || value === undefined) return '정보 없음';
  return unit ? `${value}${unit}` : String(value);
};

// 조건 하나: 내 값 vs 필요 조건
function ConditionRow({ condition, tone }) {
  return (
    <li className={`rounded-lg border px-3 py-2 text-sm ${tone}`}>
      <p className="font-semibold">{condition.expectedDescription}</p>
      <p className="mt-0.5 text-xs opacity-80">
        내 정보: {formatValue(condition.actualValue, condition.unit)}
        {condition.gap !== null &&
          condition.gap > 0 &&
          ` · ${condition.gap}${condition.unit ?? ''} 차이`}
      </p>
      {condition.reasonCode !== 'CONDITION_NOT_MET' && (
        <p className="mt-0.5 text-xs">{condition.message}</p>
      )}
    </li>
  );
}

// 판정 근거(공고 원문 인용)
function Evidence({ analysisId, scholarshipId }) {
  const [state, setState] = useState({ data: null, error: '' });

  useEffect(() => {
    let ignore = false;
    getEvidence(analysisId, scholarshipId)
      .then((data) => !ignore && setState({ data, error: '' }))
      .catch((error) => !ignore && setState({ data: null, error: getErrorMessage(error) }));
    return () => {
      ignore = true;
    };
  }, [analysisId, scholarshipId]);

  if (state.error) return <p className="text-sm text-red-600">{state.error}</p>;
  if (!state.data) return <p className="text-sm text-gray-500">근거를 불러오는 중...</p>;

  return (
    <div className="space-y-2">
      {state.data.items.map((item) => (
        <blockquote key={item.conditionId} className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
          <p className="text-gray-800">“{item.quote}”</p>
          <p className="mt-1 text-xs text-gray-500">
            {item.section} · {item.page}쪽 — {item.explanation}
          </p>
        </blockquote>
      ))}
    </div>
  );
}

function ResultCard({ item, analysisId, onOpenDetail }) {
  const [showEvidence, setShowEvidence] = useState(false);
  const eligibility = ELIGIBILITY[item.eligibilityStatus];
  const period = PERIOD[item.applicationPeriodStatus] ?? PERIOD.UNKNOWN;
  const dday = item.applicationPeriodStatus === 'OPEN' ? getDday(item.applicationEndAt) : null;

  return (
    <Card padding="small" className={`!border-2 ${eligibility.card}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant={eligibility.badge}>{eligibility.label}</Badge>
            <Badge variant={period.badge}>{period.label}</Badge>
            {dday && <Badge variant="warning">{dday}</Badge>}
          </div>
          <h3 className="text-lg font-bold text-gray-900">{item.title}</h3>
          <p className="mt-1 text-sm text-gray-500">
            마감 {formatDate(item.applicationEndAt)}
            {item.applicationPeriodMessage && ` · ${item.applicationPeriodMessage}`}
          </p>
        </div>
      </div>

      {item.eligibilityStatus === 'ELIGIBLE' ? (
        <p className="mt-3 text-sm font-medium text-blue-700">✓ {item.reasons[0]}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {item.unmetConditions.map((condition, index) => (
            <ConditionRow
              key={condition.conditionId ?? `unmet-${index}`}
              condition={condition}
              tone="border-orange-200 bg-orange-50 text-orange-800"
            />
          ))}
          {item.unresolvedConditions.map((condition, index) => (
            <ConditionRow
              key={condition.conditionId ?? `unresolved-${index}`}
              condition={condition}
              tone="border-gray-200 bg-gray-50 text-gray-700"
            />
          ))}
        </ul>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button
          variant="outline"
          className="!min-h-[38px] !py-1.5"
          onClick={() => setShowEvidence((v) => !v)}
        >
          {showEvidence ? '근거 닫기' : '판정 근거 보기'}
        </Button>
        <Button
          variant="ghost"
          className="!min-h-[38px] !py-1.5"
          onClick={() => onOpenDetail(item.scholarshipId)}
        >
          공고 상세
        </Button>
      </div>

      {showEvidence && (
        <div className="mt-3">
          <Evidence analysisId={analysisId} scholarshipId={item.scholarshipId} />
        </div>
      )}
    </Card>
  );
}

function ResultsPage() {
  // step: PROFILE | QUEUED | RUNNING | NO_PROFILE | FAILED | ERROR | DONE
  const [step, setStep] = useState('PROFILE');
  const [errorMessage, setErrorMessage] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [detailId, setDetailId] = useState(null);
  const runRef = useRef(0);

  // 상태 변경은 모두 API 응답 뒤에 일어나도록 Promise 안에서 실행합니다.
  const runAnalysis = useCallback(() => {
    const runId = ++runRef.current;
    const isCurrent = () => runRef.current === runId;

    return Promise.resolve().then(async () => {
      try {
        let profile;
        try {
          profile = await getStudentProfile();
        } catch (error) {
          if (error?.response?.status === 404) {
            if (isCurrent()) setStep('NO_PROFILE');
            return;
          }
          throw error;
        }

        const { analysisId } = await requestAnalysis(profile.version);
        let current = await getAnalysis(analysisId);
        while (isCurrent() && (current.status === 'QUEUED' || current.status === 'RUNNING')) {
          setStep(current.status);
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          current = await getAnalysis(analysisId);
        }
        if (!isCurrent()) return;

        setAnalysis(current);
        if (current.status === 'FAILED') {
          setErrorMessage(current.failure?.message ?? '분석에 실패했습니다.');
          setStep('FAILED');
          return;
        }

        const result = await getRecommendations(analysisId, { page: 0, size: 100 });
        if (!isCurrent()) return;
        setItems(sortItems(result.items));
        setStep('DONE');
        requestNotificationRefresh(); // 판정 결과 알림 갱신
      } catch (error) {
        if (!isCurrent()) return;
        setErrorMessage(getErrorMessage(error));
        setStep('ERROR');
      }
    });
  }, []);

  // '다시 분석' 버튼: 화면을 처음 상태로 돌리고 다시 실행
  const handleRetry = () => {
    setStep('PROFILE');
    setErrorMessage('');
    setItems([]);
    setFilter('ALL');
    runAnalysis();
  };

  useEffect(() => {
    runAnalysis();
    return () => {
      runRef.current += 1; // 화면을 떠나면 진행 중인 확인을 멈춤
    };
  }, [runAnalysis]);

  const counts = items.reduce((acc, item) => {
    acc[item.eligibilityStatus] = (acc[item.eligibilityStatus] ?? 0) + 1;
    return acc;
  }, {});
  const visibleItems =
    filter === 'ALL' ? items : items.filter((item) => item.eligibilityStatus === filter);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">장학금 추천 결과</h1>
          <p className="mt-1 text-sm text-gray-600">내 학생 정보로 지원 자격을 판정한 결과예요.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/profile">
            <Button variant="outline">학생 정보 수정</Button>
          </Link>
          <Button onClick={handleRetry} disabled={!['DONE', 'FAILED', 'ERROR'].includes(step)}>
            다시 분석
          </Button>
        </div>
      </div>

      {STEP_TEXT[step] && (
        <Card className="flex flex-col items-center gap-4 py-14 text-center">
          <span
            className="h-10 w-10 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"
            aria-hidden="true"
          />
          <p className="font-semibold text-gray-800">{STEP_TEXT[step]}</p>
          <ol className="flex gap-2 text-xs text-gray-500">
            {['PROFILE', 'QUEUED', 'RUNNING'].map((s, i) => (
              <li key={s} className={s === step ? 'font-bold text-blue-600' : ''}>
                {i + 1}. {['정보 확인', '분석 대기', '조건 비교'][i]}
              </li>
            ))}
          </ol>
        </Card>
      )}

      {step === 'NO_PROFILE' && (
        <Alert
          type="info"
          title="학생 정보가 필요해요"
          message="학생 정보를 먼저 입력하면 맞는 장학금을 찾아 드려요."
        >
          <Link to="/profile" className="mt-3 inline-block">
            <Button>학생 정보 입력하기</Button>
          </Link>
        </Alert>
      )}

      {(step === 'FAILED' || step === 'ERROR') && (
        <Alert type="error" title="분석하지 못했어요" message={errorMessage} />
      )}

      {step === 'DONE' && (
        <>
          <div className="mb-6 grid grid-cols-3 gap-3">
            {['ELIGIBLE', 'NEEDS_REVIEW', 'INELIGIBLE'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                className={`rounded-2xl border bg-white p-4 text-center hover:bg-gray-50 ${
                  filter === status ? 'ring-2 ring-blue-500' : ''
                } ${ELIGIBILITY[status].card}`}
              >
                <p className="text-3xl font-bold text-gray-900">{counts[status] ?? 0}</p>
                <p className="mt-1 text-sm text-gray-600">{ELIGIBILITY[status].label}</p>
              </button>
            ))}
          </div>

          {analysis?.excludedCount > 0 && (
            <p className="mb-4 text-xs text-gray-500">
              전체 공고 {analysis.candidateCount}개 중 {analysis.excludedCount}개는 판정에서 뺐어요
              (
              {analysis.exclusions
                .map((e) => `${EXCLUSION_LABELS[e.reason] ?? e.reason} ${e.count}개`)
                .join(', ')}
              ).
            </p>
          )}

          <div role="tablist" aria-label="판정 결과" className="mb-4 flex flex-wrap gap-2">
            {FILTERS.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={filter === option.value}
                onClick={() => setFilter(option.value)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
                  filter === option.value
                    ? 'bg-blue-600 text-white'
                    : 'bg-white text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50'
                }`}
              >
                {option.label}
                {option.value !== 'ALL' && ` ${counts[option.value] ?? 0}`}
              </button>
            ))}
          </div>

          {visibleItems.length === 0 ? (
            <Card className="py-10 text-center text-sm text-gray-500">
              해당하는 장학금이 없어요.
            </Card>
          ) : (
            <div className="flex flex-col gap-4">
              {visibleItems.map((item) => (
                <ResultCard
                  key={item.scholarshipId}
                  item={item}
                  analysisId={analysis.analysisId}
                  onOpenDetail={setDetailId}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ScholarshipModal scholarshipId={detailId} onClose={() => setDetailId(null)} />
    </main>
  );
}

export default ResultsPage;
