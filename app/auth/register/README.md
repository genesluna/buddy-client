# register

## Visão geral

Rota `/auth/register`. Página de servidor que mostra o título "Criar conta" e o `RegisterForm` dentro do `HorizontalLayout`.

## Interface

- `RegisterPage` (export default): página do App Router. `[page.tsx:RegisterPage]`
- `_components`: [README](./_components/README.md). Formulário de cadastro que leva para a verificação pendente.
- `_config`: [README](./_config/README.md). Schema Zod `registerSchema` e o tipo `RegisterFormData`.
- `_hooks`: [README](./_hooks/README.md). Mutation `useRegister` sobre `POST /accounts/register`.

## Invariantes

- `page.tsx` não tem `'use client'`. A parte interativa fica em `RegisterForm`. `[page.tsx:RegisterPage]`

## Efeitos colaterais

- Nenhum. Rede e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/register` (roda os testes das subpastas; `page.tsx` não tem teste próprio).
- `pnpm lint`
- `pnpm validate:architecture`
