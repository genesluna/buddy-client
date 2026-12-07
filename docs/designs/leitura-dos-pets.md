# Checklist: leituras de pet com `queryOptions` (API v1)

Branch `fix/pet-queries`, a partir da `develop` em `4103312`.

**Base da revisão:** commit `4103312`, árvore limpa antes da primeira edição
(`.egm/` e `.docs/` estão no `.gitignore`).

## Objetivo

As leituras de pet passam a usar `queryOptions` e `infiniteQueryOptions` do
TanStack Query, definidos na entidade, com a chave e a função juntas. A API
continua a v1. Os bugs de pet que o `KNOWN-ISSUES.md` marca para este PR são
corrigidos.

## Alvos

### Entidade pet

- [x] [app/_entities/pet/queries.ts](../../app/_entities/pet/queries.ts): reescrever.
  - Apagar `fetchPets` (sem uso; resolve `/petsundefined` e o tipo errado).
  - Todas as leituras usam a instância `api` de
    [app/_lib/api/axios-instance.ts](../../app/_lib/api/axios-instance.ts), com os
    filtros em `params` do axios, não montados à mão na URL.
  - `petQueries.list(filters: SearchParams, pageLimit: number)` devolve
    `infiniteQueryOptions`: chave `PET_QUERY_KEYS.list(filtros, pageLimit)`,
    `initialPageParam: 0`, `getNextPageParam: (last) => last.nextPage`.
    A função pede `GET /pets` com os filtros, `page`, `size: pageLimit` e
    `sort: 'createDate,asc'`.
  - Antes de entrar na chave e nos `params`, os filtros vazios (`undefined` e
    `''`) saem. Assim `?species=` e a falta de `species` dão a mesma chave e o
    mesmo pedido, como o `buildSearchParamsPath` faz hoje.
  - Página sem `_embedded`: `data: []`. Página sem `page`: `nextPage: null` e
    `currentPage` igual ao `pageParam` pedido, sem lançar erro.
  - `petQueries.detail(id: string)` devolve `queryOptions`: chave
    `PET_QUERY_KEYS.detail(id)`, função `GET /pets` com `params: { id }`.
    Devolve `Pet | null`: o primeiro de `_embedded.pets`, ou `null` quando a
    API não manda `_embedded` (id sem pet).
- [x] [app/_entities/pet/query-keys.ts](../../app/_entities/pet/query-keys.ts):
  `list(filters, pageLimit)` no lugar de `list(params: string)`. Manter `all`,
  `lists`, `details`, `detail` e `PET_PUBLIC_QUERY_KEYS` (usado por
  [auth-context.tsx](../../app/_entities/auth/auth-context.tsx)).
- [x] [app/_entities/pet/model.ts](../../app/_entities/pet/model.ts): `PetPage` e
  `PetInfiniteResponse` ficam. Ajustar só se o novo código pedir.
- [x] [app/_entities/pet/queries.test.ts](../../app/_entities/pet/queries.test.ts):
  reescrever com `MockAdapter(api)`, no padrão de
  [account/mutations.test.ts](../../app/_entities/account/mutations.test.ts).
  Casos:
  - Lista: os `params` levam os filtros, `page`, `size` e `sort`; os filtros
    vazios não vão; a chave muda quando `pageLimit` muda; a chave é igual para
    `{}` e `{ species: '' }`.
  - Lista: sem `_embedded` devolve `data: []`; sem `page` devolve
    `nextPage: null` e não lança erro; `nextPage` avança enquanto
    `number + 1 < totalPages`.
  - Detalhe: devolve o pet; devolve `null` sem `_embedded`; rejeita em `400`.

### Feature pet

- [x] `app/pet/_hooks/use-pet-data.ts` e
  `app/pet/_hooks/README.md`: apagar a pasta. Os
  dois hooks só repassariam as opções. Pela decisão do plano, as features usam
  as opções direto (`useInfiniteQuery(petQueries.list(...))`).
