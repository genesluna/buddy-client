# api

## Visão geral

A instância do axios que as entidades usam para falar com a API, com o refresh de sessão no 401. Hoje `account` e `auth` usam esta instância; `pet` usa o `axios` padrão.

## Interface

- `default` (`api`): instância com `baseURL` vinda de `NEXT_PUBLIC_API_URL`, `withCredentials: true`, `timeout: 30000` e `Content-Type: application/json`. [axios-instance.ts:api] [axios-instance.ts:baseAxiosConfig]
- `refreshApi`: outra instância com a mesma configuração e sem o interceptor. [axios-instance.ts:refreshApi]

## Invariantes

- `getApiUrl` roda na importação do módulo e lança erro se `NEXT_PUBLIC_API_URL` estiver vazia. Por isso o Jest precisa da variável no comando. [axios-instance.ts:getApiUrl]
- `next.config.mjs` troca `NEXT_PUBLIC_API_URL` por `/backend` em todos os bundles (do navegador e do servidor) quando ela é uma URL `http(s)`, e reescreve `/backend/*` para a API. A `baseURL` é então relativa, e código de servidor não alcança a API por ela. [axios-instance.ts:getApiUrl]
- Num 401, a requisição é marcada com `_retry`, o interceptor chama `POST /auth/refresh` por `refreshApi` e repete a requisição original. Uma requisição que já tem `_retry` não tenta de novo. [axios-instance.ts:api.interceptors.response]
- Enquanto um refresh está em andamento (`isRefreshing`), outros 401 entram em `failedQueue` e são repetidos ou rejeitados juntos quando o refresh termina. [axios-instance.ts:processQueue]
- O refresh vai por `refreshApi` para que um 401 do próprio `/auth/refresh` não dispare outro refresh em laço. Não troque por `api`. [axios-instance.ts:refreshApi]
- `isRefreshing` e `failedQueue` são estado do módulo, compartilhado por todas as chamadas. O módulo é para uso no navegador. [axios-instance.ts:isRefreshing]
- Erro sem `config` e erro que não é 401 voltam sem mudança. [axios-instance.ts:api.interceptors.response]

## Efeitos colaterais

- Rede: `POST /auth/refresh` quando uma chamada recebe 401, e a repetição da chamada original. [axios-instance.ts:api.interceptors.response]
- Se o refresh falha, dispara `new CustomEvent('auth:logout')` na `window`. O `AuthProvider` de `app/_entities/auth` escuta esse evento e limpa a sessão local. [axios-instance.ts:api.interceptors.response]

## Verificação

- Testes em `axios-instance.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_lib/api`
