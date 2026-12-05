# auth

## Visão geral

Login, logout e o estado de quem está logado. O token fica em cookies httpOnly que o back-end grava; o front guarda só os perfis do usuário no `localStorage`, para a tela saber quem está logado. O `AuthProvider` é montado em `app/layout.tsx`, dentro do `ReactQueryProvider`.

## Interface

- `AuthRequest`, `AuthResponse`, `ProfileResponse`: corpos do login. `AuthResponse` traz só `profiles`. [model.ts:AuthResponse]
- `ProfileType`: `'SHELTER' | 'ADOPTER' | 'ADMIN'`. [model.ts:ProfileType]
- `login(credentials)`: `POST /auth/login`, devolve `AuthResponse`. [mutations.ts:login]
- `logout()`: `POST /auth/logout`. [mutations.ts:logout]
- `AuthProvider`: contexto com `user`, `isAuthenticated`, `isLoading`, `storageError`, `setAuthUser`, `clearAuthState` e `clearStorageError`. [auth-context.tsx:AuthProvider]
- `AuthContextValue`: tipo do valor do contexto, que o `useAuth` devolve. [auth-context.tsx:AuthContextValue]
- `AuthContext`, `AuthUser` (igual a `StoredUser`). [auth-context.tsx:AuthContext] [auth-context.tsx:AuthUser]
- `useAuth()`: lê o contexto. [use-auth.ts:useAuth]
- `useLogout({ redirectTo, onError })`: `useMutation` que chama `logout`. [use-logout.ts:useLogout]
- `StoredUser`, `GetStoredUserResult`, `UserStorageError`: tipos e erro do armazenamento local. [user-storage.ts:StoredUser] [user-storage.ts:UserStorageError]
- `getStoredUser`, `saveUser`, `clearStoredUser` existem em `user-storage.ts`, mas `index.ts` não os reexporta; só o `AuthProvider` os usa. [user-storage.ts:getStoredUser] [index.ts]

## Invariantes

- `useAuth` lança `Error('useAuth must be used within an AuthProvider')` fora do provider. [use-auth.ts:useAuth]
- `isAuthenticated` é só `!!user`, e `user` vem do `localStorage`. Não é prova de sessão válida: quem decide é o back-end, pelos cookies. [auth-context.tsx:AuthProvider]
- `isLoading` começa `true` e vira `false` depois da primeira leitura do `localStorage`, num `useEffect`. No servidor e no primeiro render, `user` é sempre `null`. [auth-context.tsx:AuthProvider]
- `setAuthUser` guarda só `profiles` da resposta. Se o `localStorage` falhar, o usuário fica logado em memória e `storageError` recebe o erro. [auth-context.tsx:setAuthUser]
- `clearAuthState` cancela todas as queries e remove do cache as de chave textual, exceto as cujo primeiro elemento é exatamente `'pets'` (`PET_PUBLIC_QUERY_KEYS`; uma chave `['petsFavoritos']` é removida). Uma query nova que seja pública precisa entrar nessa lista para sobreviver ao logout. [auth-context.tsx:clearAuthState] [auth-context.tsx:PUBLIC_QUERY_KEYS]
- O provider escuta o evento `auth:logout` na `window` e chama `clearAuthState`. Quem dispara é o interceptor de `app/_lib/api` quando o refresh falha. [auth-context.tsx:AuthProvider]
- Logout à prova de falha: `useLogout` limpa o estado local e redireciona tanto no sucesso quanto no erro da API. No erro, também chama `reportError` e o `onError` de quem usa. [use-logout.ts:useLogout]
- `useLogout` guarda as opções num `ref`, então o `onError` e o `redirectTo` usados são os do último render. [use-logout.ts:optionsRef]
- O dado lido do `localStorage` passa por validação: `profiles` precisa ser array, e cada perfil precisa de `name` não vazio, `description` texto e `profileType` válido. Dado inválido ou JSON quebrado é apagado e volta como `error`. [user-storage.ts:isValidStoredUser] [user-storage.ts:isProfileResponse]
- Fora do navegador, `getStoredUser` devolve `{ data: null }`, `saveUser` devolve falha e `clearStoredUser` não faz nada. [user-storage.ts:isClient]
- Se `ProfileResponse` ganhar campo obrigatório, `isProfileResponse` precisa ser atualizado junto, ou dado salvo continua passando sem ele. [user-storage.ts:isProfileResponse]

## Efeitos colaterais

- Rede: `POST /auth/login` e `POST /auth/logout` pela instância `api`. [mutations.ts:login] [mutations.ts:logout]
- `localStorage`, chave `buddy_user`: lido na montagem do provider, gravado em `setAuthUser`, apagado em `clearAuthState` e quando o dado lido é inválido. [user-storage.ts:USER_STORAGE_KEY]
- Cache do React Query: `clearAuthState` chama `cancelQueries` e `removeQueries`. [auth-context.tsx:clearAuthState]
- Listener `auth:logout` na `window`, removido na desmontagem. [auth-context.tsx:AuthProvider]
- Navegação: `router.push(redirectTo)` depois do logout, se `redirectTo` vier. [use-logout.ts:useLogout]
- `console.error` só com `NODE_ENV === 'development'`, quando a leitura do `localStorage` falha ou o JSON salvo está quebrado. [user-storage.ts:isDevelopment]

## Verificação

- Testes em `auth-context.test.tsx`, `mutations.test.ts`, `use-auth.test.ts`, `use-logout.test.tsx` e `user-storage.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/auth`
