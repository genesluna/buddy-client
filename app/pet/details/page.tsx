import PetDetails from '@/app/pet/details/_components/pet-details';
import { VerticalLayout } from '@/app/_widgets/layouts';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';

export const metadata: Metadata = {
  title: 'Buddy | Detalhes do animal',
  description: 'Detalhes do animal',
};

export default async function PetDetailsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string | string[] }>;
}) {
  const { id } = await searchParams;
  const parsedId = z.string().uuid().safeParse(id);

  if (!parsedId.success) {
    notFound();
  }

  return (
    <VerticalLayout>
      <PetDetails petId={parsedId.data} />
    </VerticalLayout>
  );
}
