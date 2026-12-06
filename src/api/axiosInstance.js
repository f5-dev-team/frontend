import axios from 'axios';

// 공용 axios 인스턴스 — 모든 API 요청은 이 인스턴스를 통해서 보냅니다.
//
// 환경변수 (.env.example 참고, Vercel에서는 Project Settings > Environment Variables)
// - VITE_API_BASE_URL: 백엔드 주소 + /api/v1
//     운영: https://janghakfit-api.duckdns.org/api/v1
// - VITE_USE_MOCK: true면 실제 서버 대신 더미 데이터(mockAdapter)로 응답합니다.
//     값을 비워 두면, VITE_API_BASE_URL이 없을 때만 Mock을 씁니다.
const baseURL = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const mockFlag = import.meta.env.VITE_USE_MOCK;

export const USE_MOCK =
  mockFlag === undefined || mockFlag === '' ? !import.meta.env.VITE_API_BASE_URL : mockFlag === 'true';

const api = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
  // Mock은 USE_MOCK일 때만 불러온다. 운영 빌드(VITE_USE_MOCK=false)에서는 이 코드가 빠져서
  // 더미 계정·데이터가 배포 파일에 들어가지 않는다.
  ...(USE_MOCK && {
    adapter: (config) => import('./mockAdapter').then(({ mockAdapter }) => mockAdapter(config)),
  }),
});

// 로그인 후 토큰을 넘기면 모든 요청에 자동으로 붙습니다. null을 넘기면 제거합니다.
export const setAuthToken = (token) => {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete api.defaults.headers.common.Authorization;
};

export default api;
