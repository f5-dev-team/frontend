// 판정 근거 보기 모달 (API-008)
// 조건별 판정(통과 초록색 · 미충족 주황색 · 확인 필요 회색)과 공고 원문 근거를 함께 보여 준다.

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
  normalizeSourceUrl,
} from '../../utils/scholarship';

import {
  getConditionStatuses,
  getFulfillment,
} from '../../utils/recommendation';

const toArray = (value) =>
  Array.isArray(value) ? value : [];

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

const STATUS_STYLE = {
  MET: {
    label: '통과',
    icon: '✓',
    row: 'border-green-200 bg-green-50 text-green-800',
  },
  NOT_MET: {
    label: '미충족',
    icon: '✕',
    row: 'border-orange-200 bg-orange-50 text-orange-800',
  },
  NEEDS_REVIEW: {
    label: '확인 필요',
    icon: '?',
    row: 'border-gray-200 bg-gray-50 text-gray-700',
  },
};

// 조건별 판정 목록
function ConditionStatusList({ conditions }) {
  if (conditions.length === 0) {
    return (
      <p className="rounded-lg bg-gray-50 px-3 py-3 text-sm text-gray-600">
        공고에서 정리된 지원 조건이 없어요. 공고 원문을 확인해 주세요.
      </p>
    );
  }

  const order = { NOT_MET: 0, NEEDS_REVIEW: 1, MET: 2 };

  const sorted = [...conditions].sort(
    (a, b) =>
      (a.required === false) - (b.required === false) ||
      order[a.status] - order[b.status]
  );

  return (
    <ul className="space-y-2">
      {sorted.map((condition, index) => {
        const style = STATUS_STYLE[condition.status];

        return (
          <li
            key={condition.conditionId ?? index}
            className={`flex gap-3 rounded-lg border px-3 py-2.5 text-sm ${style.row}`}
          >
            <span
              aria-hidden="true"
              className="mt-0.5 font-bold"
            >
              {style.icon}
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium opacity-75">
                {FIELD_LABELS[condition.field] ?? '지원 조건'}
                {' · '}
                {style.label}
                {condition.required === false && ' · 우대'}
              </p>

              <p className="break-words font-semibold">
                {condition.description ||
                  condition.sourceQuote ||
                  '세부 조건 확인 필요'}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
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

              <ConditionBattery fulfillment={fulfillment} />
            </div>

            <h3 className="break-words text-lg font-bold text-gray-900">
              {item.title}
            </h3>
          </div>

          <section>
            <h4 className="mb-2 text-sm font-bold text-gray-900">
              조건별 판정
            </h4>

            {detail ? (
              <ConditionStatusList conditions={conditions} />
            ) : (
              <p className="text-sm text-gray-500">
                조건을 불러오는 중...
              </p>
            )}
          </section>

          <section className="border-t border-gray-200 pt-4">
            <Evidence
              analysisId={analysisId}
              scholarshipId={item.scholarshipId}
            />
          </section>
        </div>
      )}
    </Modal>
  );
}
