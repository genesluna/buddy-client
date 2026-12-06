# adoption

## Visão geral

Rota `/pet/adoption`. Mostra o título "Adote o/a <nome>" (ou "Adote um pet" sem nome), um parágrafo de apoio e o formulário de pedido de adoção dentro do `HorizontalLayout`.

## Interface

- `AdoptionPage` (default, server component async), recebe `searchParams: Promise<{ id?, name?, gender? }>` (cada um `string | string[]`) e renderiza `<PetAdoptionForm petId={id} />` [page.tsx:AdoptionPage].
- `metadata`: título da aba "Buddy | Adoção" e descrição "Solicitação de adoção" [page.tsx:metadata].
- `_components`: [README](./_components/README.md). Formulário de adoção com validação Zod, ainda sem envio.

## Invariantes

- `id`, `name` e `gender` chegam pela query. O botão "Solicitar adoção" do card de detalhes monta esses parâmetros [app/pet/details/_components/pet-details-card.tsx:PetDetailsCard].
- Com chave repetida na query, vale o primeiro valor. Sem `id`, o formulário recebe `''` [page.tsx:AdoptionPage].
- Sem `name` (ou só com espaços), o título é "Adote um pet". Com nome, o artigo é "o" só quando `gender === 'Macho'`; qualquer outro valor, inclusive ausente, vira "a" [page.tsx:AdoptionPage].

## Efeitos colaterais

- Nenhum [page.tsx:AdoptionPage].

## Verificação

Testes em `page.test.tsx`.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/adoption`

- `pnpm lint`
- `pnpm validate:architecture`
