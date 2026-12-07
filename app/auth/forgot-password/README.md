# forgot-password

## Visão geral

Rota `/auth/forgot-password`. O login leva para cá pelo botão "Esqueci a senha". A pessoa digita o email e recebe um link para `/auth/reset-password?token=`.

## Interface

- `ForgotPasswordPage` (export default): página do App Router que mostra `ForgotPasswordContent` dentro do `HorizontalLayout`. `[page.tsx:ForgotPasswordPage]`
- `metadata`: título "Buddy | Esqueci a senha" e descrição "Peça um link para criar uma nova senha". `[page.tsx:metadata]`
- `_components`: [README](./_components/README.md). Formulário do email e a confirmação depois do envio.
- `_config`: [README](./_config/README.md). Schema Zod `forgotPasswordSchema` e o tipo `ForgotPasswordFormData`.
- `_hooks`: [README](./_hooks/README.md). Mutation `useForgotPassword` sobre `POST /accounts/password/forgot`.

## Invariantes

- Nenhum além dos das subpastas.

## Efeitos colaterais

- Nenhum. Rede e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/forgot-password` (roda os testes das subpastas; `page.tsx` não tem teste próprio).
- `pnpm lint`
- `pnpm validate:architecture`
