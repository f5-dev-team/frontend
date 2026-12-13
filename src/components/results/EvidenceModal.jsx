import { useEffect, useState } from 'react';

import Modal from '../Modal';
import Alert from '../Alert';
import DocumentLink from '../DocumentLink';
import { Badge } from '../ui';

import ConditionBattery from './ConditionBattery';
import { FIELD_LABELS } from '../../utils/conditionFormat';

import { getEvidence } from '../../api';
import { getErrorMessage } from '../../utils/format';

import {
  ELIGIBILITY,
  REASON_TITLES,
  normalizeSourceUrl,
} from '../../utils/scholarship';

import {
  getConditionStatuses,
  getFulfillment,
} from '../../utils/recommendation';

const toArray = (value) =>
  Array.isArray(value) ? value : [];

const STATUS_STYLE = {
  MET: {
    label: '충족',
    icon: '✓',
    row: 'border-green-200 bg-green-50 text-green-800',
  },
  NOT_MET: {
    label: '미충족',
    icon: '!',
    row: 'border-orange-200 bg-orange-50 text-orange-800',
  },
  NEEDS_REVIEW: {
    label: '확인 필요',
    icon: '?',
    row: 'border-gray-200 bg-gray-50 text-gray-700',
  },
};

const getResultStatus = (condition) =>
  condition.reasonCode === 'CONDITION_NOT_MET'
    ? 'NOT_MET'
    : 'NEEDS_REVIEW';

const getId = (value) =>
  value == null ? null : String(value);

// 서버에서 반환한 조건을 우선 사용한다.
// 서버 배열에는 미충족 및 확인 필요 조건이 포함되므로
// 기존 전체 조건 목록을 함께 활용한다.
function mergeConditions(
  conditions,
  serverConditions,
  evidenceItems,
  required
) {
  const results = [];
  const usedIds = new Set();

  const add = (condition) => {
    const id = getId(condition.conditionId);

    if (id !== null && usedIds.has(id)) {
      return;
    }

    if (id !== null) {
      usedIds.add(id);
    }

    results.push(condition);
  };

  // 서버 배열의 표시 순서를 유지한다.
  serverConditions.forEach((condition) => {
    const id = getId(condition.conditionId);

    const existing =
      id === null
        ? null
        : conditions.find(
            (entry) =>
              getId(entry.conditionId) === id
          );

    const evidence =
      id === null
        ? null
        : evidenceItems.find(
            (entry) =>
              getId(entry.conditionId) === id
          );

    add({
      ...existing,
      ...condition,
      required,
      status: getResultStatus(condition),
      description:
        REASON_TITLES[condition.reasonCode] ||
        condition.expectedDescription ||
        existing?.description ||
        evidence?.quote ||
        '공고 원문에서 조건을 확인해 주세요.',
      sourceQuote: evidence?.quote,
      explanation:
        condition.message ||
        evidence?.explanation,
    });
  });

  // 서버 근거에 존재하는 나머지 조건을 추가한다.
  evidenceItems
    .filter((entry) => entry.required === required)
    .forEach((entry) => {
      const id = getId(entry.conditionId);

      const existing =
        id === null
          ? null
          : conditions.find(
              (condition) =>
                getId(condition.conditionId) === id
            );

      add({
        ...existing,
        conditionId: entry.conditionId,
        required,
        status:
          existing?.status || 'NEEDS_REVIEW',
        description:
          existing?.description ||
          entry.quote ||
          '공고 원문 확인 필요',
        sourceQuote: entry.quote,
        explanation: entry.explanation,
      });
    });

  // 기존 조건 중 아직 표시되지 않은 항목을 유지한다.
  conditions
    .filter((condition) =>
      required
        ? condition.required !== false
        : condition.required === false
    )
    .forEach(add);

  return results;
}

