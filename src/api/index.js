import api from './axiosInstance';

// 서버가 sourceUrl을 '<https://...>'처럼 꺾쇠로 감싸 보낼 때가 있어 앞뒤 < >를 뗀다.
// (관리자 화면 등 normalizeSourceUrl을 거치지 않는 곳도 안전하게)
const cleanUrl = (url) =>
  typeof url === 'string' ? url.trim().replace(/^<+\s*/, '').replace(/\s*>+$/, '') : url;

const cleanSourceUrls = (value) => {
  if (Array.isArray(value)) return value.map(cleanSourceUrls);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      key === 'sourceUrl' || key === 'downloadUrl' ? cleanUrl(item) : cleanSourceUrls(item),
    ]),
  );
};

// API 성공 응답에서 data 추출
const unwrap = (response) => cleanSourceUrls(response.data.data);

// 사용자 API

// 회원가입
export const registerUser = (body) =>
  api.post('/users', body).then(unwrap);

// 이메일 중복 확인
export const checkEmailAvailability = (email) =>
  api.get('/users/email-availability', {
    params: { email },
  }).then(unwrap);

// 로그인
export const login = (body) =>
  api.post('/sessions', body).then(unwrap);

// 학생 정보 조회
export const getStudentProfile = () =>
  api.get('/users/me/student-profile').then(unwrap);

// 학생 정보 저장
export const saveStudentProfile = (body) =>
  api.put('/users/me/student-profile', body).then(unwrap);

// 장학금 분석 요청
export const requestAnalysis = (profileVersion) =>
  api.post('/analyses', { profileVersion }).then(unwrap);

// 분석 상태 조회
export const getAnalysis = (analysisId) =>
  api.get(`/analyses/${analysisId}`).then(unwrap);

// 추천 결과 조회
export const getRecommendations = (analysisId, params) =>
  api.get(`/analyses/${analysisId}/recommendations`, {
    params,
  }).then(unwrap);

// 판정 근거 조회
export const getEvidence = (analysisId, scholarshipId) =>
  api.get(
    `/analyses/${analysisId}/recommendations/${scholarshipId}/evidence`
  ).then(unwrap);

// 장학금 상세 조회
export const getScholarship = (scholarshipId) =>
  api.get(`/scholarships/${scholarshipId}`).then(unwrap);

// 장학금 첨부파일 조회
export const getScholarshipDocument = (scholarshipId, documentId) =>
  api.get(
    `/scholarships/${scholarshipId}/documents/${documentId}`
  ).then(unwrap);

// 알림 조회
export const getNotifications = (params) =>
  api.get('/users/me/notifications', {
    params,
  }).then(unwrap);


// 관리자 API

// 관리자 로그인
export const adminLogin = (body) =>
  api.post('/admin/sessions', body).then(unwrap);

// 관리자 장학금 목록 조회
export const getAdminScholarships = (params) =>
  api.get('/admin/scholarships', {
    params,
  }).then(unwrap);

// 관리자 장학금 상세 조회
export const getAdminScholarship = (scholarshipId) =>
  api.get(`/admin/scholarships/${scholarshipId}`).then(unwrap);

// 관리자 장학금 수정
export const updateAdminScholarship = (scholarshipId, body) =>
  api.patch(
    `/admin/scholarships/${scholarshipId}`,
    body
  ).then(unwrap);

// 크롤링 실행 목록 조회
export const getCrawlRuns = (params) =>
  api.get('/admin/crawl-runs', {
    params,
  }).then(unwrap);

// 크롤링 실행 상세 조회
export const getCrawlRun = (crawlRunId) =>
  api.get(`/admin/crawl-runs/${crawlRunId}`).then(unwrap);

// 관리자 장학금 첨부파일 조회
export const getAdminScholarshipDocument = (scholarshipId, documentId) =>
  api.get(
    `/admin/scholarships/${scholarshipId}/documents/${documentId}`
  ).then(unwrap);

// ========================================
// v4 API: 북마크, 숨김, Top 3 추천
// ========================================

// API-011-1: 북마크 목록 조회
export const getBookmarks = (params = {}) =>
  api.get('/users/me/bookmarks', { params }).then(unwrap);

// API-011-2: 북마크 등록
export const addBookmark = (scholarshipId) =>
  api.put(
    `/users/me/bookmarks/${encodeURIComponent(scholarshipId)}`
  ).then(unwrap);

// API-011-3: 북마크 해제
export const removeBookmark = (scholarshipId) =>
  api.delete(
    `/users/me/bookmarks/${encodeURIComponent(scholarshipId)}`
  ).then(unwrap);

// API-011-4: 숨긴 공고 목록 조회
export const getHiddenScholarships = (params = {}) =>
  api.get('/users/me/hidden-scholarships', { params }).then(unwrap);

// API-011-5: 공고 숨김 등록
export const hideScholarship = (scholarshipId) =>
  api.put(
    `/users/me/hidden-scholarships/${encodeURIComponent(scholarshipId)}`
  ).then(unwrap);

// API-011-6: 숨긴 공고 복구
export const restoreScholarship = (scholarshipId) =>
  api.delete(
    `/users/me/hidden-scholarships/${encodeURIComponent(scholarshipId)}`
  ).then(unwrap);

// API-007-1: 개인 맞춤 Top 3 추천 조회
export const getTopRecommendations = (analysisId) =>
  api.get(
    `/analyses/${encodeURIComponent(analysisId)}/recommendations/top`
  ).then(unwrap);
// API-021: 결과 안내·기타 공고 목록 조회 (noticeType = RESULT | OTHER, 게시일 최신순)
export const getScholarshipNotices = ({ noticeType, page = 0, size = 20 }) =>
  api.get('/scholarship-notices', {
    params: { noticeType, page, size },
  }).then(unwrap);
