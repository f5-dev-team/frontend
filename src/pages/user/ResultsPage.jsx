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
  useRef,
  useState,
} from 'react';

import { Link } from 'react-router-dom';

import Card from '../../components/Card';
import Alert from '../../components/Alert';
import ScholarshipModal from '../../components/ScholarshipModal';
import DocumentLink from '../../components/DocumentLink';

import {
  Badge,
  Button,
} from '../../components/ui';

import {
  getAnalysis,
  getEvidence,
  getRecommendations,
  getStudentProfile,
  requestAnalysis,
} from '../../api';

import useAuthStore from '../../store/useAuthStore';

import {
  requestNotificationRefresh,
} from '../../hooks/useNotifications';

import {
  formatDate,
  getErrorMessage,
} from '../../utils/format';

import {
  ELIGIBILITY,
  EXCLUSION_LABELS,
  PERIOD,
  getDday,
  getReasonMessage,
  normalizeSourceUrl,
} from '../../utils/scholarship';

const POLL_MS = 700;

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

// API 필드의 화면 표시명
const FIELD_LABELS = {
  department: '학과',
  departmentCode: '학과',
  grade: '학년',
  enrollmentStatus: '학적 상태',
  cumulativeGpa: '전체 학점',
  previousSemesterGpa: '직전 학기 학점',
  incomeBracket: '소득구간',
  incomeAssessment: '소득구간',
  specialEligibility: '특수 자격조건',
  volunteerHours: '봉사시간',
  volunteerMinutes: '봉사시간',
  birthDate: '생년월일',
  age: '나이',
  residence: '주소지',
  residenceAddress: '주소지',
  gender: '성별',
  other: '기타 지원 조건',
};

// API 코드의 화면 표시명
const VALUE_LABELS = {
  ENROLLED: '재학',
  ON_LEAVE: '휴학',
  GRADUATED: '졸업',
  MALE: '남성',
  FEMALE: '여성',
  OTHER: '기타',
  BASIC_LIVELIHOOD: '기초생활수급자',
  NEAR_POOR: '차상위계층',
  NONE: '해당 없음',
  UNKNOWN: '모름',
  REGISTERED: '주민등록 되어 있음',
  NOT_REGISTERED: '주민등록 되어 있지 않음',
  CALCULATED: '산정 완료',
  NOT_CALCULATED: '미산정',
};

// 숫자 표시 정리
const formatNumber = (value) =>
  Number.isFinite(value)
    ? String(Number(value.toFixed(2)))
    : String(value);

// 분 단위 데이터를 시간 단위로 표시
const formatMinutes = (minutes) => {
  const value = Number(minutes);

  if (!Number.isFinite(value)) {
    return String(minutes);
  }

  return `${formatNumber(value / 60)}시간`;
};

// 서버 값을 사용자에게 읽기 쉬운 형태로 표시
const formatValue = (value, unit, field) => {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return '정보 없음';
  }

  if (Array.isArray(value)) {
    return value
      .map((item) =>
        formatValue(item, null, field)
      )
      .join(', ');
  }

  if (typeof value === 'object') {
    return '상세 확인 필요';
  }

  if (
    field === 'volunteerMinutes' &&
    typeof value === 'number'
  ) {
    return formatMinutes(value);
  }

  if (
    typeof value === 'string' &&
    VALUE_LABELS[value]
  ) {
    return VALUE_LABELS[value];
  }

  if (typeof value === 'number') {
    return `${formatNumber(value)}${unit ?? ''}`;
  }

  return unit
    ? `${value}${unit}`
    : String(value);
};

// 조건 부족 수치 표시
const formatGap = (condition) => {
  if (
    typeof condition.gap !== 'number' ||
    !Number.isFinite(condition.gap) ||
    condition.gap <= 0
  ) {
    return null;
  }

  if (
    condition.field === 'volunteerMinutes'
  ) {
    return formatMinutes(condition.gap);
  }

  return `${formatNumber(
    condition.gap
  )}${condition.unit ?? ''}`;
};

