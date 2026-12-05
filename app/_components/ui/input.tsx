import * as React from 'react';
import { cn } from '@/app/_lib/utils';

function Input({ className, type, ...props }: React.ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot='input'
      className={cn(
        'h-14 w-full min-w-0 rounded-2xl border border-content-600 bg-content-600 px-4 py-3 text-lg text-content-200 outline-none placeholder:text-black/50 not-aria-invalid:hover:border-brand-600 not-aria-invalid:focus-visible:border-brand-600 aria-invalid:border-error disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  );
}

export { Input };
