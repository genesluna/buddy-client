# reset-password

## Visão geral

Rota `/auth/reset-password?token=`. O link do email de "esqueci a senha" abre esta tela, onde a pessoa cria uma nova senha.

## Interface

- `ResetPasswordPage` (export default): página do App Router que envolve `ResetPasswordContent` em `Suspense` dentro do `HorizontalLayout`. `[page.tsx:ResetPasswordPage]`
- `LoadingFallback` (não exportado): fallback do `Suspense` com o título "Crie uma nova senha" e "Carregando...". `[page.tsx:LoadingFallback]`
- `metadata`: título "Buddy | Nova senha" e descrição "Crie uma nova senha para a sua conta". `[page.tsx:metadata]`
- `_components`: [README](./_components/README.md). Formulário da nova senha e a tela de link inválido.
- `_config`: [README](./_config/README.md). Schema Zod `resetPasswordSchema` e o tipo `ResetPasswordFormData`.
- `_hooks`: [README](./_hooks/README.md). Mutation `useResetPassword` sobre `POST /accounts/password/reset`.

## Invariantes

- O `Suspense` em volta de `ResetPasswordContent` precisa ficar, porque o componente usa `useSearchParams`. `[page.tsx:ResetPasswordPage]`
- O caminho `/auth/reset-password?token=` é o que o back-end põe no email (`forgot-password.url` no `buddy-api`). Mudar a rota quebra os links já enviados.

## Efeitos colaterais

- Nenhum. Rede, toast e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/reset-password` (roda os testes das subpastas; `page.tsx` não tem teste próprio).
- `pnpm lint`
- `pnpm validate:architecture`
