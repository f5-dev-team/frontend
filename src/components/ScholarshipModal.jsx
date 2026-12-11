import { useEffect, useState } from 'react';

import Modal from './Modal';
import { Badge } from './ui';
import DocumentLink from './DocumentLink';

import { getScholarship } from '../api';

import {
  formatDateTime,
  getErrorMessage,
} from '../utils/format';

import {
  ELIGIBILITY,
  getDday,
  normalizeSourceUrl,
} from '../utils/scholarship';

import { getConditionStatuses } from '../utils/recommendation';

// 추천 결과가 함께 오면 조건마다 판정 색을 입힌다.
const CONDITION_TONE = {
  MET: {
    icon: '✓',
    className: 'border-green-200 bg-green-50 text-green-800',
  },
  NOT_MET: {
    icon: '✕',
    className: 'border-orange-200 bg-orange-50 text-orange-800',
  },
  NEEDS_REVIEW: {
    icon: '?',
    className: 'border-gray-200 bg-gray-50 text-gray-700',
  },
};

// 장학금 공고 상세 (API-009)
export default function ScholarshipModal({
  scholarshipId,
  item = null,
  noticeOnly = false,
  onClose,
}) {
  const [state, setState] = useState({
    id: null,
    data: null,
    error: '',
  });

  useEffect(() => {
    if (!scholarshipId) {
      return undefined;
    }

    let ignore = false;

    getScholarship(scholarshipId)
      .then((data) => {
        if (!ignore) {
          setState({
            id: scholarshipId,
            data,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (!ignore) {
          setState({
            id: scholarshipId,
            data: null,
            error: getErrorMessage(error),
          });
        }
      });

    return () => {
      ignore = true;
    };
  }, [scholarshipId]);

  const isLoaded =
    state.id === scholarshipId;

  const scholarship =
    isLoaded ? state.data : null;

  const dday = getDday(
    scholarship?.applicationEndAt
  );

  // sourceUrl 앞뒤 꺾쇠 제거
  const sourceUrl = normalizeSourceUrl(
    scholarship?.sourceUrl ?? item?.sourceUrl
  );

  const requirements = !noticeOnly && item && scholarship
    ? getConditionStatuses(item, scholarship)
    : Array.isArray(scholarship?.requirements)
      ? scholarship.requirements
      : [];

  const eligibility = !noticeOnly && item
    ? ELIGIBILITY[item.eligibilityStatus] ??
      ELIGIBILITY.NEEDS_REVIEW
    : null;

  // 첨부파일 목록
  const documents = Array.isArray(
    scholarship?.documents
  )
    ? scholarship.documents
    : [];

  return (
    <Modal
      open={Boolean(scholarshipId)}
      onClose={onClose}
      title="장학금 공고"
      size="xl"
    >
      {!isLoaded && (
        <p className="text-sm text-gray-500">
          불러오는 중...
        </p>
      )}

      {isLoaded && state.error && (
        <p className="text-sm text-red-600">
          {state.error}
        </p>
      )}

      {scholarship && (
        <div className="space-y-4 text-sm text-gray-700">
          <div>
            {eligibility && (
              <Badge
                variant={eligibility.badge}
                className="mb-2"
              >
                내 판정: {eligibility.label}
              </Badge>
            )}

            <h3 className="text-lg font-bold text-gray-900">
              {scholarship.title}
            </h3>

            <p className="mt-1 text-gray-500">
              {scholarship.organization ??
                '기관 정보 없음'}
            </p>
          </div>

          <dl className="grid grid-cols-[88px_1fr] gap-y-2">
  <dt className="font-semibold text-gray-500">
    게시일
  </dt>
  <dd>
    {(scholarship.publishedDate ?? item?.publishedDate)
      ?.replace(/-/g, '.') ?? '확인 필요'}
  </dd>
            {!noticeOnly && (
              <>
            <dt className="font-semibold text-gray-500">
              신청 기간
            </dt>

            <dd>
              {scholarship.applicationPeriodText ??
                `${formatDateTime(
                  scholarship.applicationStartAt
                )} ~ ${formatDateTime(
                  scholarship.applicationEndAt
                )}`}

              {dday && (
                <Badge
                  variant="warning"
                  className="ml-2"
                >
                  {dday}
                </Badge>
              )}
            </dd>

              </>
            )}

            {scholarship.description && (
              <>
                <dt className="font-semibold text-gray-500">
                  설명
                </dt>

                <dd className="whitespace-pre-wrap break-words">
                  {scholarship.description}
                </dd>
              </>
            )}
          </dl>

          {!noticeOnly && (
          <div>
            <p className="mb-2 font-semibold text-gray-900">
              지원 조건
            </p>

            {requirements.length > 0 && item ? (
              <ul className="space-y-2">
                {requirements.map(
                  (condition, index) => {
                    const tone =
                      CONDITION_TONE[condition.status];

                    return (
                      <li
                        key={
                          condition.conditionId ??
                          index
                        }
                        className={`flex gap-2 rounded-lg border px-3 py-2 ${tone.className}`}
                      >
                        <span
                          aria-hidden="true"
                          className="font-bold"
                        >
                          {tone.icon}
                        </span>

                        <span className="min-w-0 break-words">
                          {condition.description ??
                            '세부 조건 확인 필요'}

                          {condition.required === false && (
                            <span className="ml-1 opacity-60">
                              (우대)
                            </span>
                          )}
                        </span>
                      </li>
                    );
                  }
                )}
              </ul>
            ) : requirements.length > 0 ? (
              <ul className="list-inside list-disc space-y-1">
                {requirements.map(
                  (condition, index) => (
                    <li
                      key={
                        condition.conditionId ??
                        index
                      }
                    >
                      {condition.description ??
                        '세부 조건 확인 필요'}

                      {condition.required === false && (
                        <span className="ml-1 text-gray-400">
                          (우대)
                        </span>
                      )}
                    </li>
                  )
                )}
              </ul>
            ) : (
              <p className="rounded-lg bg-gray-50 p-3 text-gray-600">
                세부 지원 조건은 공고 원문에서
                확인해 주세요.
              </p>
            )}
          </div>

          )}

          {/* 첨부파일 */}
          <div className="border-t border-gray-200 pt-4">
            <p className="mb-2 font-semibold text-gray-900">
              첨부파일
            </p>

            {documents.length > 0 ? (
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
            ) : (
              <p className="rounded-lg bg-gray-50 p-3 text-gray-500">
                제공된 첨부파일이 없습니다.
              </p>
            )}
          </div>

          {/* 공고 원문 */}
          <div className="border-t border-gray-200 pt-4">
            {sourceUrl ? (
              <a
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block font-semibold text-blue-600 hover:underline"
              >
                원문 공고 보기 ↗
              </a>
            ) : (
              <p className="text-sm text-gray-500">
                원문 공고 링크가 제공되지 않았습니다.
              </p>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}