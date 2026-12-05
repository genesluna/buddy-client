# _hooks

## Visão geral

Hooks do TanStack Query que ligam as telas de pet às funções de leitura de `app/_entities/pet/queries.ts`. Usados pela lista da home e pela página de detalhes.

## Interface

- `useFetchPetsListInfinite(searchParamsPath: string, pageLimit: number)`: `useInfiniteQuery` paginado sobre `fetchPetsInfinite`, começando na página 0 [use-pet-data.ts:useFetchPetsListInfinite].
- `useFetchPetById(petId: string)`: `useQuery` sobre `fetchPetById`, que devolve `Pet[]` [use-pet-data.ts:useFetchPetById].

## Invariantes

- A lista só busca quando `pageLimit > 0` (`enabled: pageLimit > 0`) [use-pet-data.ts:useFetchPetsListInfinite].
- A próxima página é `lastPage.nextPage`; `null` encerra a paginação [use-pet-data.ts:useFetchPetsListInfinite].
- `searchParamsPath` precisa começar com `?`, porque `fetchPetsInfinite` concatena `&page=...&size=...` logo depois dele [app/_entities/pet/queries.ts:fetchPetsInfinite].
- A busca por id só roda com `petId` não vazio (`enabled: !!petId`) [use-pet-data.ts:useFetchPetById].
- As chaves de cache vêm de `PET_QUERY_KEYS.list(searchParamsPath)` e `PET_QUERY_KEYS.detail(petId)`. Invalidar por essas chaves atinge estes hooks [use-pet-data.ts:useFetchPetsListInfinite].

## Efeitos colaterais

- `GET /pets<searchParamsPath>&page=<n>&size=<pageLimit>&sort=createDate,asc` [app/_entities/pet/queries.ts:fetchPetsInfinite].
- `GET /pets?id=<petId>` [app/_entities/pet/queries.ts:fetchPetById].
- Os resultados ficam no cache do TanStack Query [use-pet-data.ts:useFetchPetsListInfinite].
- Nenhum dos dois hooks define `retry`, e o `ReactQueryProvider` só define `staleTime`. Vale o padrão do TanStack Query: 3 novas tentativas antes do erro [use-pet-data.ts:useFetchPetById].

## Verificação

Esta pasta não tem testes Jest (`pnpm test app/pet/_hooks` sai com "No tests found").

- `pnpm lint`
- `pnpm validate:architecture`
