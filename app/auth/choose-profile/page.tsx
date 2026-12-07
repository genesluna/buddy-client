import { Metadata } from 'next';
import { safeRedirectPath } from '@/app/_lib/safe-redirect';
import { HorizontalLayout } from '@/app/_widgets/layouts';
import ChooseProfileContent from './_components/choose-profile-content';

export const metadata: Metadata = {
  title: 'Buddy | Tipo de perfil',
};

interface ChooseProfilePageProps {
  searchParams: Promise<{ redirect?: string | string[] }>;
}

export default async function ChooseProfilePage({ searchParams }: ChooseProfilePageProps) {
  const { redirect } = await searchParams;

  return (
    <HorizontalLayout>
      <ChooseProfileContent redirectTo={safeRedirectPath(redirect)} />
    </HorizontalLayout>
  );
}
