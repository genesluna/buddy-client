'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ComponentProps } from 'react';
import { useSession } from '@/app/_entities/auth';
import { cn } from '@/app/_lib/utils';
import { AccountMenu } from './account-menu';
import { resolveHeaderAccount } from './header-account';

const LOGIN_HREF = '/auth/login';

interface MainNavProps extends ComponentProps<'nav'> {
  navLinks: { name: string; href: string }[];
}

export function MainNav({ navLinks, ...props }: MainNavProps) {
  const pathname = usePathname();
  const headerAccount = resolveHeaderAccount(useSession());

  return (
    <nav {...props}>
      <ul className='flex items-center space-x-[3rem]'>
        {navLinks.map(({ name, href }) => (
          <li
            key={name}
            className='text-xl font-medium capitalize text-white duration-300 ease-in-out hover:drop-shadow-glow'
          >
            <Link
              href={href}
              className={cn({
                'border-b-2 border-solid border-white': pathname === href,
              })}
            >
              {name}
            </Link>
          </li>
        ))}
        {headerAccount.kind === 'account' ? (
          <li>
            <AccountMenu canChooseProfile={headerAccount.canChooseProfile} />
          </li>
        ) : (
          <li
            aria-hidden={headerAccount.kind === 'pending' || undefined}
            className={cn(
              'flex h-[3.25rem] w-48 cursor-pointer items-center justify-center rounded-[1.25rem] bg-white duration-300 ease-in-out hover:drop-shadow-glow',
              { invisible: headerAccount.kind === 'pending' }
            )}
          >
            <Link
              href={LOGIN_HREF}
              className={cn('text-xl font-medium text-content-200', {
                'border-b-2 border-solid border-current': pathname === LOGIN_HREF,
              })}
            >
              Login
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
}
