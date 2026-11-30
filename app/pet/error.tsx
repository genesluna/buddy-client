'use client';

import { useEffect } from 'react';
import { PawPrint } from '@phosphor-icons/react';
import Link from 'next/link';
import { Button } from '@/app/_components/ui/button';
import { reportError } from '@/app/_lib/error-reporting';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function PetError({ error, reset }: ErrorProps) {
  useEffect(() => {
    reportError(error, { source: 'PetError', digest: error.digest });
  }, [error]);

  return (
    <main className='from-brand-50 to-content-500 grid min-h-screen place-content-center bg-gradient-to-b px-4'>
      <section className='text-center' role='alert'>
        <h1 className='text-brand-400 text-7xl font-black'>
          Erro ao carregar pets
        </h1>

        <PawPrint
          size={64}
          className='text-brand-400 mx-auto mt-8'
          weight='fill'
        />

        <p className='text-content-300 mt-4'>
          Não foi possível carregar as informações dos pets. Por favor, tente
          novamente.
        </p>

        {error.digest && (
          <p className='text-content-200 mt-2 text-xs'>
            Código do erro: {error.digest}
          </p>
        )}

        <div className='mt-10 flex justify-center gap-4'>
          <Button
            onClick={reset}
            className='w-auto px-5'
          >
            Tentar novamente
          </Button>
          <Button
            asChild
            className='w-auto px-5'
            variant='outline'
          >
            <Link href='/'>
              Voltar para home
            </Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
