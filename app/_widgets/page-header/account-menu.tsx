'use client';

import { CaretDown, SignOut, UserCirclePlus } from '@phosphor-icons/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/app/_components/ui/dropdown-menu';
import { Spinner } from '@/app/_components/ui/spinner';
import { withRedirect } from '@/app/_lib/safe-redirect';
import { currentPath } from './header-account';
import { useSignOut } from './use-sign-out';

interface AccountMenuProps {
  canChooseProfile: boolean;
}

export function AccountMenu({ canChooseProfile }: AccountMenuProps) {
  const router = useRouter();
  const { signOut, isSigningOut: isLoggingOut } = useSignOut();
  const [open, setOpen] = useState(false);

  return (
    <DropdownMenu open={open && !isLoggingOut} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-disabled={isLoggingOut || undefined}
        className='group flex h-[3.25rem] w-48 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-[1.25rem] bg-white text-xl font-medium text-content-200 outline-none duration-300 ease-in-out hover:drop-shadow-glow focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-not-allowed aria-disabled:opacity-70'
      >
        Minha conta
        {isLoggingOut ? (
          <Spinner className='size-5 shrink-0' />
        ) : (
          <CaretDown
            size={18}
            weight='bold'
            className='shrink-0 duration-200 group-data-[state=open]:rotate-180'
            aria-hidden
          />
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {canChooseProfile && (
          <DropdownMenuItem
            onSelect={() =>
              router.push(withRedirect('/auth/choose-profile', currentPath()))
            }
          >
            <UserCirclePlus aria-hidden />
            Escolher tipo de perfil
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          disabled={isLoggingOut}
          onSelect={signOut}
        >
          <SignOut aria-hidden />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