// 추천 결과 전체 페이지 조회
async function loadAllRecommendations(
  analysisId,
  isCurrent
) {
  const pageSize = 100;

  const firstPage = await getRecommendations(
    analysisId,
    {
      page: 0,
      size: pageSize,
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
          }
        );

      allItems.push(
        ...toArray(result.items)
      );
    }
  }

  return allItems;
}

// 판정 조건 표시
function ConditionRow({
  condition,
  tone,
}) {
  const reasonCode =
    condition.reasonCode;

  const message =
    getReasonMessage(condition);

  const gap = formatGap(condition);

  const missingProfile =
    reasonCode === 'PROFILE_VALUE_MISSING';

  const unmetCondition =
    reasonCode === 'CONDITION_NOT_MET';

  const requiresNoticeReview =
    [
      'UNSUPPORTED_RULE',
      'REQUIREMENTS_INCOMPLETE',
      'AMBIGUOUS_CONDITION',
    ].includes(reasonCode);

  const fieldLabel =
    FIELD_LABELS[condition.field];

  return (
    <li
      className={`rounded-lg border px-3 py-3 text-sm ${tone}`}
    >
      {fieldLabel && (
        <p className="mb-1 text-xs font-medium opacity-75">
          {fieldLabel}
        </p>
      )}

      <p className="font-semibold">
        {condition.expectedDescription ||
          '지원 자격조건 확인 필요'}
      </p>

      {!requiresNoticeReview && (
        <p className="mt-1 text-xs opacity-80">
          내 정보:{' '}
          {formatValue(
            condition.actualValue,
            condition.unit,
            condition.field
          )}

          {unmetCondition &&
            gap &&
            ` · ${gap} 차이`}
        </p>
      )}

      {message && (
        <p className="mt-2 text-xs leading-relaxed">
          {message}
        </p>
      )}

      {/* 학생 정보 부족인 경우에만 수정 안내 */}
      {missingProfile && (
        <Link
          to="/profile"
          className="mt-2 inline-block text-xs font-semibold text-blue-700 hover:underline"
        >
          학생 정보 추가 입력하기 →
        </Link>
      )}
    </li>
  );
}

