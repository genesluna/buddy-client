import { Skeleton } from '@/app/_components/ui/skeleton';
import ImageSkeleton from '@/app/_components/ui/image-skeleton';

export default function PetCardSkeleton() {
  return (
    <div className='h-[310px] w-auto rounded-3xl bg-white p-3 transition duration-300 ease-in-out hover:-translate-y-2 hover:shadow-xl'>
      <div className='relative h-[200px] w-full'>
        <ImageSkeleton className='rounded-2xl' />
      </div>

      <div className='px-3 pt-2'>
        <Skeleton className='mt-1 h-4 w-56 rounded-full' />
        <Skeleton className='mt-2 h-4 w-56 rounded-full' />
        <Skeleton className='mt-2 h-4 w-56 rounded-full' />
      </div>
    </div>
  );
}
