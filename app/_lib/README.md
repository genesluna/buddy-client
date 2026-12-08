# _lib

## Visão geral

Funções puras de apoio, o relatório de erros, o cliente HTTP e o provider do React Query. Os arquivos da raiz não chamam rede nem guardam estado.

## Interface

- `cn(...inputs)`: junta classes com `clsx` e resolve conflitos do Tailwind com `twMerge`. [utils.ts:cn]
- `calculateAgeFromBirthDate(birthDate)`: idade em anos completos, ou `null` quando a data falta ou não é `AAAA-MM-DD` válida. [utils.ts:calculateAgeFromBirthDate]
- `birthDateToHumanReadableAge(birthDate)`: abaixo de 1 ano, meses (`"Menos de 1 mês de idade"`, `"1 mês de idade"`, `"N meses de idade"`); depois, `"1 ano de idade"` ou `"N anos de idade"`. Data no futuro conta como 0 meses; data que falta ou inválida dá `''`. [utils.ts:birthDateToHumanReadableAge]
- `buildSearchParamsPath(path, searchParams)`: `path` + `?` + os filtros preenchidos. [utils.ts:buildSearchParamsPath]
- `isValidImageUrl(url)`: `true` só para link `https://` de um host de `image-hosts.json`, com ou sem espaços nas pontas; `false` para vazio, `null`, outro host, `http:`, caminho local e texto que o `encodeURIComponent` recusa (o loader do `next/image` usa essa função). É type guard (`url is string`). [utils.ts:isValidImageUrl]
- `image-hosts.json`: lista (export default do JSON) com os nomes de host das fotos. Lida pelo [`next.config.mjs`](../../next.config.mjs) (`images.remotePatterns`) e pela `isValidImageUrl`. [image-hosts.json]
- `pickPetFilters(searchParams)`: tira `species`, `gender`, `ageRange` e `weightRange` dos parâmetros da URL do Next, pegando o primeiro valor quando vem array. [utils.ts:pickPetFilters]
- `safeRedirectPath(raw)`: destino seguro para depois do login. Aceita só texto que comece com `/`; interpreta com `new URL(raw, 'https://buddy.local')` e exige a mesma origem, um `pathname` que comece com uma `/` só (nunca `//`) e fora de `/auth/`. Devolve `pathname + search + hash`; qualquer outra entrada vira `/`. Roda no servidor e no navegador. [safe-redirect.ts:safeRedirectPath]
- `withRedirect(path, target)`: `path?redirect=<target codificado>`, com `URLSearchParams`. Todo link com `?redirect=` usa esta função. [safe-redirect.ts:withRedirect]
- `reportError(error, context)`: em desenvolvimento, escreve no console um erro com `source`, `digest` opcional e quaisquer outros campos (por exemplo `message` e `status`, usados pelo `useLogout`). [error-reporting.ts:reportError]
- `api`: [README](./api/README.md). Instância do axios com refresh de sessão no 401.
- `providers`: [README](./providers/README.md). Provider do TanStack Query.

## Invariantes

- `buildSearchParamsPath` sempre devolve o `?`, mesmo sem filtros (`path + '?'`). [utils.ts:buildSearchParamsPath]
- `image-hosts.json` é a única lista de hosts das fotos (hoje `res.cloudinary.com`, só para desenvolvimento). O [`next.config.mjs`](../../next.config.mjs) monta o `images.remotePatterns` com ela, e a `isValidImageUrl` aceita só esses hosts. O `next/image` lança erro com um host fora do `remotePatterns`, então nenhum dos dois pode ter um host fora dessa lista. Cada item é um nome de host exato, em minúsculas, sem `*`: a `isValidImageUrl` compara o texto exato, e um item com `*` ou maiúsculas faz todas as fotos virarem a foto padrão, sem erro. Depois de mudar a lista, reinicie o `pnpm dev`: o `next dev` não relê o `next.config.mjs` quando só o JSON muda. [image-hosts.json] [utils.ts:isValidImageUrl]
- `safeRedirectPath` confere a URL já interpretada, não o texto que chegou: o parser resolve `..` e `.` e pode transformar `/x/..//evil.com` em `//evil.com`. [safe-redirect.ts:safeRedirectPath]
- As duas funções de idade usam `new Date()`, então o resultado muda com a data atual. Elas leem os 10 primeiros caracteres (`AAAA-MM-DD`) como data local, não como UTC. Um mês só conta quando o dia do mês do nascimento chega. [utils.ts:parseLocalDate]

## Efeitos colaterais

- `reportError` chama `console.error` em desenvolvimento. [error-reporting.ts:reportError]
- A rede fica em `api`; ver o README dela. [api/axios-instance.ts:api]

## Verificação

- Testes em `utils.test.ts`, `safe-redirect.test.ts`, `error-reporting.test.ts`, `api/axios-instance.test.ts` e `api/api-errors.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_lib`
