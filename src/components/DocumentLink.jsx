import { useState } from 'react';
import { getAdminScholarshipDocument, getScholarshipDocument } from '../api';

const ERROR_MESSAGES = {
  404: '원본 파일을 찾을 수 없습니다.',
  503: '원본 파일을 지금 열 수 없습니다. 잠시 후 다시 시도해 주세요.',
};

// 공고 첨부 원본 열기 (API-010 / 관리자 API-018)
// - 누를 때마다 서버에서 임시 downloadUrl을 새로 받는다 (기본 5분 뒤 만료되므로 재발급 = 재호출)
// - 팝업 차단을 피하려고 클릭하는 순간 새 탭을 먼저 열고, 주소를 받은 뒤 그 탭으로 이동한다
// - downloadUrl에는 서명이 들어 있어 Bearer 토큰을 붙이지 않는다
export default function DocumentLink({ scholarshipId, documentId, document, admin = false }) {
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState('');
  const id = document?.documentId ?? documentId;
  const label = document ? `${document.fileName}${document.fileType ? ` (${document.fileType})` : ''}` : '첨부 원본';

  const open = async () => {
    setError('');
    setIsOpening(true);
    const tab = window.open('', '_blank');
    try {
      const fetchDocument = admin ? getAdminScholarshipDocument : getScholarshipDocument;
      const { downloadUrl } = await fetchDocument(scholarshipId, id);
      if (tab) {
        tab.opener = null;
        tab.location.href = downloadUrl;
      } else {
        window.location.assign(downloadUrl);
      }
    } catch (requestError) {
      tab?.close();
      setError(
        ERROR_MESSAGES[requestError?.response?.status] ??
          '원본 파일을 열지 못했습니다. 잠시 후 다시 시도해 주세요.',
      );
    } finally {
      setIsOpening(false);
    }
  };

  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        onClick={open}
        disabled={isOpening}
        className="mt-1 text-left text-xs font-semibold text-blue-600 hover:underline disabled:opacity-60"
      >
        📎 {isOpening ? '여는 중...' : `${label} 열기`}
      </button>
      {error && (
        <span role="alert" className="text-xs text-red-600">
          {error}
        </span>
      )}
    </span>
  );
}
