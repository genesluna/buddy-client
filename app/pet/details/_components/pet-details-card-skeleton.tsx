import { Skeleton } from '@/app/_components/ui/skeleton';

export default function PetDetailsCardSkeleton() {
  return (
    <div className='min-h-[480px] w-full rounded-[1.875rem] bg-white px-[2.5rem] py-[1.875rem] xl:mt-[-4.3125rem]'>
      <Skeleton className='h-6 w-40 rounded-full' />

      <div>
        <Skeleton className='mt-10 h-3 w-56 rounded-full' />

        <Skeleton className='mt-5 h-3 w-56 rounded-full' />

        <Skeleton className='mt-5 h-3 w-56 rounded-full' />

        <Skeleton className='mb-2.5 mt-10 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-full rounded-full' />
        <Skeleton className='mb-2.5 h-2 w-40 rounded-full' />

        <div className='flex items-center justify-center'>
          <Skeleton className='mt-7 h-12 w-72 rounded-full' />
        </div>
      </div>
    </div>
  );
}
