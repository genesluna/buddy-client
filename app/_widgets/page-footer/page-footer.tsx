import HorizontalLogo from '@/app/_assets/logo_hor.svg';
import SocialIcons from './social-icons';
import Image from 'next/image';
import Link from 'next/link';

export default function PageFooter() {
  return (
    <footer className='flex h-56 w-full flex-col items-center justify-center rounded-t-4xl bg-brand-600'>
      <Link href='/' aria-label='Home'>
        <Image
          src={HorizontalLogo}
          alt='Logo'
          width={147}
          height={56}
        />
      </Link>

      <SocialIcons />

      <p className='mt-6 text-sm text-white'>
        © {new Date().getFullYear()}. Todos os direitos reservados.
      </p>
    </footer>
  );
}