- [x] [app/pet/_components/pets-list.tsx](../../app/pet/_components/pets-list.tsx):
  - Usar `useInfiniteQuery({ ...petQueries.list(searchParams, pageLimit), enabled: pageLimit > 0 })`.
    Sai o `buildSearchParamsPath('', ...)` deste arquivo.
  - O bloco "Algo não saiu como esperado." de página inteira só aparece quando
    não há nenhuma página carregada (`isError && !data`).
  - Falha ao pedir a próxima página: a lista fica e, no fim dela, aparece o
    texto "Não foi possível carregar mais animais." (`role='status'`,
    `text-content-200`) e o botão "Tentar novamente" (`Button` `outline`).
    Condição exata: `isFetchNextPageError && !isFetchingNextPage`. Enquanto a
    nova tentativa roda, só o esqueleto aparece. Rolar de novo não tenta: o
    pedido automático só roda com `hasNextPage && !isFetching &&
    !isFetchNextPageError`, e volta sozinho quando o erro some (mudado na
    primeira rodada do `/code-review high`: sem o botão, a lista travava).
  - Falha na recarga em segundo plano (`staleTime` de 60 s e recarga ao voltar
    para a aba), com páginas carregadas (`isRefetchError`): a lista fica como
    está, sem texto.
- [x] [app/pet/details/page.tsx](../../app/pet/details/page.tsx): sem `id`, ou com
  um `id` que não é UUID, chamar `notFound()` de `next/navigation`. A tela é a
  [app/not-found.tsx](../../app/not-found.tsx) que já existe. Validar com
  `z.string().uuid()` do `zod` já instalado.
- [x] [app/pet/details/_components/pet-details.tsx](../../app/pet/details/_components/pet-details.tsx):
  - Usar `useQuery(petQueries.detail(petId))`. Sai o `enabled: !!petId`: a
    página já garante o id.
  - Trocar as guardas por `isPending` e `isError`, que estreitam o tipo de
    `data` para `Pet | null` no TanStack v5 (`isLoading` não estreita, e o
    `pnpm build` falharia no `strict`). Ordem: `isPending` → esqueleto
    `PetDetailsPageSkeleton` (inclui a busca pausada sem internet, que fica
    `pending`); `isError` → o ramo de erro de hoje (`console.error` e
    `return null`, que fica como está: é do PR 4c); `data === null` (id válido
    sem pet) → `notFound()`; depois disso `data` é `Pet`.
  - Trocar `data![0]` por `data`, sem `!`.
- [x] Testes novos:
  - `app/pet/_components/pets-list.test.tsx` (`QueryClient` com
    `retry: false`; `mockAllIsIntersecting` de
    `react-intersection-observer/test-utils`; `MockAdapter(api)`):
    - Primeira página carrega, a segunda falha com `500` → os cards da
      primeira continuam e o texto do fim aparece.
    - Primeira página falha → o bloco de página inteira aparece.
    - Recarga falha com páginas carregadas (`queryClient.refetchQueries` com a
      API respondendo `500`) → os cards continuam e nenhum dos dois textos de
      erro aparece.
  - Mock de `next/navigation` nos dois testes abaixo: `notFound` é um
    `jest.fn()` que lança um erro sentinela (`new Error('NEXT_NOT_FOUND')`),
    como o real, que nunca retorna.
  - `app/pet/details/page.test.tsx`: chamar a página como função assíncrona,
    `await PetDetailsPage({ searchParams: Promise.resolve({}) })` e
    com `{ id: 'abc' }`; esperar a rejeição com o erro sentinela. Com um UUID
    válido, a página devolve o elemento sem chamar `notFound`.
  - `app/pet/details/_components/pet-details.test.tsx`: API responde sem
    `_embedded` → o erro sentinela chega a um error boundary do teste, que
    mostra um texto conhecido; conferir esse texto e que o título com o nome
    do pet não aparece. Também: com o pet na resposta, o nome dele aparece.

### `_lib` e `_types`

- [x] [app/_types/props.ts](../../app/_types/props.ts): tirar `page` e `size` de
  `SearchParams`. Com isso todo campo é texto, e o problema do `page: 0`
  descartado por
  [buildSearchParamsPath](../../app/_lib/utils.ts) deixa de existir.
  `buildSearchParamsPath` fica sem mudança: o filtro da tela o usa para a URL.
