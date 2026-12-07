# _hooks

## Visão geral

Hooks React compartilhados entre features. Hoje só há um, usado em `app/pet/details/_components/pet-details.tsx`.

## Interface

- `useScrollTop()`: rola a janela para o topo na montagem e devolve `null`. [use-scroll-top.ts:useScrollTop]

## Invariantes

- Roda uma vez por montagem (`useEffect` com dependências vazias). [use-scroll-top.ts:useScrollTop]
- O arquivo não tem `'use client'`: só funciona chamado de um componente cliente. [use-scroll-top.ts:useScrollTop]

## Efeitos colaterais

- `window.scrollTo(0, 0)` na montagem. [use-scroll-top.ts:useScrollTop]

## Verificação

- Não há testes nesta pasta.
- Rodar: `pnpm lint` e `pnpm validate:architecture`
