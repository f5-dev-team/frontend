import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import api, { setAuthToken } from '../api/axiosInstance';

// 로그인 정보(JWT 토큰·권한) 전역 스토어.
// - 새로고침해도 유지되도록 sessionStorage에 저장하고, 복원할 때 axios 헤더에도 다시 붙입니다.
// - 서버가 알려 준 expiresIn(초)으로 만료 시각을 기억해, 만료된 토큰은 보내지 않고 로그아웃합니다.
const EMPTY_SESSION = { accessToken: null, userId: null, nickname: null, role: null, expiresAt: null };

const isExpired = (expiresAt) => Boolean(expiresAt) && Date.now() >= expiresAt;

const useAuthStore = create(
  persist(
    (set) => ({
      ...EMPTY_SESSION,

      // login/adminLogin API 응답(data)을 그대로 넘기면 됩니다.
      setSession: ({ accessToken, userId, nickname = null, role, expiresIn }) => {
        setAuthToken(accessToken);
        set({
          accessToken,
          userId,
          nickname,
          role,
          expiresAt: expiresIn ? Date.now() + expiresIn * 1000 : null,
        });
      },

      logout: () => {
        setAuthToken(null);
        set(EMPTY_SESSION);
      },
    }),
    {
      name: 'auth',
      storage: createJSONStorage(() => sessionStorage),
      onRehydrateStorage: () => (state) => {
        if (!state?.accessToken) return;
        if (isExpired(state.expiresAt)) state.logout();
        else setAuthToken(state.accessToken);
      },
    },
  ),
);

export default useAuthStore;

const LOGIN_PATHS = ['/sessions', '/admin/sessions'];

// 요청 직전: 토큰이 이미 만료됐으면 로그아웃하고 토큰 없이 보냅니다. (서버가 401로 답함)
api.interceptors.request.use((config) => {
  const { accessToken, expiresAt, logout } = useAuthStore.getState();
  if (accessToken && isExpired(expiresAt)) {
    logout();
    config.headers?.delete?.('Authorization');
  }
  return config;
});

// 토큰이 만료되거나 잘못되면(401 TOKEN_INVALID) 자동으로 로그아웃 상태로 돌립니다.
// 로그아웃되면 RequireUser/RequireAdmin이 로그인 화면으로 보냅니다.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = LOGIN_PATHS.includes(error.config?.url);
    if (error.response?.status === 401 && !isLoginRequest && useAuthStore.getState().accessToken) {
      useAuthStore.getState().logout();
    }
    return Promise.reject(error);
  },
);
