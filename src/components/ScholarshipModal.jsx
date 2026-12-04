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
  getDday,
  normalizeSourceUrl,
} from '../utils/scholarship';

// 장학금 공고 상세 (API-009)
export default function ScholarshipModal({
  scholarshipId,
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
    scholarship?.sourceUrl
  );

  const requirements = Array.isArray(
    scholarship?.requirements
  )
    ? scholarship.requirements
    : [];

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

          <div>
            <p className="mb-2 font-semibold text-gray-900">
              지원 조건
            </p>

            {requirements.length > 0 ? (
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