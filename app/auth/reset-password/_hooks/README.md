# _hooks

## Visão geral

Mutation que grava a nova senha com o token do link.

## Interface

- `useResetPassword(options?: { onSuccess?: () => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `ResetPasswordRequest`. `[use-reset-password.ts:useResetPassword]`

## Invariantes

- O `onSuccess` do chamador não recebe argumentos. `[use-reset-password.ts:useResetPassword]`

## Efeitos colaterais

- Chama `resetPassword` de `@/app/_entities/account/mutations`, que faz `POST /accounts/password/reset`. `[use-reset-password.ts:useResetPassword]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/reset-password/_hooks` (testes em `use-reset-password.test.tsx`).
