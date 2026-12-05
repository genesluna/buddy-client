# about

## Visão geral

Rota `/about` ("Sobre nós"). Página estática de texto dentro do `VerticalLayout`: apresentação, visão e missão, e perguntas frequentes. Não busca dados.

## Interface

- `metadata`: título "Buddy | Sobre" e descrição "Sobre nós". [page.tsx:metadata]
- `About` (export default, sem props): componente de servidor que renderiza as três seções com texto fixo. [page.tsx:About]

## Invariantes

- Nenhum.

## Efeitos colaterais

- Nenhum.

## Verificação

- Esta pasta não tem testes. Para conferir uma mudança: `pnpm lint` e `pnpm validate:architecture`.
- Quando houver testes: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/about`.
