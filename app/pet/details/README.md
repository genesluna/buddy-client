# details

## Visão geral

Rota `/pet/details`. A página lê o id do pet da query e entrega para `PetDetails`, dentro do `VerticalLayout`. Os dados são buscados no navegador, não no servidor.

## Interface

- `PetDetailsPage` (default, server component async), recebe `searchParams: Promise<{ id: string }>` e renderiza `<PetDetails petId={id} />` [page.tsx:PetDetailsPage].
- `metadata`: título `'Buddy | Detalhes do animal'` [page.tsx:metadata].
- `_components`: [README](./_components/README.md). Galeria, card de dados, card do abrigo e skeletons da página.

## Invariantes

- O id chega pela query `?id=`. O card da lista monta esse link (`pet/details?id=<id>#`) [app/pet/_components/pet-list-card.tsx:PetListCard].

## Efeitos colaterais

- Nenhum nesta página. A busca do pet acontece em `PetDetails` (ver `_components`) [page.tsx:PetDetailsPage].

## Verificação

Esta pasta não tem testes Jest (`pnpm test app/pet/details` sai com "No tests found").

- `pnpm lint`
- `pnpm validate:architecture`
