# _hooks

## Visão geral

Mutation do login. Faz o `POST /auth/login` e, em seguida, busca o `/me`, que grava a cópia da sessão.

## Interface

- `useLogin(options?: { onSuccess?: (account: CurrentAccount) => void; onError?: (error: Error) => void })`: devolve o `useMutation` do TanStack Query, com `mutationFn` que recebe `AuthRequest` e devolve a conta do `/me`. O `onSuccess` recebe essa conta. `[use-login.ts:useLogin]`
- `SessionNotConfirmedError`: erro do `onError` quando o login deu certo e o `/me` falhou ou voltou `null`. `[use-login.ts:SessionNotConfirmedError]`

## Invariantes

- O `/me` roda dentro da `mutationFn`, com `reloadSession(queryClient)` da entidade `auth`: a mutation fica em `isPending` até ele responder, e o `onSuccess` do chamador só roda com a conta no cache. `[use-login.ts:useLogin]`
- `reloadSession` cancela um `/me` que ainda esteja rodando antes de buscar: ele levaria os cookies da conta anterior, e a busca o reaproveitaria. `[use-login.ts:useLogin]`
- Erro do login não busca o `/me`. `[use-login.ts:useLogin]`
- Os callbacks do chamador ficam num `useRef` atualizado quando `onSuccess` ou `onError` mudam, para a mutation chamar sempre a versão mais recente. `[use-login.ts:useLogin]`

## Efeitos colaterais

- Rede: `POST /auth/login` e `GET /auth/me`, pela entidade `auth`. `[use-login.ts:useLogin]`
- O `/me` com `200` grava a cópia `buddy_session` e põe a conta no cache `['auth', 'me']`. Com `401` ou `403`, apaga a cópia e põe `null` no cache antes do `SessionNotConfirmedError`. `[use-login.ts:useLogin]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/login/_hooks` (testes em `use-login.test.tsx`).