function ConditionStatusList({
  conditions,
  emptyMessage,
}) {
  if (conditions.length === 0) {
    return (
      <p className="rounded-lg bg-gray-50 px-3 py-3 text-sm text-gray-600">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {conditions.map((condition, index) => {
        const style =
          STATUS_STYLE[condition.status] ??
          STATUS_STYLE.NEEDS_REVIEW;

        const hasActualValue =
          condition.actualValue !== null &&
          condition.actualValue !== undefined &&
          typeof condition.actualValue !== 'object';

        const hasGap =
          typeof condition.gap === 'number' &&
          Number.isFinite(condition.gap) &&
          condition.gap > 0;

        const aiOpinion =
          typeof condition.aiOpinion === 'string'
            ? condition.aiOpinion
            : null;

        return (
          <li
            key={`${condition.conditionId ?? 'condition'}-${index}`}
            className={`flex gap-3 rounded-lg border px-3 py-2.5 text-sm ${style.row}`}
          >
            <span
              aria-hidden="true"
              className="mt-0.5 font-bold"
            >
              {style.icon}
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-medium opacity-75">
                {FIELD_LABELS[condition.field] ??
                  '지원 조건'}
                {' · '}
                {style.label}
              </p>

              <p className="break-words font-semibold">
                {condition.description ||
                  condition.sourceQuote ||
                  '세부 조건 확인 필요'}
              </p>

              {hasActualValue && (
                <p className="text-xs opacity-90">
                  현재 값:{' '}
                  {String(condition.actualValue)}
                  {condition.unit
                    ? ` ${condition.unit}`
                    : ''}
                </p>
              )}

              {hasGap && (
                <p className="text-xs font-semibold">
                  차이:{' '}
                  {Number(condition.gap.toFixed(4))}
                  {condition.unit
                    ? ` ${condition.unit}`
                    : ''}
                </p>
              )}

              {condition.explanation && (
                <p className="break-words text-xs leading-relaxed opacity-90">
                  {condition.explanation}
                </p>
              )}

              {aiOpinion && (
                <div className="mt-2 rounded-md bg-white/60 p-2">
                  <p className="mb-1 text-xs font-semibold">
                    AI 참고 의견
                  </p>

                  <p className="break-words text-xs leading-relaxed">
                    {aiOpinion}
                  </p>
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ConditionSections({
  requiredConditions,
  preferredConditions,
}) {
  return (
    <div className="space-y-4">
      <section>
        <h4 className="mb-2 text-sm font-bold text-gray-900">
          필수 자격조건
        </h4>

        <ConditionStatusList
          conditions={requiredConditions}
          emptyMessage="표시할 수 있는 필수조건 정보가 없습니다. 공고 원문을 확인해 주세요."
        />
      </section>

      <section>
        <h4 className="mb-1 text-sm font-bold text-gray-900">
          우대조건
        </h4>

        <p className="mb-2 text-xs text-gray-500">
          우대조건의 충족 여부는 필수 자격조건 판정에
          영향을 주지 않습니다.
        </p>

        <ConditionStatusList
          conditions={preferredConditions}
          emptyMessage="별도로 표시할 우대조건 정보가 없습니다."
        />
      </section>
    </div>
  );
}

// AI 의견: 이유는 문장으로, 근거는 원문 인용(quote)만 목록으로. 근거가 없으면 근거 칸을 숨긴다.
function hasAiOpinion(opinion) {
  if (typeof opinion === 'string') {
    return Boolean(opinion.trim());
  }

  if (!opinion || typeof opinion !== 'object') {
    return false;
  }

  const hasReason = [
    opinion.reason,
    opinion.summary,
    opinion.message,
  ].some(
    (value) => typeof value === 'string' && value.trim()
  );

  const hasQuote = toArray(opinion.evidence).some((entry) => {
    const quote =
      typeof entry === 'string' ? entry : entry?.quote;

    return typeof quote === 'string' && Boolean(quote.trim());
  });

  return hasReason || hasQuote;
}

function isGenericReviewMessage(message) {
  if (typeof message !== 'string') return false;

  return [
    '공고 원문에서 조건을 직접 확인해 주세요.',
    '공고 원문에서 조건을 확인해 주세요.',
    '공고의 자격조건을 확인해 주세요.',
  ].includes(message.trim());
}

function cleanReviewMessage(message, opinion) {
  if (!hasAiOpinion(opinion) || typeof message !== 'string') {
    return message;
  }

  const sentences = message.split(/(?<=[.!?])\s+/);
  const remaining = sentences.filter(
    (sentence) => !isGenericReviewMessage(sentence)
  );

  return remaining.length === sentences.length
    ? message
    : remaining.join(' ').trim();
}

function AiOpinion({ opinion }) {
  const reason = [opinion.reason, opinion.summary, opinion.message]
    .find((value) => typeof value === 'string' && value.trim());

  const quotes = toArray(opinion.evidence)
    .map((entry) => (typeof entry === 'string' ? entry : entry?.quote))
    .filter((quote) => typeof quote === 'string' && quote.trim());

  if (!reason && quotes.length === 0) return null;

  return (
    <div className="mt-2 rounded bg-white/70 p-2 text-xs">
      <p className="font-semibold">AI 의견</p>

      {reason && (
        <p className="mt-1 break-words">{reason}</p>
      )}

      {quotes.length > 0 && (
        <div className="mt-2">
          <p className="font-semibold">근거</p>
          <ul className="mt-1 list-disc space-y-1 pl-4">
            {quotes.map((quote, index) => (
              <li key={index} className="break-words">
                "{quote}"
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// API-008 판정 근거 조회
function ApiConditionGroup({ title, conditions, preferred, aiOpinions }) {
  return (
    <section className="space-y-2">
      <h4 className="text-sm font-bold text-gray-900">
        {title}
      </h4>

      {preferred && (
        <p className="text-xs text-gray-500">
          우대 조건은 필수 자격 판정에 영향을 주지 않습니다.
        </p>
      )}

      {conditions.length === 0 ? (
        <p className="rounded-lg bg-gray-50 px-3 py-3 text-sm text-gray-500">
          반환된 미충족·미확인 조건이 없습니다.
        </p>
      ) : (
        conditions.map((condition, index) => {
          const notMet =
            condition.reasonCode === 'CONDITION_NOT_MET';

          const opinion =
            aiOpinions?.[String(condition.conditionId)];

          const hasOpinion = hasAiOpinion(opinion);

          const displayMessage = cleanReviewMessage(condition.message, opinion);
          const showMessage =
            Boolean(displayMessage) &&
            displayMessage !== condition.expectedDescription;

          return (
            <div
              key={`${condition.conditionId ?? 'condition'}-${index}`}
              className={`rounded-lg border px-3 py-3 text-sm ${
                notMet
                  ? 'border-orange-200 bg-orange-50 text-orange-800'
                  : 'border-gray-200 bg-gray-50 text-gray-700'
              }`}
            >
              <p className="text-xs font-semibold">
                {notMet ? '미충족' : '확인 필요'}
                {' · '}
                {FIELD_LABELS[condition.field] ?? '지원 조건'}
              </p>

              <p className="mt-1 break-words font-semibold">
                {REASON_TITLES[condition.reasonCode] ||
                  condition.expectedDescription ||
                  condition.message ||
                  '세부 조건 확인 필요'}
              </p>

              {condition.actualValue != null && (
                <p className="mt-1 text-xs">
                  내 정보: {
                    typeof condition.actualValue === 'object'
                      ? JSON.stringify(condition.actualValue)
                      : String(condition.actualValue)
                  }
                </p>
              )}

              {condition.gap != null && (
                <p className="mt-1 text-xs">
                  부족량: {condition.gap} {condition.unit ?? ''}
                </p>
              )}

              {showMessage && (
                <p className="mt-1 text-xs">
                  {displayMessage}
                </p>
              )}

              {hasOpinion && typeof opinion === 'string' && (
                <p className="mt-2 text-xs">
                  AI 의견: {opinion}
                </p>
              )}

              {opinion && typeof opinion === 'object' && (
                <AiOpinion opinion={opinion} />
              )}
            </div>
          );
        })
      )}
    </section>
  );
}
function Evidence({
  analysisId,
  scholarshipId,
  conditions,
  detail,
}) {
  const [state, setState] = useState({
    data: null,
    error: '',
  });

  useEffect(() => {
    let ignore = false;

    setState({
      data: null,
      error: '',
    });

    getEvidence(analysisId, scholarshipId)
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

  const items = toArray(state.data?.items);
  const documents = toArray(state.data?.documents);

  const getOpinion = (conditionId) =>
    conditionId == null
      ? undefined
      : state.data?.aiOpinions?.[String(conditionId)];

  const cleanCondition = (condition) => ({
    ...condition,
    explanation: cleanReviewMessage(
      condition.explanation,
      getOpinion(condition.conditionId)
    ),
  });

  const requiredConditions = mergeConditions(
    conditions,
    toArray(state.data?.requiredConditions),
    items,
    true
  ).map(cleanCondition);

  const preferredConditions = mergeConditions(
    conditions,
    toArray(state.data?.preferredConditions),
    items,
    false
  ).map(cleanCondition);

  const sourceUrl = normalizeSourceUrl(
    state.data?.sourceUrl
  );

  return (
    <div className="space-y-5">
      {(state.data || detail) && (
        <ConditionSections
          requiredConditions={requiredConditions}
          preferredConditions={preferredConditions}
        />
      )}

      <section className="space-y-3 border-t border-gray-200 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-gray-900">
            판정 근거
          </h4>

          {sourceUrl && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-semibold text-blue-600 hover:underline"
            >
              공고 원문 확인 →
            </a>
          )}
        </div>

        {state.error && (
          <Alert
            type="error"
            message={state.error}
          />
        )}

        {!state.data && !state.error && (
          <p className="text-sm text-gray-500">
            판정 근거를 불러오는 중...
          </p>
        )}

        {state.data && (
          <>
            {Array.isArray(state.data.requiredConditions) &&
        Array.isArray(state.data.preferredConditions) ? (
        <div className="space-y-4">
          <ApiConditionGroup
            title="필수 조건"
            conditions={state.data.requiredConditions}
            aiOpinions={state.data.aiOpinions}
          />

          <ApiConditionGroup
            title="우대 조건"
            conditions={state.data.preferredConditions}
            preferred
            aiOpinions={state.data.aiOpinions}
          />
        </div>
      ) : (
        <Alert
          type="info"
          message="필수·우대 조건 구분 정보를 불러올 수 없습니다."
        />
      )}

      {state.data.evidenceStatus === 'PARTIAL' && (
              <Alert
                type="info"
                message="일부 판정 근거만 확인할 수 있습니다. 자세한 내용은 공고 원문을 확인해 주세요."
              />
            )}

      {state.data.evidenceStatus ===
              'UNAVAILABLE' && (
              <Alert
                type="info"
                message="판정 근거를 제공할 수 없습니다. 공고 원문을 확인해 주세요."
              />
            )}

            {state.data.message && (
              <p className="text-sm text-gray-600">
                {state.data.message}
              </p>
            )}

            {items.length === 0 ? (
              <div className="rounded-lg bg-gray-50 px-3 py-4 text-sm text-gray-600">
                현재 제공할 수 있는 판정 근거가 없습니다.
                자세한 지원 조건은 공고 원문에서 확인해 주세요.
              </div>
            ) : (
              items.map((item, index) => {
                const displayExplanation = cleanReviewMessage(
                  item.explanation,
                  getOpinion(item.conditionId)
                );
                const itemSourceUrl =
                  normalizeSourceUrl(item.sourceUrl) ||
                  sourceUrl;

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
                    <p className="mb-1 text-xs font-semibold text-gray-500">
                      {item.required === true
                        ? '필수조건'
                        : item.required === false
                          ? '우대조건'
                          : '기타 판정 근거'}
                    </p>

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

                    {displayExplanation && (
                      <p className="mt-2 text-xs leading-relaxed text-gray-600">
                        {displayExplanation}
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

                    {itemSourceUrl && itemSourceUrl !== sourceUrl && (
                      <a
                        href={itemSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline"
                      >
                        공고 원문 확인 →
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


          </>
        )}
      </section>
    </div>
  );
}

export default function EvidenceModal({
  item,
  detail,
  analysisId,
  onClose,
}) {
  const open = Boolean(item);

  const conditions = item
    ? getConditionStatuses(item, detail)
    : [];

  const fulfillment = item
    ? getFulfillment(item, detail)
    : null;

  const eligibility = item
    ? ELIGIBILITY[item.eligibilityStatus] ??
      ELIGIBILITY.NEEDS_REVIEW
    : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="판정 근거"
      size="2xl"
    >
      {item && (
        <div className="space-y-5">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant={eligibility.badge}>
                {eligibility.label}
              </Badge>
            </div>

            <h3 className="break-words text-lg font-bold text-gray-900">
              {item.title}
            </h3>

            <div className="mt-3">
              <ConditionBattery
                fulfillment={fulfillment}
              />
            </div>
          </div>

          <p className="rounded-lg bg-gray-50 px-3 py-2.5 text-xs leading-relaxed text-gray-600">
            AI 의견과 판정 결과는 참고용이며, 최종 판단은 공고 원문을 기준으로 확인해 주세요.
          </p>

          <Evidence
            key={`${analysisId}-${item.scholarshipId}`}
            analysisId={analysisId}
            scholarshipId={item.scholarshipId}
            conditions={conditions}
            detail={detail}
          />
        </div>
      )}
    </Modal>
  );
}
