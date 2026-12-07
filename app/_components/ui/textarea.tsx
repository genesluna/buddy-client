import * as React from 'react';
import { cn } from '@/app/_lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'h-36 w-full resize-none rounded-2xl border border-content-600 bg-content-600 px-4 py-3 text-lg text-content-200 outline-none not-aria-invalid:hover:border-brand-600 not-aria-invalid:focus-visible:border-brand-600 aria-invalid:border-error disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
