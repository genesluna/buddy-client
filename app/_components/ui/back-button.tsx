'use client';

import { ArrowCircleLeft } from '@phosphor-icons/react/dist/ssr';
import { useRouter } from 'next/navigation';
import { Button } from '@/app/_components/ui/button';

export default function BackButton() {
  const router = useRouter();

  return (
    <Button
      variant='ghost'
      size='icon'
      aria-label='voltar'
      className='absolute left-8 top-12 text-white not-disabled:not-aria-disabled:hover:bg-transparent'
      onClick={() => (window.history.length > 1 ? router.back() : router.push('/'))}
    >
      <ArrowCircleLeft size={40} />
    </Button>
  );
}
