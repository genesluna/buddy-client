# layouts

## Visão geral

Os dois esqueletos de página do app. `VerticalLayout` serve às páginas com cabeçalho e rodapé (início, sobre, detalhes do pet). `HorizontalLayout` serve às telas de autenticação, contato e adoção: logo de um lado, conteúdo do outro.

## Interface

- `VerticalLayout` e `HorizontalLayout`, exportados por nome no `index.ts` `[index.ts:VerticalLayout]` `[index.ts:HorizontalLayout]`. Importe de `@/app/_widgets/layouts`.
- `VerticalLayout({ children })` `[vertical-layout.tsx:VerticalLayout]`. Renderiza `PageHeader`, um `main` com `children` e `PageFooter`.
- `HorizontalLayout({ children })` `[horizontal-layout.tsx:HorizontalLayout]`. Renderiza um `header` com `BackButton` e o logo redondo com link para `/`, e um `main` com `children`.

## Invariantes

- `VerticalLayout` devolve um fragmento, sem elemento em volta `[vertical-layout.tsx:VerticalLayout]`. O `main` tem `flex-1`, então quem o envolve define o contêiner.
- `HorizontalLayout` sempre mostra o `BackButton`; não há prop para escondê-lo `[horizontal-layout.tsx:HorizontalLayout]`.
- O `header` do `HorizontalLayout` tem `relative` `[horizontal-layout.tsx:HorizontalLayout]`. O `BackButton` usa `absolute left-8 top-12` e depende disso para ficar no canto do `header` `[back-button.tsx:BackButton]`. Sem o `relative`, o botão passa a se posicionar pela página.
- Os dois arquivos não têm `'use client'` `[vertical-layout.tsx:VerticalLayout]` `[horizontal-layout.tsx:HorizontalLayout]`.

## Efeitos colaterais

- Nenhum direto. No `HorizontalLayout`, o `BackButton` chama `router.back()` no clique, ou vai para `/` numa aba sem página anterior `[horizontal-layout.tsx:HorizontalLayout]`.

## Verificação

- Testes: `horizontal-layout.test.tsx` e `vertical-layout.test.tsx` (com `PageHeader`, `PageFooter`, `BackButton`, `next/image` e `next/link` simulados).
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_widgets/layouts`