- [x] [app/pet/_components/pet-list-filter.test.tsx](../../app/pet/_components/pet-list-filter.test.tsx):
  apagar o caso "drops unsubmitted edits when the URL changes only in params
  outside the form" (linhas 151 a 165). Ele usa `page: 2`, que sai do tipo, e
  o cenário deixa de existir: sem `page` e `size`, todo campo de
  `SearchParams` é campo do filtro.

### Erros de tipo que já estavam na `develop` (pedido do dono durante o exec)

- [x] `pnpm exec tsc --noEmit` achou 9 erros em testes fora do escopo, iguais na
  `develop`. O dono pediu para não deixar problemas para trás.
  - [app/_lib/error-reporting.test.ts](../../app/_lib/error-reporting.test.ts):
    `process.env.NODE_ENV = ...` (somente leitura) trocado por
    `jest.replaceProperty`, desfeito pelo `jest.restoreAllMocks()` do
    `afterEach`.
  - [app/auth/login/_hooks/use-login.test.tsx](../../app/auth/login/_hooks/use-login.test.tsx):
    `authResponse` tipado como `AuthResponse`; `resolveLogin` com o tipo da
    promessa.
  - `resolveRegister`, `resolveResend` (2 arquivos) e `resolveConfirm`:
    `(value: void) => void` no lugar de `(value: unknown) => void`.
- [x] [verification-pending-content.test.tsx](../../app/auth/verification-pending/_components/verification-pending-content.test.tsx):
  o caso "pre-fills email from query parameter" escrevia um aviso `act(...)` no
  console (já na `develop`). Agora espera a validação assíncrona do formulário
  com `await act(async () => {})`. Todas as suítes rodam sem aviso no console.

### Tipos conferidos no CI (decidido pelo dono durante o exec, neste PR)

- [x] [package.json](../../package.json): script `typecheck` =
  `next typegen && tsc --noEmit`. O `next typegen` gera o `next-env.d.ts`
  (fora do git); sem ele, o `tsc` não conhece os imports de `.svg` e `.webp`
  (medido numa cópia limpa: 5 erros sem ele, 0 com ele). Roda sem
  `NEXT_PUBLIC_API_URL`.
- [x] [.github/workflows/ci.yml](../../.github/workflows/ci.yml): passo
  "Check types" (`pnpm typecheck`) depois do lint, no mesmo job (o nome do job,
  que é o check obrigatório, não muda). `uvx zizmor .github/` e
  `--persona pedantic`: sem achados. `actionlint`: sem achados.
- [x] `README.md` e "Commands" do `CLAUDE.md`: o comando novo.

### Correções da revisão do código (Goldfish)

- [x] [pets-list.test.tsx](../../app/pet/_components/pets-list.test.tsx): caso
  para a nova tentativa depois da falha da próxima página: o esqueleto aparece
  e o texto do fim não. Segura o `&& !isFetchingNextPage`.
- [x] [CLAUDE.md](../../CLAUDE.md): saiu a frase "Mutation hooks live in each
  feature's `_hooks/`" (o `useLogout` fica em `app/_entities/auth/use-logout.ts`).

### Correções do `/code-review high` (primeira rodada)

- [x] [pets-list.tsx](../../app/pet/_components/pets-list.tsx): a lista travava
  depois de uma falha da próxima página quando o sentinela ficava na tela. Agora
  a mensagem é "Não foi possível carregar mais animais." com `role='status'` e o
  botão "Tentar novamente" (`Button` `outline`). O pedido automático só roda com
  `hasNextPage && !isFetching && !isFetchNextPageError`, e volta sozinho quando
  o erro some.
- [x] [pets-list.tsx](../../app/pet/_components/pets-list.tsx): `isPending` no
  lugar de `isLoading` (a home sem internet ficava vazia, sem skeleton).
- [x] [pet-list-filter.tsx](../../app/pet/_components/pet-list-filter.tsx): o
  Voltar não apagava as edições quando só mudavam parâmetros que não são filtro.
