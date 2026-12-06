import { HorizontalLayout } from '@/app/_widgets/layouts';
import { Metadata } from 'next';
import PetAdoptionForm from './_components/pet-adoption-form';

export const metadata: Metadata = {
  title: 'Buddy | Adoção',
  description: 'Solicitação de adoção',
};

type QueryValue = string | string[] | undefined;

interface AdoptionPageProps {
  searchParams: Promise<{
    id?: QueryValue;
    name?: QueryValue;
    gender?: QueryValue;
  }>;
}

function firstValue(value: QueryValue): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

export default async function AdoptionPage({ searchParams }: AdoptionPageProps) {
  const params = await searchParams;
  const id = firstValue(params.id);
  const name = firstValue(params.name).trim();
  const gender = firstValue(params.gender);
  const title = name
    ? `Adote ${gender === 'Macho' ? 'o' : 'a'} ${name}`
    : 'Adote um pet';

  return (
    <HorizontalLayout>
      <h1 className='text-3xl font-bold text-brand-600 sm:text-4xl'>{title}</h1>
      <p className='mt-2 max-w-[467px] text-content-300 sm:text-lg'>
        Faça sua solicitação e entraremos em contato o mais rápido possível.
      </p>
      <PetAdoptionForm petId={id} />
    </HorizontalLayout>
  );
}
