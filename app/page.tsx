import { PetListFilter } from '@/app/pet/_components/pet-list-filter';
import { VerticalLayout } from '@/app/_widgets/layouts';
import PetsList from '@/app/pet/_components/pets-list';
import { pickPetFilters } from './_lib/utils';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const resolvedParams = pickPetFilters(await searchParams);
  return (
    <VerticalLayout>
      <PetListFilter searchParams={resolvedParams} />
      <PetsList searchParams={resolvedParams} />
    </VerticalLayout>
  );
}
