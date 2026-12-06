# terms

## Visão geral

Tipo dos termos de uso e a opção do TanStack Query para ler a versão ativa na API. O modal dos termos do cadastro (`app/auth/register/_components/terms-dialog.tsx`) usa `termsQueries` direto com `useQuery`. Não há `index.ts`: importe direto do arquivo. O aceite dos termos não passa por aqui: ele vai só como `termsOfUserConsent` no cadastro (`app/_entities/account`).

## Interface

- `TermsVersion`: `termsVersionId`, `versionTag`, `content` (texto puro, com `\n`), `isActive` e `publicationDate` (data `AAAA-MM-DD` em texto). [model.ts:TermsVersion]
- `termsQueries.active()`: `queryOptions` de `GET /terms/active`. Devolve o `TermsVersion` do corpo. Qualquer erro da API (inclusive o `404` de quando não há termos ativos) rejeita a query. [queries.ts:termsQueries]
- `TERMS_QUERY_KEYS`: `all` (`['terms']`) e `active()` (`['terms', 'active']`). [query-keys.ts:TERMS_QUERY_KEYS]

## Invariantes

- A opção não define `enabled` nem `retry`: quem usa decide quando buscar e se repete a busca. [queries.ts:termsQueries]

## Efeitos colaterais

- O logout (`clearAuthState` de `app/_entities/auth`) apaga do cache a chave `['terms', 'active']`, porque ela não está em `PUBLIC_QUERY_KEYS`. A próxima abertura do modal busca de novo. [query-keys.ts:TERMS_QUERY_KEYS]
- Rede: um `GET /terms/active` pela instância `api` de `app/_lib/api` (refresh no 401 e timeout de 30 s). A rota é pública na API. [queries.ts:fetchActiveTerms]

## Verificação

- Testes em `queries.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/terms`
