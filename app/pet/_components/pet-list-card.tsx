'use client';

import { CalendarBlank, MapPin } from '@phosphor-icons/react/dist/ssr';
import { birthDateToHumanReadableAge, isValidImageUrl } from '@/app/_lib/utils';
import noImg from '@/app/_assets/noimg.webp';
import { Pet } from '@/app/_entities/pet/model';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useState } from 'react';

interface PetCardProps {
  pet: Pet;
  priority?: boolean;
}

export default function PetListCard({ pet, priority = false }: PetCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const handleError = useCallback(() => setFailedSrc(pet.avatar), [pet.avatar]);
  const src =
    isValidImageUrl(pet.avatar) && pet.avatar !== failedSrc
      ? pet.avatar
      : noImg;

  return (
    <Link
      href={`/pet/details?id=${pet.id}#`}
      aria-label={pet.name}
      className='h-[310px] w-auto rounded-3xl bg-white p-3 transition duration-300 ease-in-out hover:-translate-y-2 hover:shadow-xl'
    >
      <div className='relative h-[200px] w-full'>
        <Image
          src={src}
          unoptimized={src === noImg}
          alt={`Foto de ${pet.name}`}
          sizes='(max-width: 768px) 90vw, (max-width: 1280px) 40vw, (max-width: 1536px) 26vw, 18vw'
          fill
          className='rounded-2xl object-cover grayscale-0 transition duration-700 ease-in-out hover:grayscale'
          priority={priority}
          onError={handleError}
        />
      </div>

      <div className='px-3 pt-2'>
        <h3 className='text-md font-semibold'>{pet.name}</h3>

        <div className='mt-1 flex items-center gap-1'>
          <CalendarBlank size={18} className='text-brand-600' />
          <span className='text-sm'>
            {birthDateToHumanReadableAge(pet.birthDate)}
          </span>
        </div>

        <div className='mt-1 flex items-center gap-1'>
          <MapPin size={18} className='text-brand-600' />
          <span className='text-sm'>{pet.location}</span>
        </div>
      </div>
    </Link>
  );
}
