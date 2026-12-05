# pet

## Visão geral

Tipos do pet, leitura da lista e do detalhe na API e as chaves de cache do React Query. O hook `app/pet/_hooks/use-pet-data.ts` usa `fetchPetsInfinite`, `fetchPetById` e `PET_QUERY_KEYS`. Não há `index.ts`: importe direto do arquivo.

## Interface

- `Pet`: `id`, `name`, `birthDate`, `specie`, `gender`, `weight`, `description`, `location`, `avatar`, `images` e `shelterResponseCompact` (um `Shelter`). [model.ts:Pet]
- `PetImage`, `PetPage`, `PetInfiniteResponse` (`data`, `currentPage`, `nextPage`). [model.ts:PetInfiniteResponse]
- `fetchPets(params)`: `GET /pets{params}`, devolve `_embedded.pets`. Nenhuma tela usa; só os testes. [queries.ts:fetchPets]
- `fetchPetsInfinite(pageParam, searchParams, pageLimit)`: `GET /pets{searchParams}&page=..&size=..&sort=createDate,asc`. [queries.ts:fetchPetsInfinite]
- `fetchPetById(id)`: `GET /pets?id={id}`, devolve um array. [queries.ts:fetchPetById]
- `PET_QUERY_KEYS`: `all`, `lists()`, `list(params)`, `details()`, `detail(id)`, todas começando com `'pets'`. [query-keys.ts:PET_QUERY_KEYS]
- `PET_PUBLIC_QUERY_KEYS`: igual a `PET_QUERY_KEYS.all`. [query-keys.ts:PET_PUBLIC_QUERY_KEYS]
- `mutations.ts` não exporta nada; só tem um comentário. [mutations.ts]

## Invariantes

- `fetchPetsInfinite` concatena `&page=` direto em `searchParams`, então `searchParams` precisa já ter o `?`. `buildSearchParamsPath` de `app/_lib` garante isso. [queries.ts:fetchPetsInfinite]
- `nextPage` é `number + 1` enquanto `number + 1 < totalPages`, senão `null`. [queries.ts:fetchPetsInfinite]
- As chaves começam com `'pets'`, e o logout do `AuthProvider` preserva no cache justamente as queries com esse prefixo. Mudar o prefixo faz a lista de pets sumir no logout. [query-keys.ts:PET_PUBLIC_QUERY_KEYS]

## Efeitos colaterais

- Rede: um `GET` à API por chamada. [queries.ts:fetchPets] [queries.ts:fetchPetsInfinite] [queries.ts:fetchPetById]

## Verificação

- Testes em `queries.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/pet`
