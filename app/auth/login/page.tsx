import { safeRedirectPath } from '@/app/_lib/safe-redirect';
import { HorizontalLayout } from '@/app/_widgets/layouts';
import LoginForm from '@/app/auth/login/_components/login-form';

interface LoginPageProps {
  searchParams: Promise<{ redirect?: string | string[] }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { redirect } = await searchParams;

  return (
    <HorizontalLayout>
      <h1 className='text-3xl font-bold text-brand-600 sm:text-4xl'>Bem-vindo</h1>
      <p className='mt-2 text-content-300 sm:text-lg'>Acesse a sua conta</p>
      <LoginForm redirectTo={safeRedirectPath(redirect)} />
    </HorizontalLayout>
  );
}
