'use client';

import { MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { filterOptions } from '@/app/pet/_config/filter-options';
import { zodResolver } from '@hookform/resolvers/zod';
import { buildSearchParamsPath } from '@/app/_lib/utils';
import { Button } from '@/app/_components/ui/button';
import { Field, FieldLabel } from '@/app/_components/ui/field';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/app/_components/ui/select';
import { Controller, useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import { string, z } from 'zod';

const filterSchema = z.object({
  species: string(),
  gender: string(),
  ageRange: string(),
  weightRange: string(),
});

type FilterData = z.infer<typeof filterSchema>;

// Radix Select reserves the empty string for "no value", so the "Todos" item needs a
// value of its own; it maps back to '' (no filter) in the form.
const ALL_OPTION = '__all__';

export function PetListFilter() {
  const { control, handleSubmit } = useForm<FilterData>({
    mode: 'onChange',
    criteriaMode: 'all',
    resolver: zodResolver(filterSchema),
    defaultValues: { species: '', gender: '', ageRange: '', weightRange: '' },
  });

  const router = useRouter();

  function handleFilter(filterData: FilterData) {
    const searchParamsPath = buildSearchParamsPath('/', filterData);

    router.push(searchParamsPath);
  }

  function renderFilter(filter: (typeof filterOptions)[number]) {
    const triggerId = `filter-${filter.name}`;

    return (
      <Field key={filter.name} className='w-full gap-0'>
        <FieldLabel htmlFor={triggerId} className='ms-2 leading-6'>
          {filter.label}
        </FieldLabel>
        <Controller
          name={filter.name as keyof FilterData}
          control={control}
          render={({ field }) => (
            <Select
              value={field.value}
              onValueChange={(value) =>
                field.onChange(value === ALL_OPTION ? '' : value)
              }
            >
              <SelectTrigger
                id={triggerId}
                ref={field.ref}
                onBlur={field.onBlur}
                className='text-sm sm:text-base'
              >
                <SelectValue placeholder={filter.placeHolder} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_OPTION}>Todos</SelectItem>
                {filter.options.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </Field>
    );
  }

  return (
    <section className='mt-[-4.3125rem] flex items-center justify-between rounded-[1.875rem] bg-white px-[2.5rem] py-[1.875rem]'>
      <form
        onSubmit={handleSubmit(handleFilter)}
        className='flex h-full w-full items-center gap-8'
      >
        <div className='2xl-gap-6 flex h-full w-full flex-col items-end justify-between gap-3 md:gap-3 lg:gap-4 xl:gap-5 2xl:flex-row'>
          <div className='2xl-gap-6 flex w-full gap-3 md:gap-3 lg:gap-4 xl:gap-5'>
            {filterOptions.slice(0, 2).map(renderFilter)}
          </div>
          <div className='2xl-gap-6 flex w-full gap-3 md:gap-3 lg:gap-4 xl:gap-5'>
            {filterOptions.slice(2, 4).map(renderFilter)}
          </div>
          <Button
            type='submit'
            className='w-full 2xl:min-w-40 2xl:max-w-40'
          >
            <MagnifyingGlass size={24} />
            Pesquisar
          </Button>
        </div>
      </form>
    </section>
  );
}
