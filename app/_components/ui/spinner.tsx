import { Loader2Icon } from 'lucide-react';
import { cn } from '@/app/_lib/utils';

function Spinner({ className, ...props }: React.ComponentProps<'svg'>) {
  return (
    <Loader2Icon
      data-slot='spinner'
      role='status'
      aria-label='Carregando'
      className={cn('size-4 animate-spin', className)}
      {...props}
    />
  );
}

export { Spinner };
