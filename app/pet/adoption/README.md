# adoption

## Visão geral

Rota `/pet/adoption`. Mostra o título "Adote o/a <nome>" e o formulário de pedido de adoção dentro do `HorizontalLayout`.

## Interface

- `AdoptionPage` (default, server component async), recebe `searchParams: Promise<{ id, name, gender }>` e renderiza `<PetAdoptionForm petId={id} />` [page.tsx:AdoptionPage].
- `_components`: [README](./_components/README.md). Formulário de adoção com validação Zod, ainda sem envio.

## Invariantes

- `id`, `name` e `gender` chegam pela query. O botão "Solicitar adoção" do card de detalhes monta esses parâmetros [app/pet/details/_components/pet-details-card.tsx:PetDetailsCard].
- O artigo do título é "o" só quando `gender === 'Macho'`; qualquer outro valor, inclusive ausente, vira "a" [page.tsx:AdoptionPage].

## Efeitos colaterais

- Nenhum [page.tsx:AdoptionPage].

## Verificação

Esta pasta não tem testes Jest (`pnpm test app/pet/adoption` sai com "No tests found").

- `pnpm lint`
- `pnpm validate:architecture`
