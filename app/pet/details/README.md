# details

## Visão geral

Rota `/pet/details`. A página lê o id do pet da query e entrega para `PetDetails`, dentro do `VerticalLayout`. Os dados são buscados no navegador, não no servidor.

## Interface

- `PetDetailsPage` (default, server component async), recebe `searchParams: Promise<{ id?: string | string[] }>`. Sem `id`, com um `id` que não é UUID ou com `id` repetido na query, chama `notFound()` (resposta `404`); senão renderiza `<PetDetails petId={id} />` [page.tsx:PetDetailsPage].
- `metadata`: título `'Buddy | Detalhes do animal'` e descrição `'Detalhes do animal'` [page.tsx:metadata].
- `_components`: [README](./_components/README.md). Galeria, card de dados, botão de adoção, card do abrigo e skeletons da página.

## Invariantes

- O id chega pela query `?id=`. O card da lista monta esse link (`/pet/details?id=<id>#`) [app/pet/_components/pet-list-card.tsx:PetListCard].

## Efeitos colaterais

- Nenhum nesta página. A busca do pet acontece em `PetDetails`, e a leitura do `/me` (só para quem tem a cópia `buddy_session`) acontece em `AdoptionButton` (ver `_components`) [page.tsx:PetDetailsPage].

## Verificação

Testes em `page.test.tsx` (id ausente, id que não é UUID e id válido) e em `_components`.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/details`