- [x] Testes: lista (botão, retomada sozinha, sem internet) e filtro (Voltar
  com os mesmos filtros). Cada um falha com o código anterior.
- Contestados, com o dono: detalhe com erro em branco e `console.error` (PR 4c);
  design em `docs/designs/` (feito na segunda rodada); soft 404 (`[⏳ ACK]`).

### Correções da segunda rodada do `/code-review high`

- [x] [pet-list-filter.tsx](../../app/pet/_components/pet-list-filter.tsx): o
  `popstate` só volta o formulário aos filtros da URL quando a parte `?...`
  mudou desde o último render (um link com `#` também dispara `popstate`).
- [x] [pet-list-filter.test.tsx](../../app/pet/_components/pet-list-filter.test.tsx):
  `popstate` dentro de `act()`, URL trocada com `history.replaceState`, caso
  novo para o link com `#`.
- [x] [pet-details.tsx](../../app/pet/details/_components/pet-details.tsx):
  `isError && data === undefined`, para o pet carregado ficar na tela quando a
  recarga falha. Teste novo.
- [x] [ARCHITECTURE.md](../../ARCHITECTURE.md): exemplo com `isPending`.
- [x] `docs/designs/leitura-dos-pets.md` criado (atualizado no fim).
- Contestado: soft 404 (`[⏳ ACK]`, já descrito no README de
  `app/pet/details/_components`).

### Terceira rodada do `/code-review high` (triagem pela regra do dono)

Regra (2026-12-05): raro vai para o `KNOWN-ISSUES.md`; comum, raro mas grave,
ou raro para cada pessoa mas frequente no total, se corrige.

- [x] Comum: [.gitignore](../../.gitignore) ignorava `/docs/` desde o #117, então
  nenhum design (nem o `docs/designs/README.md` do #175) entrava no git. Saiu a
  linha.
- [x] Comum: o design dizia "sem botão" e "rolar de novo tenta". Atualizado
  para o código (seção da lista, acima).
- [x] Comum: [CLAUDE.md](../../CLAUDE.md), "Test Locations" ganhou os testes de
  `page.tsx`.
- [x] Raro: aviso `role='status'` que entra já com o texto (leitor de tela pode
  não anunciar). Foi para o [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md).

### Conferência na tela (pedido do dono)

- [x] [pets-list.tsx](../../app/pet/_components/pets-list.tsx): a tela de erro da
  primeira página trocou "Tente novamente mais tarde." pelo botão "Tentar
  novamente" (`refetch`), igual ao fim da lista. Sem dados, a nova busca volta
  a `status: 'pending'` no TanStack Query (`fetchState` em `query-core`), então
  o skeleton aparece sem condição extra. Teste novo.

### Codex (uma rodada, a última)

- [x] Raro e cíclico, foi para o [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): depois
  que a próxima página falha, uma recarga em segundo plano limpa o erro da
  próxima página no TanStack Query, mesmo quando também falha; o botão some e o
  sentinela pede a página mais uma vez sem clique. Efeito: um pedido a mais.
  Sem mudança de código, então sem nova rodada do `/code-review high`.

### Drift do EGM (último passo)

- [x] Relatório em `.egm/2026-12-05_DRIFT_REPORT.md` (seção do PR 4). Todos os
  achados eram nos documentos, e foram corrigidos: este design (Codex, detalhes
  dos testes), `README.md` (`pnpm typecheck` em "Como conferir", Zustand sem
  store), `app/_entities/pet/README.md` (`currentPage` sem `page`) e
  `app/pet/README.md` (lista de testes).

### Docs

- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): apagar as linhas resolvidas
  (`_entities/pet` 22 a 25; `_lib` 30; `pet/_components` 81; `pet/_hooks` 92 e
  93, com a seção; `pet/details` 107). Apagar a seção que ficar vazia.
- [x] READMEs das pastas tocadas:
  [app/_entities/pet/README.md](../../app/_entities/pet/README.md),
  [app/pet/_components/README.md](../../app/pet/_components/README.md),
  [app/pet/details/README.md](../../app/pet/details/README.md),
  [app/pet/details/_components/README.md](../../app/pet/details/_components/README.md),
  [app/pet/README.md](../../app/pet/README.md) (se citar `_hooks`),
  [app/_lib/README.md](../../app/_lib/README.md) (a frase do `?` que o
  `fetchPetsInfinite` exigia),
  [app/_types/README.md](../../app/_types/README.md).
