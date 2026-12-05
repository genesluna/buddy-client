# _types

## Visão geral

Tipos TypeScript compartilhados que não pertencem a uma entidade. Só tipos, sem código que roda.

## Interface

- `SearchParams`: filtros da lista de pets (`ageRange`, `weightRange`, `gender`, `species`), todos opcionais, e os campos `page` e `size`, que hoje ninguém preenche (a paginação vem do `fetchPetsInfinite`). Usado por `buildSearchParamsPath` e `pickPetFilters` de `app/_lib/utils.ts` e por `pet-list-filter.tsx` e `pets-list.tsx` de `app/pet/_components`. [props.ts:SearchParams]

## Invariantes

Nenhum.

## Efeitos colaterais

Nenhum.

## Verificação

- Não há testes nesta pasta.
- Rodar: `pnpm lint` e `pnpm validate:architecture`
