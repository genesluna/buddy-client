'use client';

import { PawPrintIcon } from '@phosphor-icons/react/dist/ssr';
import { Button } from '@/app/_components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/app/_components/ui/popover';
import { isShelterOnly, useSession } from '@/app/_entities/auth';
import { withRedirect } from '@/app/_lib/safe-redirect';
import Link from 'next/link';
import { PointerEvent, useEffect, useId, useRef, useState } from 'react';

const CLOSE_DELAY_MS = 150;
const SHELTER_REASON = 'Perfis de abrigo não pedem adoção.';

interface AdoptionButtonProps {
  petId: string;
}

function petQuery(petId: string) {
  return new URLSearchParams({ id: petId }).toString();
}

function ShelterAdoptionButton({ petId }: AdoptionButtonProps) {
  const [open, setOpen] = useState(false);
  const openedByKeyboard = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const reasonId = useId();

  function cancelClose() {
    if (closeTimer.current !== null) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  useEffect(() => cancelClose, []);

  function handlePointerEnter(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    cancelClose();
    if (!open) {
      openedByKeyboard.current = false;
      setOpen(true);
    }
  }

  function handlePointerLeave(event: PointerEvent) {
    if (event.pointerType === 'touch') return;
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  }

  return (
    <>
      <Popover
        open={open}
        onOpenChange={(next) => {
          cancelClose();
          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type='button'
            aria-disabled='true'
            aria-describedby={reasonId}
            className='mt-7 w-72'
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            onClick={(event) => {
              // Without this the trigger toggles, so the click that follows the hover would close it.
              event.preventDefault();
              cancelClose();
              openedByKeyboard.current = event.detail === 0;
              setOpen(true);
            }}
          >
            <PawPrintIcon size={24} />
            Solicitar adoção
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className='gap-2 p-4 text-content-300'
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onOpenAutoFocus={(event) => {
            // Radix auto focus skips links, so it would focus the content box instead of this link.
            event.preventDefault();
            if (openedByKeyboard.current) linkRef.current?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (!openedByKeyboard.current) event.preventDefault();
          }}
        >
          <p>{SHELTER_REASON}</p>
          <Link
            ref={linkRef}
            href={withRedirect(
              '/auth/choose-profile',
              `/pet/details?${petQuery(petId)}`
            )}
            replace
            className='font-semibold text-brand-600 underline hover:text-brand-400'
          >
            Criar perfil de adotante
          </Link>
        </PopoverContent>
      </Popover>
      <span id={reasonId} className='sr-only'>
        {SHELTER_REASON}
      </span>
    </>
  );
}

export default function AdoptionButton({ petId }: AdoptionButtonProps) {
  const { status, account } = useSession();

  if (status === 'authenticated' && account && isShelterOnly(account)) {
    return <ShelterAdoptionButton petId={petId} />;
  }

  return (
    <Button asChild className='mt-7 w-72'>
      <Link href={`/pet/adoption?${petQuery(petId)}`}>
        <PawPrintIcon size={24} />
        Solicitar adoção
      </Link>
    </Button>
  );
}
