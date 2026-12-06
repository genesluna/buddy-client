# page-header

## Visão geral

Cabeçalho das páginas do `VerticalLayout`: logo redondo com link para `/` e a navegação. Em telas a partir de `lg` aparece o `MainNav`; abaixo disso, o `HamburgerNav`.

## Interface

- `PageHeader`, exportado por nome no `index.ts` `[index.ts:PageHeader]`. Sem props `[page-header.tsx:PageHeader]`.
- `MainNav({ navLinks, ...props })` `[main-nav.tsx:MainNav]` e `HamburgerNav({ menuLinks, ...props })` `[hamburger-nav.tsx:HamburgerNav]` são internos. Os dois recebem `{ name: string; href: string }[]` e repassam o resto das props ao elemento raiz (`nav` e `div`).

## Invariantes

- Os links ficam fixos no `PageHeader`: `home` (`/`), `sobre` (`/about`), `contato` (`/contact`) e `login` (`/auth/login`) `[page-header.tsx:PageHeader]`. O mesmo array vai para as duas navegações.
- No `MainNav`, o link cujo `name` é `login` (sem diferenciar maiúsculas) vira o botão branco `[main-nav.tsx:MainNav]`. Trocar esse nome tira o destaque.
- O link ativo é sublinhado só quando `usePathname()` é igual ao `href` `[main-nav.tsx:MainNav]` `[hamburger-nav.tsx:HamburgerNav]`. Subrotas não contam: em `/about/equipe`, o link `sobre` não fica sublinhado. No botão branco do `login`, o sublinhado usa a cor do texto (`border-current`).
- Tocar em qualquer link do `HamburgerNav`, inclusive o da página atual, fecha o menu `[hamburger-nav.tsx:HamburgerNav]`.
- `MainNav` e `HamburgerNav` têm `'use client'`. `PageHeader` não tem `[page-header.tsx:PageHeader]`.

## Efeitos colaterais

- Nenhum além de estado local: `HamburgerNav` guarda `isOpen` com `useState` `[hamburger-nav.tsx:HamburgerNav]`, e as duas navegações leem a rota com `usePathname` `[main-nav.tsx:MainNav]`.

## Verificação

- Testes em `main-nav.test.tsx` e `hamburger-nav.test.tsx`. O teste do `VerticalLayout` simula o `PageHeader`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_widgets/page-header`
- Rodar: `pnpm lint`
- Rodar: `pnpm validate:architecture`
