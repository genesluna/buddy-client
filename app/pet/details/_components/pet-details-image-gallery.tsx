'use client';

import noImg from '@/app/_assets/noimg.webp';
import { Pet } from '@/app/_entities/pet/model';
import { isValidImageUrl } from '@/app/_lib/utils';
import { SyntheticEvent, useCallback, useState } from 'react';
import Image from 'next/image';

interface ImgGalleryProps {
  pet: Pet;
}

const THUMBNAIL_SIZE =
  '2xl:w-30 2xl:h-30 aspect-square h-14 w-14 sm:h-20 sm:w-20 md:h-24 md:w-24 lg:h-36 lg:w-36 xl:h-28 xl:w-28';
const THUMBNAIL_CORNERS = 'rounded-full md:rounded-3xl';

export default function PetDetailsImgageGallery({ pet }: ImgGalleryProps) {
  const [mainImg, setMainImg] = useState<string | null>(null);
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set());

  // A new onError on every render makes next/image re-assign the src of every photo.
  const handleError = useCallback((e: SyntheticEvent<HTMLImageElement>) => {
    const url = e.currentTarget.dataset.url;
    if (url) setFailed((prev) => new Set(prev).add(url));
  }, []);

  const isGood = (url: string | null | undefined): url is string =>
    isValidImageUrl(url) && !failed.has(url);

  const thumbnails = [
    pet.avatar,
    ...[0, 1, 2].map((i) => pet.images?.[i]?.imageUrl),
  ];
  const mainUrl = [mainImg, ...thumbnails].find(
    (url) => thumbnails.includes(url) && isGood(url)
  );

  return (
    <>
      <div className='h-full w-full overflow-hidden'>
        <Image
          src={mainUrl ?? noImg}
          unoptimized={!mainUrl}
          width={480}
          height={320}
          alt={`Foto de ${pet.name}`}
          className='aspect-video h-full w-full rounded-3xl object-cover object-top'
          priority
          data-url={mainUrl ?? undefined}
          onError={mainUrl ? handleError : undefined}
        />
      </div>
      <div className='flex w-full items-center justify-between 2xl:h-full 2xl:w-40 2xl:flex-col'>
        {thumbnails.map((url, index) =>
          isGood(url) ? (
            <button
              key={index}
              type='button'
              aria-label={`Mostrar foto ${index + 1} de ${pet.name}`}
              aria-pressed={url === mainUrl}
              onClick={() => setMainImg(url)}
              className={`${THUMBNAIL_SIZE} ${THUMBNAIL_CORNERS} focus-visible:ring-ring/50 cursor-pointer transition ease-in-out outline-none hover:-translate-y-1 hover:shadow-xl focus-visible:ring-3`}
            >
              <Image
                src={url}
                width={150}
                height={150}
                alt=''
                className={`size-full object-cover ${THUMBNAIL_CORNERS}`}
                data-url={url}
                onError={handleError}
              />
            </button>
          ) : (
            <Image
              key={index}
              src={noImg}
              unoptimized
              // next dev keys its LCP priority check by src: a non-priority copy of the main fallback triggers a false warning.
              priority={!mainUrl}
              width={150}
              height={150}
              alt=''
              className={`${THUMBNAIL_SIZE} ${THUMBNAIL_CORNERS} object-cover`}
            />
          )
        )}
      </div>
    </>
  );
}
