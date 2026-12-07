import { Button } from '@/app/_components/ui/button';

interface RetryErrorProps {
  title: string;
  onRetry: () => void;
}

export default function RetryError({ title, onRetry }: RetryErrorProps) {
  return (
    <div
      className='flex w-full max-w-[467px] flex-col items-center text-center lg:items-start lg:text-left'
      role='alert'
    >
      <h1 className='text-2xl font-bold text-brand-600 sm:text-3xl'>{title}</h1>
      <p className='mt-2 text-content-300'>
        Pode ser a conexão ou uma falha nossa. Tente de novo em instantes.
      </p>
      <Button type='button' className='mt-8 w-full lg:w-72' onClick={onRetry}>
        Tentar novamente
      </Button>
    </div>
  );
}
