import { Metadata } from 'next';
import { HorizontalLayout } from '@/app/_widgets/layouts';
import ForgotPasswordContent from './_components/forgot-password-content';

export const metadata: Metadata = {
  title: 'Buddy | Esqueci a senha',
  description: 'Peça um link para criar uma nova senha',
};

export default function ForgotPasswordPage() {
  return (
    <HorizontalLayout>
      <ForgotPasswordContent />
    </HorizontalLayout>
  );
}
