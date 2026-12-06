import { Suspense } from 'react';
import { EnvelopeSimple } from '@phosphor-icons/react/dist/ssr';
import { HorizontalLayout } from '@/app/_widgets/layouts';
import VerificationPendingContent from './_components/verification-pending-content';

function LoadingFallback() {
  return (
    <div className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'>
      <EnvelopeSimple size={64} className='mb-6 text-brand-600' weight='fill' />
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>
        Confirme seu email
      </h1>
      <p className='mt-2 text-content-300'>Carregando...</p>
    </div>
  );
}

export default function VerificationPendingPage() {
  return (
    <HorizontalLayout>
      <Suspense fallback={<LoadingFallback />}>
        <VerificationPendingContent />
      </Suspense>
    </HorizontalLayout>
  );
}
