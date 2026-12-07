# api

## Visão geral

A instância do axios que as entidades usam para falar com a API, com o refresh de sessão no 401. Hoje `account`, `auth`, `pet`, `profile` e `terms` usam esta instância. `api-errors.ts` lê o corpo de erro da API.

## Interface

- `default` (`api`): instância com `baseURL` vinda de `NEXT_PUBLIC_API_URL`, `withCredentials: true`, `timeout: 30000` e `Content-Type: application/json`. [axios-instance.ts:api] [axios-instance.ts:baseAxiosConfig]
- `refreshApi`: outra instância com a mesma configuração e sem o interceptor. [axios-instance.ts:refreshApi]
- `hasApiFieldError(error, field)`: `true` quando o erro é do axios e o corpo da resposta tem `errors[].field === field`. Qualquer outro erro, ou corpo sem essa lista, dá `false`. [api-errors.ts:hasApiFieldError]

## Invariantes

- `getApiUrl` roda na importação do módulo e lança erro se `NEXT_PUBLIC_API_URL` estiver vazia. Por isso o Jest precisa da variável no comando. [axios-instance.ts:getApiUrl]
- `next.config.mjs` troca `NEXT_PUBLIC_API_URL` por `/backend` em todos os bundles (do navegador e do servidor) quando ela é uma URL `http(s)`, e reescreve `/backend/*` para a API. A `baseURL` é então relativa, e código de servidor não alcança a API por ela. [axios-instance.ts:getApiUrl]
- Num 401, a requisição é marcada com `_retry`, o interceptor chama `POST /auth/refresh` por `refreshApi` e repete a requisição original uma vez. Uma requisição que já tem `_retry` não tenta de novo. [axios-instance.ts:api.interceptors.response]
- Um 401 de `/auth/login` (senha errada) ou de `/auth/refresh` volta sem refresh. O `/auth/logout` passa pelo refresh, porque responde 401 quando o cookie de acesso venceu. [axios-instance.ts:NO_REFRESH_PATHS]
- Refresh com 401 ou 403: a requisição original (e as da fila) é repetida uma vez, e volta o resultado ou o erro dessa repetição. Uma falha do refresh não apaga os cookies, e outra aba pode já ter renovado a sessão. [axios-instance.ts:refreshRejectedSession]
- Refresh com outro erro (429, erro do servidor, sem rede): volta o erro do refresh, e as requisições da fila são rejeitadas com ele. Nada encerra a sessão aqui: quem encerra é o `/me` e o logout, na entidade `auth`. [axios-instance.ts:api.interceptors.response]
- Enquanto um refresh está em andamento (`isRefreshing`), outros 401 entram em `failedQueue`, já marcados com `_retry`, e são repetidos ou rejeitados juntos quando o refresh termina. [axios-instance.ts:processQueue]
- O refresh vai por `refreshApi` para que um 401 do próprio `/auth/refresh` não dispare outro refresh em laço. Não troque por `api`. [axios-instance.ts:refreshApi]
- `isRefreshing` e `failedQueue` são estado do módulo, compartilhado por todas as chamadas. O módulo é para uso no navegador. [axios-instance.ts:isRefreshing]
- Erro sem `config` e erro que não é 401 voltam sem mudança. [axios-instance.ts:api.interceptors.response]

## Efeitos colaterais

- Rede: `POST /auth/refresh` quando uma chamada recebe 401, e a repetição da chamada original. [axios-instance.ts:api.interceptors.response]

## Verificação

- Testes em `axios-instance.test.ts` e `api-errors.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_lib/api`
