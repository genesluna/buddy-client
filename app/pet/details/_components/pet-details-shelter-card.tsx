import { HouseLine } from '@phosphor-icons/react/dist/ssr';
import { Pet } from '@/app/_entities/pet/model';
import Image from 'next/image';

interface PetDetailsCardProps {
  pet: Pet;
}

export default function PetDetailsShelterCard({ pet }: PetDetailsCardProps) {
  const { avatar, nameShelter } = pet.shelterResponseCompact;

  return (
    <div className='flex min-h-[161px] w-full flex-col items-center rounded-[1.875rem] bg-white px-[2.5rem] py-[1.875rem] sm:flex-row'>
      {avatar ? (
        <Image
          src={avatar}
          width={112}
          height={112}
          className='aspect-square w-[112px] sm:ms-[-20px]'
          alt='shelter avatar'
        />
      ) : (
        <div
          aria-hidden='true'
          className='flex size-20 shrink-0 items-center justify-center rounded-full bg-brand-50 xl:size-16'
        >
          <HouseLine className='size-8 text-brand-400 xl:size-7' />
        </div>
      )}
      <div className='mt-4 flex flex-col items-center justify-center sm:ms-4 sm:mt-0 sm:items-start'>
        <span className='text-center text-content-300 sm:text-start'>
          {nameShelter}
        </span>
        <a href='#' className='-mt-1 -mb-3 py-3 text-sm text-brand-600'>
          Página do abrigo
        </a>
      </div>
    </div>
  );
}
