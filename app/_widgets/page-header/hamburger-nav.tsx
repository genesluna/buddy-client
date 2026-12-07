'use client';

import { ComponentProps, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/app/_entities/auth';
import { Spinner } from '@/app/_components/ui/spinner';
import { withRedirect } from '@/app/_lib/safe-redirect';
import { cn } from '@/app/_lib/utils';
import Link from 'next/link';
import { currentPath, resolveHeaderAccount } from './header-account';
import { useSignOut } from './use-sign-out';

const LOGIN_HREF = '/auth/login';
const ITEM_CLASS = 'flex w-full justify-center py-4 hover:bg-brand-400';

interface HamburgerNavProps extends ComponentProps<'div'> {
  menuLinks: { name: string; href: string }[];
}

export default function HamburgerNav({
  menuLinks,
  ...props
}: HamburgerNavProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);

  const pathname = usePathname();
  const router = useRouter();
  const headerAccount = resolveHeaderAccount(useSession());
  const { signOut: startSignOut, isSigningOut: isLoggingOut } = useSignOut();

  const chooseProfile = () => {
    setIsOpen(false);
    router.push(withRedirect('/auth/choose-profile', currentPath()));
  };

  const signOut = () => {
    setIsOpen(false);
    startSignOut();
  };

  const handleClick = () => {
    setIsOpen(!isOpen);
  };

  return (
    <div {...props}>
      <button
        onClick={handleClick}
        id='hamburger'
        aria-label='Menu'
        aria-expanded={isOpen}
        className='inline-flex items-center justify-center rounded-md p-2 text-white hover:bg-brand-400 hover:text-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white'
      >
        {isLoggingOut ? (
          <Spinner className='size-8' />
        ) : (
          <svg
            className='block h-8 w-8'
            xmlns='http://www.w3.org/2000/svg'
            fill='none'
            viewBox='0 0 24 24'
            stroke='currentColor'
            aria-hidden='true'
          >
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth='2'
              d='M4 6h16M4 12h16M4 18h16'
            />
          </svg>
        )}
      </button>

      {isOpen && (
        <div className='absolute inset-x-0 top-0 z-20 flex flex-col justify-end space-y-3 rounded-2xl bg-brand-600 pb-10 text-white shadow-lg duration-150 lg:hidden'>
          <button
            onClick={handleClick}
            aria-label='Fechar menu'
            className='relative ml-auto px-10 py-8'
          >
            <svg
              className='block h-8 w-8'
              xmlns='http://www.w3.org/2000/svg'
              fill='none'
              viewBox='0 0 24 24'
              stroke='currentColor'
              aria-hidden='true'
            >
              <path
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth='2'
                d='M6 18L18 6M6 6l12 12'
              />
            </svg>
          </button>

          <ul className='space-y-3'>
            {menuLinks.map(({ name, href }) => (
              <li key={name} className={cn(ITEM_CLASS, 'capitalize')}>
                <Link
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className={cn({
                    'border-b-2 border-solid border-white': pathname === href,
                  })}
                >
                  {name}
                </Link>
              </li>
            ))}
            {headerAccount.kind === 'account' ? (
              <>
                {headerAccount.canChooseProfile && !isLoggingOut && (
                  <li className='flex w-full'>
                    <button type='button' onClick={chooseProfile} className={ITEM_CLASS}>
                      Escolher tipo de perfil
                    </button>
                  </li>
                )}
                <li className='flex w-full'>
                  <button
                    type='button'
                    onClick={signOut}
                    disabled={isLoggingOut}
                    className={cn(ITEM_CLASS, 'items-center gap-2 disabled:opacity-70')}
                  >
                    Sair
                    {isLoggingOut && <Spinner className='size-5' />}
                  </button>
                </li>
              </>
            ) : (
              <li className={ITEM_CLASS}>
                <Link
                  href={LOGIN_HREF}
                  onClick={() => setIsOpen(false)}
                  className={cn({
                    'border-b-2 border-solid border-white': pathname === LOGIN_HREF,
                  })}
                >
                  Login
                </Link>
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
