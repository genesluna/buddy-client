import { HorizontalLayout } from '@/app/_widgets/layouts';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import AdoptionGate from './_components/adoption-gate';

export const metadata: Metadata = {
  title: 'Buddy | Adoção',
  description: 'Pedido de adoção',
};

interface AdoptionPageProps {
  searchParams: Promise<{ id?: string | string[] }>;
}

export default async function AdoptionPage({ searchParams }: AdoptionPageProps) {
  const { id } = await searchParams;
  const parsedId = z.string().uuid().safeParse(id);

  if (!parsedId.success) {
    notFound();
  }

  return (
    <HorizontalLayout>
      <AdoptionGate petId={parsedId.data} />
    </HorizontalLayout>
  );
}
