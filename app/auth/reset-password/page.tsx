import { Metadata } from 'next';
import { Suspense } from 'react';
import { HorizontalLayout } from '@/app/_widgets/layouts';
import ResetPasswordContent from './_components/reset-password-content';

export const metadata: Metadata = {
  title: 'Buddy | Nova senha',
  description: 'Crie uma nova senha para a sua conta',
};

function LoadingFallback() {
  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
        Crie uma nova senha
      </h1>
      <p className='mt-2 text-content-300'>Carregando...</p>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <HorizontalLayout>
      <Suspense fallback={<LoadingFallback />}>
        <ResetPasswordContent />
      </Suspense>
    </HorizontalLayout>
  );
}
