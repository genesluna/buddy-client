# login

## Visão geral

Rota `/auth/login`. Página de servidor que mostra o título "Bem-vindo" e o `LoginForm` dentro do `HorizontalLayout`.

## Interface

- `LoginPage` (export default): página do App Router. `[page.tsx:LoginPage]`
- `_components`: [README](./_components/README.md). Formulário de login com validação e mensagens de erro da API.
- `_hooks`: [README](./_hooks/README.md). Mutation `useLogin` que grava o usuário no contexto de auth.

## Invariantes

- `page.tsx` não tem `'use client'`. A parte interativa fica em `LoginForm`. `[page.tsx:LoginPage]`

## Efeitos colaterais

- Nenhum. Rede e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/login` (roda os testes das subpastas; `page.tsx` não tem teste próprio).
- `pnpm lint`
- `pnpm validate:architecture`
