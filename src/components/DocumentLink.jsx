import { useRef, useState } from 'react';
import { getAdminScholarshipDocument, getScholarshipDocument } from '../api';
import { getErrorMessage } from '../utils/format';

export default function DocumentLink({
  scholarshipId,
  documentId,
  fileName,
  fileType,
  admin = false, // 관리자 화면에서는 관리자 첨부 API(API-018)를 쓴다
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const openingRef = useRef(false);

  const handleOpen = async () => {
    if (openingRef.current) return;

    if (scholarshipId == null || documentId == null) {
      setError('첨부파일 정보가 없습니다.');
      return;
    }

    setError('');

    const tab = window.open('about:blank', '_blank');

    if (!tab) {
      setError('팝업 차단을 해제한 후 다시 시도해 주세요.');
      return;
    }

    tab.opener = null;
    tab.document.title = '첨부파일 불러오는 중';
    tab.document.body.textContent =
      '첨부파일을 불러오는 중입니다.';

    openingRef.current = true;
    setIsLoading(true);

    try {
      const fetchDocument = admin ? getAdminScholarshipDocument : getScholarshipDocument;
      const document = await fetchDocument(
        scholarshipId,
        documentId
      );

      if (!document?.downloadUrl) {
        throw new Error('다운로드 주소가 없습니다.');
      }

      const url = new URL(document.downloadUrl);

      if (!['https:', 'http:'].includes(url.protocol)) {
        throw new Error('올바르지 않은 다운로드 주소입니다.');
      }

      if (tab.closed) {
        throw new Error('새 창이 닫혔습니다. 다시 시도해 주세요.');
      }

      tab.location.replace(url.href);
    } catch (error) {
      if (!tab.closed) {
        tab.close();
      }

      const status = error?.response?.status;

      if (status === 404) {
        setError('원본 파일을 찾을 수 없습니다.');
      } else if (status === 503) {
        setError(
          '원본 파일을 지금 열 수 없습니다. 잠시 후 다시 시도해 주세요.'
        );
      } else {
        setError(
          getErrorMessage(
            error,
            error.message || '첨부파일을 열지 못했습니다.'
          )
        );
      }
    } finally {
      openingRef.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="mt-2">
      <button
        type="button"
        disabled={isLoading}
        onClick={handleOpen}
        className="inline-flex max-w-full items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-left text-sm font-medium text-blue-700 hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <span aria-hidden="true">📎</span>

        <span className="break-all">
          {isLoading
            ? '파일 불러오는 중...'
            : fileName || '원본 첨부파일 열기'}
        </span>

        {fileType && !isLoading && (
          <span className="shrink-0 text-xs text-gray-500">
            {fileType}
          </span>
        )}

        {!isLoading && (
          <span aria-hidden="true">↗</span>
        )}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}