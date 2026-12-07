import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import { cn } from '@/app/_lib/utils';
import { Spinner } from '@/app/_components/ui/spinner';

// The base, `default`, `outline` and the `default` size use the app's measures instead of
// shadcn's: its base sets text-sm and font-medium, which would shrink every button label, and
// shrink-0, which made the side-by-side w-full buttons of the login form overflow at 1024px.
const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 duration-300 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-70 aria-disabled:cursor-not-allowed aria-disabled:opacity-70 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground not-disabled:not-aria-disabled:hover:bg-brand-400',
        outline:
          'border border-primary bg-transparent text-primary not-disabled:not-aria-disabled:hover:border-transparent not-disabled:not-aria-disabled:hover:bg-brand-400 not-disabled:not-aria-disabled:hover:text-white',
        ghost: 'not-disabled:not-aria-disabled:hover:bg-accent',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-[3.125rem] rounded-[1.25rem] px-5',
        sm: 'h-8 gap-1.5 rounded-lg px-3 text-sm',
        icon: 'size-10 rounded-full',
        'icon-sm': 'size-7 rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

type ButtonProps = React.ComponentProps<'button'> &
  VariantProps<typeof buttonVariants> &
  (
    | { asChild?: false; isLoading?: boolean }
    | { asChild: true; isLoading?: never; disabled?: never }
  );

function Button({
  className,
  variant = 'default',
  size = 'default',
  asChild = false,
  isLoading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(
    buttonVariants({ variant, size }),
    isLoading && '[&>svg:not([data-slot=spinner])]:hidden',
    className
  );

  if (asChild) {
    return (
      <Slot.Root
        data-slot='button'
        data-variant={variant}
        data-size={size}
        className={classes}
        {...props}
      >
        {children}
      </Slot.Root>
    );
  }

  return (
    <button
      data-slot='button'
      data-variant={variant}
      data-size={size}
      className={classes}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Spinner className='size-5' />}
      {children}
    </button>
  );
}

export { Button, buttonVariants };
