# _lib

## Visão geral

Funções puras de apoio, o relatório de erros, o cliente HTTP e o provider do React Query. Os arquivos da raiz não chamam rede nem guardam estado.

## Interface

- `cn(...inputs)`: junta classes com `clsx` e resolve conflitos do Tailwind com `twMerge`. [utils.ts:cn]
- `calculateAgeFromBirthDate(birthDate)`: idade em anos, comparando dia e mês locais de hoje com a data de nascimento. [utils.ts:calculateAgeFromBirthDate]
- `birthDateToHumanReadableAge(birthDate)`: texto `"N ano(s) de idade"`. [utils.ts:birthDateToHumanReadableAge]
- `buildSearchParamsPath(path, searchParams)`: `path` + `?` + os filtros preenchidos. [utils.ts:buildSearchParamsPath]
- `pickPetFilters(searchParams)`: tira `species`, `gender`, `ageRange` e `weightRange` dos parâmetros da URL do Next, pegando o primeiro valor quando vem array. [utils.ts:pickPetFilters]
- `reportError(error, context)`: registra um erro com `source`, `digest` opcional e quaisquer outros campos (por exemplo `message` e `status`, usados pelo `useLogout`). [error-reporting.ts:reportError]
- `api`: [README](./api/README.md). Instância do axios com refresh de sessão no 401.
- `providers`: [README](./providers/README.md). Provider do TanStack Query.

## Invariantes

- `buildSearchParamsPath` sempre devolve o `?`, mesmo sem filtros (`path + '?'`). `fetchPetsInfinite` de `app/_entities/pet` depende disso para concatenar `&page=`. [utils.ts:buildSearchParamsPath]
- `calculateAgeFromBirthDate` usa `new Date()`, então o resultado muda com a data atual. [utils.ts:calculateAgeFromBirthDate]

## Efeitos colaterais

- `reportError` chama `console.error` em desenvolvimento. [error-reporting.ts:reportError]
- Rede e eventos ficam em `api`; ver o README dela. [api/axios-instance.ts:api]

## Verificação

- Testes em `utils.test.ts`, `error-reporting.test.ts` e `api/axios-instance.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_lib`
