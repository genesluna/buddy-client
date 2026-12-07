# _hooks

## Visão geral

Mutation que confirma o email com o token recebido.

## Interface

- `useConfirmEmail(options?: { onSuccess?: () => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `ConfirmEmailRequest`. `[use-confirm-email.ts:useConfirmEmail]`

## Invariantes

- O `onSuccess` do chamador não recebe argumentos. `[use-confirm-email.ts:useConfirmEmail]`

## Efeitos colaterais

- Chama `confirmEmailVerification` de `@/app/_entities/account/mutations`, que faz `POST /accounts/verifications/confirm`. `[use-confirm-email.ts:useConfirmEmail]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verify-email/_hooks` (testes em `use-confirm-email.test.tsx`).
