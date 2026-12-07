'use client';

import PetDetailsPageSkeleton from './pet-details-page-skeleton';
import PetDetailsImgageGallery from './pet-details-image-gallery';
import PetDetailsShelterCard from './pet-details-shelter-card';
import { petQueries } from '@/app/_entities/pet/queries';
import { Button } from '@/app/_components/ui/button';
import { useScrollTop } from '@/app/_hooks/use-scroll-top';
import { useQuery } from '@tanstack/react-query';
import { notFound } from 'next/navigation';
import PetDetailsCard from './pet-details-card';

export default function PetDetails({ petId }: { petId: string }) {
  const { data, isPending, isError, refetch } = useQuery(
    petQueries.detail(petId)
  );

  useScrollTop();

  if (isPending) {
    return <PetDetailsPageSkeleton />;
  }

  if (isError && data === undefined) {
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

  if (data === null) {
    notFound();
  }

  return (
    <div className='flex w-full flex-col gap-6 pb-20 xl:flex-row'>
      <div className='mt-[-2.25rem] md:mt-[-4.3125rem] flex w-auto max-w-[821px] basis-[63%] flex-col items-start gap-7 rounded-[1.875rem] bg-white p-6 2xl:h-[552px] 2xl:flex-row'>
        <PetDetailsImgageGallery pet={data} />
      </div>

      <div className='flex max-w-[821px] basis-[37%] flex-col items-start gap-7'>
        <PetDetailsCard pet={data} />
        <PetDetailsShelterCard pet={data} />
      </div>
    </div>
  );
}
