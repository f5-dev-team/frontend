import { useEffect, useState } from 'react';

import Card from '../Card';
import { Button } from '../ui';
import ScholarshipActionButtons from '../ScholarshipActionButtons';

import { getScholarshipNotices } from '../../api';
import { normalizeSourceUrl } from '../../utils/scholarship';

const PAGE_SIZE = 20;

export default function ClassifiedNoticeList({
  noticeType,
  onOpenDetail,
  refreshKey = 0,
}) {
  const [page, setPage] = useState(0);
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState({
    items: [],
    totalElements: 0,
    totalPages: 0,
    loading: true,
    error: '',
  });

  const title =
    noticeType === 'RESULT'
      ? '결과 안내 공고'
      : '기타 공고';

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setState({
        items: [],
        totalElements: 0,
        totalPages: 0,
        loading: true,
        error: '',
      });

      try {
        const data = await getScholarshipNotices({
          noticeType,
          page,
          size: PAGE_SIZE,
        });

        if (
          !Array.isArray(data?.items) ||
          !Number.isInteger(data?.totalElements) ||
          !Number.isInteger(data?.totalPages)
        ) {
          throw new Error('Invalid response');
        }

        if (cancelled) return;

        if (page > 0 && page >= data.totalPages) {
          setPage(Math.max(0, data.totalPages - 1));
          return;
        }

        setState({
          items: data.items,
          totalElements: data.totalElements,
          totalPages: data.totalPages,
          loading: false,
          error: '',
        });
      } catch (error) {
        if (cancelled) return;

        const status = error.response?.status;

        const message =
          status === 401
            ? '로그인 상태를 확인해 주세요.'
            : status === 404
              ? '공고 분류 기능을 아직 사용할 수 없어요.'
              : '공고를 불러오지 못했어요. 다시 시도해 주세요.';

        setState({
          items: [],
          totalElements: 0,
          totalPages: 0,
          loading: false,
          error: message,
        });
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, [noticeType, page, retry, refreshKey]);

  return (
    <section aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gray-900">
          {title}
          {!state.loading && !state.error && (
            <span className="ml-2 text-sm font-normal text-gray-500">
              {state.totalElements}개
            </span>
          )}
        </h2>

        <span className="text-sm text-gray-500">
          최신순
        </span>
      </div>

      {state.loading ? (
        <Card className="py-8 text-center">
          <p role="status" className="text-sm text-gray-500">
            공고를 불러오고 있어요...
          </p>
        </Card>
      ) : state.error ? (
        <Card className="py-8 text-center">
          <p role="alert" className="mb-3 text-sm text-red-600">
            {state.error}
          </p>

          <Button
            variant="outline"
            onClick={() => setRetry((value) => value + 1)}
          >
            다시 시도
          </Button>
        </Card>
      ) : state.items.length === 0 ? (
        <Card className="py-8 text-center">
          <p className="text-sm text-gray-500">
            표시할 {title}가 없어요.
          </p>
        </Card>
      ) : (
        <>
          <div className="flex flex-col gap-4">
            {state.items.map((item) => {
              const sourceUrl = normalizeSourceUrl(
                item.sourceUrl
              );

              return (
                <Card
                  key={item.scholarshipId}
                  padding="small"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-lg font-bold text-gray-900">
                        {item.title}
                      </h3>

                      <p className="mt-1 text-sm text-gray-500">
                        게시일{' '}
                        {item.publishedDate
                          ? item.publishedDate.replace(/-/g, '.')
                          : '확인 필요'}
                      </p>
                    </div>

                    <ScholarshipActionButtons
                      scholarship={item}
                    />
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Button
                      variant="ghost"
                      className="!min-h-[38px] !py-1.5"
                      onClick={() => onOpenDetail(item)}
                    >
                      공고 상세
                    </Button>

                    {sourceUrl && (
                      <a
                        href={sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 text-sm font-semibold text-blue-600 hover:underline"
                      >
                        공고 원문 ↗
                      </a>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>

          {state.totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-4">
              <Button
                variant="outline"
                disabled={page === 0}
                onClick={() => setPage((value) => value - 1)}
              >
                이전
              </Button>

              <span className="text-sm text-gray-600">
                {page + 1} / {state.totalPages}
              </span>

              <Button
                variant="outline"
                disabled={page + 1 >= state.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                다음
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}