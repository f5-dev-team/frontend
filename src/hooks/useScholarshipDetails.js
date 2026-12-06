import { useEffect, useState } from 'react';

import { getScholarship } from '../api';

import useAuthStore from '../store/useAuthStore';

// 공고 상세(API-009)를 여러 개 불러와 조건 충족도 계산에 사용
// 같은 로그인 세션 안에서는 한 번 불러온 공고를 다시 요청하지 않는다.
const cache = new Map();

useAuthStore.subscribe((state, previous) => {
  if (state.accessToken !== previous.accessToken) {
    cache.clear();
  }
});

const CONCURRENCY = 4;

export const getCachedScholarship = (id) =>
  cache.get(String(id))?.data ?? null;

const load = (id) => {
  const key = String(id);

  if (!cache.has(key)) {
    const entry = {
      data: null,
      promise: getScholarship(key)
        .then((data) => {
          entry.data = data;
          return data;
        })
        .catch(() => {
          cache.delete(key);
          return null;
        }),
    };

    cache.set(key, entry);
  }

  return cache.get(key).promise;
};

export default function useScholarshipDetails(ids) {
  const key = ids.map(String).join(',');

  const [details, setDetails] = useState(() => {
    const initial = {};

    ids.forEach((id) => {
      const data = getCachedScholarship(id);
      if (data) initial[String(id)] = data;
    });

    return initial;
  });

  useEffect(() => {
    let ignore = false;
    const queue = key ? key.split(',') : [];

    const worker = async () => {
      while (!ignore && queue.length > 0) {
        const id = queue.shift();
        const data = await load(id);

        if (!ignore && data) {
          setDetails((previous) =>
            previous[id] === data
              ? previous
              : { ...previous, [id]: data }
          );
        }
      }
    };

    Array.from(
      { length: CONCURRENCY },
      worker
    );

    return () => {
      ignore = true;
    };
  }, [key]);

  return details;
}
