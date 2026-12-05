# verification-pending

## Visão geral

Rota `/auth/verification-pending`. É para onde o cadastro leva, com `?email=` na URL. Mostra o aviso de verificação pendente e permite reenviar o email.

## Interface

- `VerificationPendingPage` (export default): página do App Router que envolve `VerificationPendingContent` em `Suspense` dentro do `HorizontalLayout`. `[page.tsx:VerificationPendingPage]`
- `LoadingFallback` (não exportado): fallback do `Suspense` com o título "Verifique seu email" e "Carregando...". `[page.tsx:LoadingFallback]`
- `_components`: [README](./_components/README.md). Tela de verificação pendente com o formulário de reenvio.
- `_config`: [README](./_config/README.md). Schema Zod `resendSchema` e o tipo `ResendFormData`.
- `_hooks`: [README](./_hooks/README.md). Mutation `useResendVerification` sobre `POST /accounts/verifications/request`.

## Invariantes

- O `Suspense` em volta de `VerificationPendingContent` precisa ficar, porque o componente usa `useSearchParams`. `[page.tsx:VerificationPendingPage]`

## Efeitos colaterais

- Nenhum. Rede, toast e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verification-pending` (roda os testes das subpastas; `page.tsx` não tem teste próprio).
- `pnpm lint`
- `pnpm validate:architecture`
