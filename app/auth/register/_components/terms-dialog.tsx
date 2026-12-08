'use client';

import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/app/_components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/app/_components/ui/dialog';
import { Spinner } from '@/app/_components/ui/spinner';
import { termsQueries } from '@/app/_entities/terms/queries';

export default function TermsDialog() {
  const [open, setOpen] = useState(false);

  const { data, isError, isFetching, isPaused, refetch } = useQuery({
    ...termsQueries.active(),
    enabled: open,
    retry: false,
  });
  const terms = isError ? undefined : data;

  let body: ReactNode;
  if (terms) {
    body = (
      <div
        tabIndex={0}
        role='region'
        aria-label='Texto dos termos de uso'
        className='min-h-0 overflow-y-auto whitespace-pre-wrap pr-2 text-sm leading-relaxed sm:text-base'
      >
        {terms.content}
      </div>
    );
  } else if (isError && !isFetching && !isPaused) {
    body = (
      <div className='flex min-h-0 flex-col items-center justify-center gap-4 overflow-y-auto py-8 text-center'>
        <p className='text-error' role='alert'>
          Não foi possível carregar os termos de uso.
        </p>
        <Button type='button' variant='outline' onClick={() => refetch()}>
          Tentar novamente
        </Button>
      </div>
    );
  } else {
    body = (
      <div className='flex min-h-0 items-center justify-center py-8'>
        <Spinner className='size-8 text-brand-600' />
      </div>
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type='button'
          className='cursor-pointer text-brand-600 underline hover:text-brand-400'
        >
          Termos de Uso
        </button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className='max-h-[85vh] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>Termos de Uso</DialogTitle>
          <DialogDescription>
            {terms ? `Versão ${terms.versionTag}` : 'Leia os termos antes de criar a conta.'}
          </DialogDescription>
        </DialogHeader>

        {body}

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' className='w-full sm:w-auto'>
              Fechar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