- [x] [ARCHITECTURE.md](../../ARCHITECTURE.md) e [CLAUDE.md](../../CLAUDE.md): trocar
  os exemplos e a árvore que mostram `fetchPets`, `fetchPetsInfinite`,
  `fetchPetById` e `use-pet-data.ts` pelo código novo. Reescrever também a
  regra "Data Fetching" ([CLAUDE.md:147](../../CLAUDE.md)), que diz "custom hooks
  in `_hooks/` directories": passa a dizer que as opções (`queryOptions` e
  `infiniteQueryOptions`) ficam em `_entities/*/queries.ts` e as features
  chamam `useQuery`/`useInfiniteQuery` com elas. Conferir se o
  `ARCHITECTURE.md` tem a mesma regra. Regra do `CLAUDE.md`:
  código que o `ARCHITECTURE.md` mostra como exemplo atualiza o doc.
- [x] Copiar o checklist final para `docs/designs/leitura-dos-pets.md`.

### Verificação

- [x] `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` só nos arquivos
  tocados, `pnpm lint`, `pnpm validate:architecture`, `pnpm exec tsc --noEmit` (o build não confere os tipos dos `*.test.*`) e `pnpm build` (numa cópia
  em scratchpad, porque o `pnpm dev:local` do dono divide a `.next`).
- [x] Playwright com a API local: home (lista, filtro, rolagem até a segunda
  página) e detalhe (id válido, sem id, id inválido, id sem pet) em 375, 768,
  1024 e na largura real da janela. Falha da segunda página simulada com
  `page.route`. Console sem erro novo. Conferir o código HTTP da página:
  `404` para sem id e id inválido; `200` com a tela 404 para id válido sem pet
  (ver o `[⏳ ACK]` abaixo). Feito em 2026-12-05: as 7 telas aprovadas pelo dono
  uma a uma; códigos HTTP como previsto; filtro com Voltar e com link `#`
  conferidos no navegador.

## Contrato da API (conferido em `origin/main` do buddy-api)

- `GET /v1/pets` aceita `id`, `species`, `gender`, `ageRange`, `weightRange`
  (e outros que o front não usa) em
  `web/pets/requests/PetSearchCriteriaRequest.java`. `id` é `UUID`: um texto
  que não é UUID recebe `400`.
- Rota pública com cookie vencido ou inválido: o
  `JwtAuthenticationFilter.processTokenAuthentication` pega o erro do token e
  segue sem login, então a resposta é `200`, não `401`. Trocar o `axios` padrão
  pela instância `api` não dispara refresh nas leituras de pet.

## Exclusões combinadas antes da revisão

- API v2 e mudança de filtros: adiadas pelo dono.
- Erros gerais no `QueryClient`: PR 9 (sessão pelo `/me`). Pets não exigem login.
- `console.error` a cada render em `pet-details.tsx`, `priority` das imagens e
  erro de busca sem mensagem na tela de detalhe: PR 4c (console limpo).
- `alt` em inglês, galeria sem teclado, idade "0 ano", "Página do abrigo" em
  `#`, `text-gray-500` em `not-found.tsx`: PRs seguintes.
- Itens do `KNOWN-ISSUES.md` em `app/_lib/api` (fila do refresh sem `_retry`):
  PR 9.

## Riscos e testes adiados

- `[⏳ ACK]` Id válido sem pet: o `notFound()` roda num client component, depois
  da busca no navegador. A tela é a `app/not-found.tsx`, mas a resposta HTTP já
  saiu com `200` (soft 404). O id sem UUID recebe `404` real, do server
  component. Risco aceito: buscar o pet no servidor muda o modelo de dados
  (fora do escopo). Teste
  marcado: o Playwright confere os dois códigos.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence
  to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk
  accepted and opaque-box empirical test strictly scheduled.
