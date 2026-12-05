// 날짜는 서버가 UTC('...Z')로 줄 수도 있어서, 항상 한국 시간(KST)으로 바꿔서 보여 줍니다.
const kstParts = (iso) => {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return null;
  // KST는 서머타임이 없어 +9시간을 더한 UTC 값으로 계산하면 됩니다.
  const [date, rest] = new Date(time + 9 * 60 * 60 * 1000).toISOString().split('T');
  return { date, time: rest.slice(0, 5) };
};

// '2026-12-31T09:00:00Z' → '2026-12-31 18:00' (값이 없으면 '-')
export const formatDateTime = (iso) => {
  const parts = iso ? kstParts(iso) : null;
  return parts ? `${parts.date} ${parts.time}` : '-';
};

// '2026-12-31T18:00:00+09:00' → '2026-12-31'
export const formatDate = (iso) => (iso ? kstParts(iso)?.date ?? '-' : '-');

// API 오류(RFC 9457)에서 사용자에게 보여 줄 문장을 꺼냅니다.
// 서버에 닿지 못한 경우(네트워크·CORS·시간 초과)는 응답이 없으므로 따로 안내합니다.
export const getErrorMessage = (error, fallback = '요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요.') => {
  if (error?.response?.data?.detail) return error.response.data.detail;
  if (error?.code === 'ECONNABORTED') return '서버 응답이 늦어요. 잠시 후 다시 시도해 주세요.';
  if (error?.isAxiosError && !error.response) return '서버에 연결하지 못했어요. 인터넷 연결을 확인하거나 잠시 후 다시 시도해 주세요.';
  return fallback;
};
