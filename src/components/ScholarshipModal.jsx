import { useEffect, useState } from 'react';
import Modal from './Modal';
import { Badge } from './ui';
import DocumentLink from './DocumentLink';
import { getScholarship } from '../api';
import { formatDateTime, getErrorMessage } from '../utils/format';
import { getDday } from '../utils/scholarship';

// 장학금 공고 상세 (API-009). scholarshipId가 있으면 열립니다.
export default function ScholarshipModal({ scholarshipId, onClose }) {
  const [state, setState] = useState({ id: null, data: null, error: '' });

  useEffect(() => {
    if (!scholarshipId) return undefined;
    let ignore = false;
    getScholarship(scholarshipId)
      .then((data) => !ignore && setState({ id: scholarshipId, data, error: '' }))
      .catch(
        (error) =>
          !ignore && setState({ id: scholarshipId, data: null, error: getErrorMessage(error) }),
      );
    return () => {
      ignore = true;
    };
  }, [scholarshipId]);

  const isLoaded = state.id === scholarshipId;
  const scholarship = isLoaded ? state.data : null;
  const dday = getDday(scholarship?.applicationEndAt);

  return (
    <Modal open={Boolean(scholarshipId)} onClose={onClose} title="장학금 공고" size="xl">
      {!isLoaded && <p className="text-sm text-gray-500">불러오는 중...</p>}
      {isLoaded && state.error && <p className="text-sm text-red-600">{state.error}</p>}
      {scholarship && (
        <div className="space-y-4 text-sm text-gray-700">
          <div>
            <h3 className="text-lg font-bold text-gray-900">{scholarship.title}</h3>
            <p className="mt-1 text-gray-500">{scholarship.organization ?? '기관 정보 없음'}</p>
          </div>

          <dl className="grid grid-cols-[88px_1fr] gap-y-2">
            <dt className="font-semibold text-gray-500">신청 기간</dt>
            <dd>
              {scholarship.applicationPeriodText ??
                `${formatDateTime(scholarship.applicationStartAt)} ~ ${formatDateTime(scholarship.applicationEndAt)}`}
              {dday && (
                <Badge variant="warning" className="ml-2">
                  {dday}
                </Badge>
              )}
            </dd>
            {scholarship.description && (
              <>
                <dt className="font-semibold text-gray-500">설명</dt>
                <dd>{scholarship.description}</dd>
              </>
            )}
          </dl>

          {scholarship.requirements?.length > 0 && (
            <div>
              <p className="mb-2 font-semibold text-gray-900">지원 조건</p>
              <ul className="list-inside list-disc space-y-1">
                {scholarship.requirements.map((condition) => (
                  <li key={condition.conditionId}>
                    {condition.description}
                    {!condition.required && <span className="ml-1 text-gray-400">(우대)</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {scholarship.documents?.length > 0 && (
            <div>
              <p className="mb-1 font-semibold text-gray-900">첨부 원본</p>
              <div className="flex flex-col">
                {scholarship.documents.map((doc) => (
                  <DocumentLink
                    key={doc.documentId}
                    scholarshipId={scholarship.scholarshipId}
                    document={doc}
                  />
                ))}
              </div>
            </div>
          )}

          <a
            href={scholarship.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-block font-semibold text-blue-600 hover:underline"
          >
            원문 공고 보기 ↗
          </a>
        </div>
      )}
    </Modal>
  );
}
