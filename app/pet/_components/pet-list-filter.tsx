'use client';

import { CaretDown, Funnel, MagnifyingGlass } from '@phosphor-icons/react/dist/ssr';
import { useEffect, useId, useRef, useState } from 'react';
import { filterOptions } from '@/app/pet/_config/filter-options';
import { zodResolver } from '@hookform/resolvers/zod';
import { buildSearchParamsPath, cn } from '@/app/_lib/utils';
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
import { SearchParams } from '@/app/_types/props';
import { useRouter } from 'next/navigation';
import { string, z } from 'zod';

const filterSchema = z.object({
  species: string(),
  gender: string(),
  ageRange: string(),
  weightRange: string(),
});

type FilterData = z.infer<typeof filterSchema>;

const ALL_OPTION = '__all__';

export function PetListFilter({ searchParams }: { searchParams: SearchParams }) {
  const { species = '', gender = '', ageRange = '', weightRange = '' } = searchParams;
  const { control, handleSubmit, reset } = useForm<FilterData>({
    mode: 'onChange',
    criteriaMode: 'all',
    resolver: zodResolver(filterSchema),
    defaultValues: { species, gender, ageRange, weightRange },
  });

  const urlPath = buildSearchParamsPath('/', searchParams);
  const submittedRef = useRef<string | null>(null);

  const renderedSearchRef = useRef<string | null>(null);

  useEffect(() => {
    renderedSearchRef.current = window.location.search;
  });

  useEffect(() => {
    const dropUnsubmittedEdits = () => {
      submittedRef.current = null;
      if (window.location.search !== renderedSearchRef.current) {
        reset({ species, gender, ageRange, weightRange });
      }
    };
    window.addEventListener('popstate', dropUnsubmittedEdits);
    return () => window.removeEventListener('popstate', dropUnsubmittedEdits);
  }, [reset, species, gender, ageRange, weightRange]);

  useEffect(() => {
    const committed = submittedRef.current === urlPath;
    submittedRef.current = null;
    if (!committed) {
      reset({ species, gender, ageRange, weightRange });
    }
  }, [reset, urlPath, species, gender, ageRange, weightRange]);

  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const activeCount = [species, gender, ageRange, weightRange].filter(Boolean).length;

  function handleFilter(filterData: FilterData) {
    const searchParamsPath = buildSearchParamsPath('/', filterData);

    submittedRef.current = searchParamsPath;

    setIsOpen(false);
    toggleRef.current?.focus();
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
              value={field.value || ALL_OPTION}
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
                <SelectValue>{field.value || 'Todos'}</SelectValue>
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
    <section className='mt-[-2.25rem] md:mt-[-4.3125rem] rounded-[1.875rem] bg-white px-6 py-4 md:px-[2.5rem] md:py-[1.875rem]'>
      <Button
        ref={toggleRef}
        type='button'
        variant='ghost'
        className='h-10 w-full justify-between rounded-none px-0 text-base text-brand-600 not-disabled:not-aria-disabled:hover:bg-transparent md:hidden'
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className='flex items-center gap-2'>
          <Funnel size={20} />
          {activeCount > 0 ? `Filtros (${activeCount})` : 'Filtros'}
        </span>
        <CaretDown
          size={20}
          className={cn('text-content-200 transition-transform', isOpen && 'rotate-180')}
        />
      </Button>
      <form
        id={panelId}
        onSubmit={handleSubmit(handleFilter)}
        className={cn(
          'h-full w-full items-center gap-8 md:mt-0 md:mb-0 md:flex',
          isOpen ? 'mt-3 mb-2 flex' : 'hidden'
        )}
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
