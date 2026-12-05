# _hooks

## Visão geral

Mutation do login. Liga a chamada `login` da entidade de auth ao contexto de autenticação.

## Interface

- `useLogin(options?: { onSuccess?: () => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `AuthRequest`. `[use-login.ts:useLogin]`

## Invariantes

- Precisa estar dentro do `AuthProvider`: usa `useAuth`, que lança erro fora dele. `[use-login.ts:useLogin]`
- Os callbacks do chamador ficam num `useRef` atualizado quando `onSuccess` ou `onError` mudam, para a mutation chamar sempre a versão mais recente. `[use-login.ts:useLogin]`
- No sucesso, `setAuthUser` roda antes do `onSuccess` do chamador. `[use-login.ts:useLogin]`

## Efeitos colaterais

- Chama `login` de `@/app/_entities/auth`, que faz `POST /auth/login`. `[use-login.ts:useLogin]`
- No sucesso, chama `setAuthUser(data)`, que guarda os perfis no estado de auth e no `localStorage` (por `saveUser`). `[use-login.ts:useLogin]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/login/_hooks` (testes em `use-login.test.tsx`).