// 판정 근거 (API-008)
function Evidence({
  analysisId,
  scholarshipId,
}) {
  const [state, setState] = useState({
    data: null,
    error: '',
  });

  useEffect(() => {
    let ignore = false;

    getEvidence(
      analysisId,
      scholarshipId
    )
      .then((data) => {
        if (!ignore) {
          setState({
            data,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (!ignore) {
          setState({
            data: null,
            error: getErrorMessage(error),
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [analysisId, scholarshipId]);

  if (state.error) {
    return (
      <Alert
        type="error"
        message={state.error}
      />
    );
  }

  if (!state.data) {
    return (
      <p className="text-sm text-gray-500">
        근거를 불러오는 중...
      </p>
    );
  }

  const items = toArray(
    state.data.items
  );

  const documents = toArray(
    state.data.documents
  );

  const sourceUrl =
    normalizeSourceUrl(
      state.data.sourceUrl
    );

  return (
    <div className="space-y-3">
      <h4 className="text-sm font-bold text-gray-900">
        판정 근거
      </h4>

      {state.data.evidenceStatus ===
        'PARTIAL' && (
        <Alert
          type="info"
          message="일부 판정 근거만 확인할 수 있습니다. 자세한 내용은 공고 원문을 확인해 주세요."
        />
      )}

      {items.length === 0 ? (
        <div className="rounded-lg bg-gray-50 px-3 py-4 text-sm text-gray-600">
          현재 제공할 수 있는 판정 근거가
          없습니다. 자세한 지원 조건은
          공고 원문에서 확인해 주세요.
        </div>
      ) : (
        items.map((item, index) => {
          const itemSourceUrl =
            normalizeSourceUrl(
              item.sourceUrl
            ) || sourceUrl;

          const document =
            item.documentId != null
              ? documents.find(
                  (entry) =>
                    String(entry.documentId) ===
                    String(item.documentId)
                )
              : null;

          const locationText = [
            item.section,
            item.page != null
              ? `${item.page}쪽`
              : null,
          ]
            .filter(Boolean)
            .join(' · ');

          return (
            <blockquote
              key={`${item.conditionId ?? 'evidence'}-${index}`}
              className="rounded-lg bg-gray-50 px-3 py-3 text-sm"
            >
              {item.quote && (
                <p className="whitespace-pre-wrap break-words text-gray-800">
                  “{item.quote}”
                </p>
              )}

              {locationText && (
                <p className="mt-2 text-xs text-gray-500">
                  {locationText}
                </p>
              )}

              {item.explanation && (
                <p className="mt-2 text-xs leading-relaxed text-gray-600">
                  {item.explanation}
                </p>
              )}

              {item.documentId != null && (
                <DocumentLink
                  scholarshipId={scholarshipId}
                  documentId={item.documentId}
                  fileName={
                    document?.fileName ||
                    '판정 근거 첨부파일 열기'
                  }
                  fileType={document?.fileType}
                />
              )}

              {itemSourceUrl && (
                <a
                  href={itemSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline"
                >
                  공고 원문 확인 ↗
                </a>
              )}
            </blockquote>
          );
        })
      )}

      {documents.length > 0 && (
        <div className="border-t border-gray-200 pt-3">
          <h5 className="mb-2 text-sm font-semibold text-gray-900">
            판정 근거 관련 첨부파일
          </h5>

          <div className="space-y-2">
            {documents.map((document, index) => (
              <DocumentLink
                key={document.documentId ?? index}
                scholarshipId={scholarshipId}
                documentId={document.documentId}
                fileName={document.fileName}
                fileType={document.fileType}
              />
            ))}
          </div>
        </div>
      )}

      {items.length === 0 &&
        sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-sm font-semibold text-blue-600 hover:underline"
          >
            공고 원문 확인 ↗
          </a>
        )}
    </div>
  );
}
// 장학금 추천 결과 카드
function ResultCard({
  item,
  analysisId,
  onOpenDetail,
}) {
  const [showEvidence, setShowEvidence] =
    useState(false);

  const eligibility =
    ELIGIBILITY[item.eligibilityStatus] ??
    ELIGIBILITY.NEEDS_REVIEW;

  const period =
    PERIOD[item.applicationPeriodStatus] ??
    PERIOD.UNKNOWN;

  const dday =
    item.applicationPeriodStatus === 'OPEN'
      ? getDday(item.applicationEndAt)
      : null;

  const unmetConditions =
    toArray(item.unmetConditions);

  const unresolvedConditions =
    toArray(item.unresolvedConditions);

  const reasons =
    toArray(item.reasons);

  const sourceUrl =
    normalizeSourceUrl(item.sourceUrl);

  const isEligible =
    item.eligibilityStatus === 'ELIGIBLE';

  const hasConditions =
    unmetConditions.length > 0 ||
    unresolvedConditions.length > 0;

  return (
    <Card
      padding="small"
      className={`!border-2 ${eligibility.card}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">

          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant={eligibility.badge}>
              {eligibility.label}
            </Badge>

            <Badge variant={period.badge}>
              {period.label}
            </Badge>

            {dday && (
              <Badge variant="warning">
                {dday}
              </Badge>
            )}
          </div>

          <h3 className="break-words text-lg font-bold text-gray-900">
            {item.title}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            마감{' '}
            {formatDate(
              item.applicationEndAt
            )}

            {item.applicationPeriodMessage &&
              ` · ${item.applicationPeriodMessage}`}
          </p>
        </div>
      </div>

      {isEligible ? (
        <p className="mt-3 text-sm font-medium text-blue-700">
          ✓{' '}
          {reasons[0] ||
            '모든 필수 지원 조건을 충족했습니다.'}
        </p>
      ) : hasConditions ? (
        <ul className="mt-3 space-y-2">

          {unmetConditions.map(
            (condition, index) => (
              <ConditionRow
                key={`unmet-${condition.conditionId ?? index}-${index}`}
                condition={condition}
                tone="border-orange-200 bg-orange-50 text-orange-800"
              />
            )
          )}

          {unresolvedConditions.map(
            (condition, index) => (
              <ConditionRow
                key={`unresolved-${condition.conditionId ?? index}-${index}`}
                condition={condition}
                tone="border-gray-200 bg-gray-50 text-gray-700"
              />
            )
          )}
        </ul>
      ) : (
        <div className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">
          {reasons.length > 0
            ? reasons.join(' · ')
            : '자세한 지원 자격조건은 공고 원문에서 확인해 주세요.'}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          className="!min-h-[38px] !py-1.5"
          onClick={() =>
            setShowEvidence(
              (previous) => !previous
            )
          }
        >
          {showEvidence
            ? '근거 닫기'
            : '판정 근거 보기'}
        </Button>

        <Button
          variant="ghost"
          className="!min-h-[38px] !py-1.5"
          onClick={() =>
            onOpenDetail(
              item.scholarshipId
            )
          }
        >
          공고 상세
        </Button>

        {sourceUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 text-sm font-semibold text-blue-600 hover:underline"
          >
            공고 원문 ↗
          </a>
        )}
      </div>

      {showEvidence && (
        <div className="mt-4 border-t border-gray-200 pt-4">
          <Evidence
            analysisId={analysisId}
            scholarshipId={
              item.scholarshipId
            }
          />
        </div>
      )}
    </Card>
  );
}

// 추천 결과가 없을 때 안내
function EmptyResults({
  analysis,
  filter,
  totalItems,
}) {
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
  // PROFILE | QUEUED | RUNNING
  // NO_PROFILE | FAILED | ERROR | DONE

  const [step, setStep] =
    useState('PROFILE');

  const [errorMessage, setErrorMessage] =
    useState('');

  const [analysis, setAnalysis] =
    useState(null);

  const [items, setItems] =
    useState([]);

  const [filter, setFilter] =
    useState('ALL');

  const [detailId, setDetailId] =
    useState(null);

  const userId = useAuthStore(
    (state) => state.userId
  );

  const accessToken = useAuthStore(
    (state) => state.accessToken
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

    runAnalysis();

    return () => {
      runRef.current += 1;
    };
  }, [runAnalysis]);

  // 판정 상태별 개수
  const counts = items.reduce(
    (acc, item) => {
      const status =
        ELIGIBILITY[
          item.eligibilityStatus
        ]
          ? item.eligibilityStatus
          : 'NEEDS_REVIEW';

      acc[status] =
        (acc[status] ?? 0) + 1;

      return acc;
    },
    {}
  );

  // 선택한 필터에 해당하는 결과
  const visibleItems =
    filter === 'ALL'
      ? items
      : items.filter((item) => {
          const status =
            ELIGIBILITY[
              item.eligibilityStatus
            ]
              ? item.eligibilityStatus
              : 'NEEDS_REVIEW';

          return status === filter;
        });

  const exclusions = toArray(
    analysis?.exclusions
  );

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">

      {/* 상단 제목 및 버튼 */}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            장학금 추천 결과
          </h1>

          <p className="mt-1 text-sm text-gray-600">
            내 학생 정보로 지원 자격을
            판정한 결과예요.
          </p>
        </div>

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
      </div>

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
                  {counts[status] ?? 0}
                </p>

                <p className="mt-1 text-sm text-gray-600">
                  {ELIGIBILITY[status].label}
                </p>
              </button>
            ))}
          </div>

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

          {/* 판정 결과 필터 */}
          <div
            role="tablist"
            aria-label="판정 결과"
            className="mb-4 flex flex-wrap gap-2"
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
                  ` ${counts[option.value] ?? 0}`}
              </button>
            ))}
          </div>

          {/* 추천 결과 목록 */}
          {visibleItems.length === 0 ? (
            <EmptyResults
              analysis={analysis}
              filter={filter}
              totalItems={items.length}
            />
          ) : (
            <div className="flex flex-col gap-4">
              {visibleItems.map(
                (item) => (
                  <ResultCard
                    key={`${analysis.analysisId}-${item.scholarshipId}`}
                    item={item}
                    analysisId={
                      analysis.analysisId
                    }
                    onOpenDetail={
                      setDetailId
                    }
                  />
                )
              )}
            </div>
          )}
        </>
      )}

      {/* 공고 상세 모달 */}
      <ScholarshipModal
        scholarshipId={detailId}
        onClose={() =>
          setDetailId(null)
        }
      />
    </main>
  );
}

export default ResultsPage;