# _config

## Visão geral

Configuração estática dos filtros da lista de pets: rótulo, nome do parâmetro de URL e opções de cada filtro.

## Interface

- `filterOptions`: lista de `{ label, name, options }` para `species`, `gender`, `ageRange` e `weightRange` [filter-options.ts:filterOptions].

## Invariantes

- Cada `name` precisa ser uma chave do `filterSchema` de `PetListFilter`, que faz `filter.name as keyof FilterData` sem checar [app/pet/_components/pet-list-filter.tsx:renderFilter].
- `PetListFilter` mostra só os quatro primeiros itens (`slice(0, 2)` e `slice(2, 4)`). Um quinto filtro não aparece sem mudar o componente [app/pet/_components/pet-list-filter.tsx:PetListFilter].
- As opções (por exemplo `'Cão'`, `'0-1 anos'`, `'30+ kg'`) vão para a URL e para a API exatamente como estão escritas. Elas batem letra por letra com as descrições dos enums do back-end, por isso não podem ser reescritas [filter-options.ts:filterOptions].

## Efeitos colaterais

- Nenhum.

## Verificação

Esta pasta não tem testes próprios. Os filtros são exercitados pelo teste de `PetListFilter`.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/_components`
- `pnpm lint`
- `pnpm validate:architecture`
