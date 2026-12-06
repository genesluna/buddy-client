'use client';

import { petQueries } from '@/app/_entities/pet/queries';
import { Button } from '@/app/_components/ui/button';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useInView } from 'react-intersection-observer';
import { SearchParams } from '@/app/_types/props';
import PetListSkeleton from './pet-list-skeleton';
import { useEffect, useState } from 'react';
import PetListCard from './pet-list-card';

export default function PetsList({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const pageLimit = usePageLimit();

  const {
    data,
    isError,
    isPending,
    isFetching,
    hasNextPage,
    fetchNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    refetch,
  } = useInfiniteQuery({
    ...petQueries.list(searchParams, pageLimit),
    enabled: pageLimit > 0,
  });

  const ref = useInfiniteScroll(
    fetchNextPage,
    hasNextPage && !isFetching && !isFetchNextPageError
  );

  if (isPending) {
    return <PetListSkeleton numberOfItems={pageLimit} />;
  }

  const noPetsFound = data?.pages[0].data.length === 0;

  if (noPetsFound) {
    return (
      <section className='flex grow flex-col items-center justify-center'>
        <span className='text-5xl'>😿</span>
        <span className='mt-2 text-lg text-content-200'>Sem resultados.</span>
      </section>
    );
  }

  if (isError && !data) {
    return (
      <section className='flex grow flex-col items-center justify-center'>
        <span className='text-6xl'>😿</span>
        <span className='mt-2 text-lg text-content-200'>
          Algo não saiu como esperado.
        </span>
        <Button variant='outline' className='mt-6' onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </section>
    );
  }

  return (
    <section className='mb-14'>
      {data?.pages.map((page, pageIndex) => {
        return (
          <ul key={page.currentPage}>
            <li
              key={page.currentPage}
              className='mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4'
            >
              {page.data.map((pet, index) => {
                return (
                  <PetListCard
                    key={pet.id}
                    pet={pet}
                    priority={pageIndex === 0 && index < pageLimit / 2}
                  />
                );
              })}
            </li>
          </ul>
        );
      })}

      <div ref={ref}>
        {isFetchingNextPage && <PetListSkeleton numberOfItems={pageLimit} />}
        {isFetchNextPageError && !isFetchingNextPage && (
          <div className='mt-8 flex flex-col items-center gap-4'>
            <p role='status' className='text-center text-content-200'>
              Não foi possível carregar mais animais.
            </p>
            <Button variant='outline' onClick={() => fetchNextPage()}>
              Tentar novamente
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}

function usePageLimit() {
  const [limit, setLimit] = useState<number>(0);

  useEffect(() => {
    const width = window.innerWidth;

    if (width >= 1536) {
      setLimit(8);
    } else if (width >= 1280) {
      setLimit(6);
    } else {
      setLimit(4);
    }
  }, []);

  return limit;
}

function useInfiniteScroll(fetchNextPage: () => void, canFetchMore: boolean) {
  const { ref, inView } = useInView();

  useEffect(() => {
    if (inView && canFetchMore) {
      fetchNextPage();
    }
  }, [fetchNextPage, inView, canFetchMore]);

  return ref;
}
