# pet

## Visão geral

Tipos do pet, as opções do TanStack Query para ler a lista e o detalhe na API e as chaves de cache. `PetsList` e `PetDetails` de `app/pet` usam `petQueries` direto com `useInfiniteQuery` e `useQuery`. Não há `index.ts`: importe direto do arquivo.

## Interface

- `Pet`: `id`, `name`, `birthDate` (`string | null`: o banco aceita pet sem data), `specie`, `gender`, `weight`, `description`, `location`, `avatar` (`string | null`), `images` e `shelterResponseCompact` (um `Shelter`). A API aceita pet sem foto. [model.ts:Pet]
- `PetImage` (`imageUrl: string | null`), `PetPage`, `PetInfiniteResponse` (`data`, `currentPage`, `nextPage`). [model.ts:PetImage] [model.ts:PetInfiniteResponse]
- `petQueries.list(filters: SearchParams, pageLimit: number)`: `infiniteQueryOptions` de `GET /pets` com os filtros, `page`, `size: pageLimit` e `sort: 'createDate,asc'` em `params`. Cada página vira um `PetInfiniteResponse`. [queries.ts:petQueries]
- `petQueries.detail(id: string)`: `queryOptions` de `GET /pets?id={id}`. Devolve `Pet`, ou `null` quando a API não manda `_embedded` (nenhum pet com esse id). [queries.ts:petQueries]
- `PET_QUERY_KEYS`: `all`, `lists()`, `list(filters, pageLimit)`, `details()`, `detail(id)`, todas começando com `'pets'`. [query-keys.ts:PET_QUERY_KEYS]
- `PET_PUBLIC_QUERY_KEYS`: igual a `PET_QUERY_KEYS.all`. [query-keys.ts:PET_PUBLIC_QUERY_KEYS]
- `mutations.ts` não exporta nada; só tem um comentário. [mutations.ts]

## Invariantes

- Os filtros vazios (`undefined` e `''`) saem antes de entrar na chave e nos `params`: `{}` e `{ species: '' }` dão a mesma chave e o mesmo pedido. [queries.ts:withoutEmptyFilters]
- A chave da lista inclui `pageLimit`, porque ele muda o `size` de cada página. [query-keys.ts:PET_QUERY_KEYS]
- `nextPage` é `number + 1` enquanto `number + 1 < totalPages`, senão `null`. Sem `_embedded`, a página vem com `data: []`; sem `page`, com `nextPage: null` e `currentPage` igual ao `pageParam` pedido (`PetsList` usa `currentPage` como `key`). [queries.ts:fetchPetsPage]
- As chaves começam com `'pets'`, e o logout do `AuthProvider` preserva no cache justamente as queries com esse prefixo. Mudar o prefixo faz a lista de pets sumir no logout. [query-keys.ts:PET_PUBLIC_QUERY_KEYS]

## Efeitos colaterais

- Rede: um `GET` à API por página ou por detalhe, pela instância `api` de `app/_lib/api` (refresh no 401 e timeout de 30 s). [queries.ts:fetchPetsPage] [queries.ts:fetchPetById]

## Verificação

- Testes em `queries.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/pet`
