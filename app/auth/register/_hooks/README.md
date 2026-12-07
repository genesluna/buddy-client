# _hooks

## Visão geral

Mutation do cadastro de conta.

## Interface

- `useRegister(options?: { onSuccess?: (data: AccountRequest) => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `AccountRequest`. `[use-register.ts:useRegister]`

## Invariantes

- O `onSuccess` do chamador recebe os dados enviados (as `variables` da mutation), não a resposta: `registerAccount` devolve `void`. `[use-register.ts:useRegister]`

## Efeitos colaterais

- Chama `registerAccount` de `@/app/_entities/account/mutations`, que faz `POST /accounts/register`. `[use-register.ts:useRegister]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/register/_hooks` (testes em `use-register.test.tsx`).
