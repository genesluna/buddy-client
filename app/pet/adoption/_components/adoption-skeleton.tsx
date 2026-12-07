import { Skeleton } from '@/app/_components/ui/skeleton';

export default function AdoptionSkeleton() {
  return (
    <div
      className='flex w-full max-w-[467px] flex-col items-center lg:items-start'
      role='status'
      aria-busy='true'
      aria-label='Carregando'
    >
      <Skeleton className='h-8 w-3/4 sm:h-9' />
      <Skeleton className='mt-4 h-4 w-full' />
      <Skeleton className='mt-2 h-4 w-5/6' />
      <Skeleton className='mt-8 h-[3.125rem] w-full rounded-[1.25rem] lg:w-72' />
    </div>
  );
}
