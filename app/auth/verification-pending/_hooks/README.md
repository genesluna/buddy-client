# _hooks

## Visão geral

Mutation que pede um novo email de verificação.

## Interface

- `useResendVerification(options?: { onSuccess?: () => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `ResendVerificationRequest`. `[use-resend-verification.ts:useResendVerification]`

## Invariantes

- O `onSuccess` do chamador não recebe argumentos. `[use-resend-verification.ts:useResendVerification]`

## Efeitos colaterais

- Chama `requestEmailVerification` de `@/app/_entities/account/mutations`, que faz `POST /accounts/verifications/request`. `[use-resend-verification.ts:useResendVerification]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verification-pending/_hooks` (testes em `use-resend-verification.test.tsx`).
