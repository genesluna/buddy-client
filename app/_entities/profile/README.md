# profile

## Visão geral

Criação de perfil para a conta logada. Uma chamada `POST` à API, sem estado local e sem cache. O hook da página `app/auth/choose-profile` chama esta função.

## Interface

- `ProfileRequest`: corpo da criação, com `accountId`, `name` e `profileType` (`ProfileType` da entidade `auth`). `description` e `bio`, que a API aceita, não vão. [model.ts:ProfileRequest]
- `registerProfile(request)`: `POST /profiles/register`. Resolve `void`. [mutations.ts:registerProfile]
- Sem `index.ts`: importe direto do arquivo.

## Invariantes

- A chamada passa pela instância `api` de `app/_lib/api`, então herda `baseURL`, cookies, timeout e o refresh no 401. [mutations.ts:registerProfile]
- A função descarta o corpo da resposta e não trata erro: o `AxiosError` sobe para quem chamou. Um nome já usado volta como 400 com `errors[].field === "name"`. [mutations.ts:registerProfile]

## Efeitos colaterais

- Rede: um `POST /profiles/register` por chamada. A API cria o perfil e não devolve a conta: quem chamou busca o `/me` de novo para ver o perfil novo. [mutations.ts:registerProfile]
- Importar `mutations.ts` carrega `app/_lib/api/axios-instance.ts`, que lança erro se `NEXT_PUBLIC_API_URL` estiver vazia. [mutations.ts]

## Verificação

- Testes em `mutations.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/profile`
