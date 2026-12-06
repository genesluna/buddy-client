# _hooks

## Visão geral

Mutation que pede o email com o link para criar uma nova senha.

## Interface

- `useForgotPassword(options?: { onSuccess?: () => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `ForgotPasswordRequest`. `[use-forgot-password.ts:useForgotPassword]`

## Invariantes

- O `onSuccess` do chamador não recebe argumentos. `[use-forgot-password.ts:useForgotPassword]`

## Efeitos colaterais

- Chama `requestPasswordReset` de `@/app/_entities/account/mutations`, que faz `POST /accounts/password/forgot`. `[use-forgot-password.ts:useForgotPassword]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/forgot-password/_hooks` (testes em `use-forgot-password.test.tsx`).
