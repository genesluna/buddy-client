'use client';

import { HouseLine } from '@phosphor-icons/react/dist/ssr';
import { Pet } from '@/app/_entities/pet/model';
import { isValidImageUrl } from '@/app/_lib/utils';
import Image from 'next/image';
import { useCallback, useState } from 'react';

interface PetDetailsCardProps {
  pet: Pet;
}

export default function PetDetailsShelterCard({ pet }: PetDetailsCardProps) {
  const { avatar, nameShelter } = pet.shelterResponseCompact;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const handleError = useCallback(() => setFailedSrc(avatar), [avatar]);

  return (
    <div className='flex min-h-[161px] w-full flex-col items-center rounded-[1.875rem] bg-white px-[2.5rem] py-[1.875rem] sm:flex-row'>
      {isValidImageUrl(avatar) && avatar !== failedSrc ? (
        <Image
          src={avatar}
          width={112}
          height={112}
          className='aspect-square w-[112px] sm:ms-[-20px]'
          alt='shelter avatar'
          onError={handleError}
        />
      ) : (
        <div
          aria-hidden='true'
          className='bg-brand-50 flex size-20 shrink-0 items-center justify-center rounded-full xl:size-16'
        >
          <HouseLine className='text-brand-400 size-8 xl:size-7' />
        </div>
      )}
      <div className='mt-4 flex flex-col items-center justify-center sm:ms-4 sm:mt-0 sm:items-start'>
        <span className='text-content-300 text-center sm:text-start'>
          {nameShelter}
        </span>
        <a href='#' className='text-brand-600 -mt-1 -mb-3 py-3 text-sm'>
          Página do abrigo
        </a>
      </div>
    </div>
  );
}
