# Checklist: menu da conta e botão de sair (PR 10)

Branch `feature/menu-da-conta`, a partir da `develop` em `29fd984`.

**Base da revisão:** commit `29fd984`. Antes da primeira edição de código, a árvore tinha só este design e a linha dele em `docs/designs/README.md`.

Objetivo: hoje o cabeçalho mostra "Login" mesmo com a conta logada. Depois deste PR, a conta logada vê no cabeçalho o menu "Minha conta", com "Sair" e, quando faltar algum tipo de perfil, "Escolher tipo de perfil". Quem não está logado continua vendo "Login".

Decisões do dono (2026-12-07): `/egm:egm-lite`; o menu usa a cópia do `/me` como dado provisório, sem quebrar a hidratação; o botão mostra o texto fixo "Minha conta" para toda conta (na conferência visual, o dono trocou o nome do perfil por esse texto, depois de ver o nome e um círculo com a inicial; a cópia da sessão continua com o corpo inteiro do `/me`, porque a futura página de perfil vai usar o email e os nomes); sem "Conectado como ..."; "Sair" no desktop e no celular; "Escolher tipo de perfil" quando falta algum tipo, com volta para a página atual; depois de sair, página inicial sem toast; o sair e o login esperam um refresh em andamento terminar; se o `/auth/logout` falhar, a sessão local acaba do mesmo jeito; componentes do shadcn, ícones do Phosphor.

## Fatos conferidos antes

Back-end conferido na `origin/main` do `buddy-api` (`a333ebe`, v3.4.0):

- `POST /v1/auth/logout` (`AuthController.logout`, `@ClearCookiesOnSuccess`) lê o access e o refresh dos cookies, bloqueia os dois e responde `204`, apagando os cookies. Bloqueia só esses dois tokens (`AuthServiceImpl.logoutComplete`).
- `POST /v1/auth/refresh` troca o refresh a cada uso: bloqueia o refresh recebido e grava um access e um refresh novos nos cookies (`AuthServiceImpl.refreshToken`).
- Por isso a ordem importa: um refresh que sai antes do logout e responde depois dele grava de novo cookies válidos. O mesmo vale para um login com outra conta: a resposta atrasada do refresh troca os cookies da conta nova pelos da anterior.

Front, na `develop`:

- O `PageHeader` passa um array fixo de links às duas navegações, e o `MainNav` transforma o link `login` no botão branco ([page-header.tsx](../../app/_widgets/page-header/page-header.tsx), [main-nav.tsx](../../app/_widgets/page-header/main-nav.tsx)). O `HamburgerNav` só sabe mostrar links ([hamburger-nav.tsx](../../app/_widgets/page-header/hamburger-nav.tsx)). O cabeçalho só aparece no `VerticalLayout`; as telas de `/auth/*` usam o `HorizontalLayout`, sem ele.
- `useSession` devolve `unknown` com cópia enquanto o `/me` responde, e `error` sem conta quando o `/me` falha por rede ou servidor ([use-session.ts](../../app/_entities/auth/use-session.ts)). A cópia (`buddy_session`) não sai pelo `index.ts` da entidade. No servidor e na hidratação, a leitura da cópia é `unknown` ([session-copy.ts](../../app/_entities/auth/session-copy.ts)).
- `useLogout` já encerra a sessão local no sucesso e no erro, e aceita `redirectTo` ([use-logout.ts](../../app/_entities/auth/use-logout.ts)). Nenhuma tela o usa hoje.
- O `/auth/logout` passa pelo refresh do interceptor quando o cookie de acesso venceu ([axios-instance.ts](../../app/_lib/api/axios-instance.ts), `NO_REFRESH_PATHS`). O interceptor guarda só um booleano `isRefreshing`; não há como esperar o refresh em andamento.
- A escolha do perfil manda embora a conta sem email confirmado e a conta sem tipo faltando (`leave` em [choose-profile-state.ts](../../app/auth/choose-profile/_config/choose-profile-state.ts)). A API exige email confirmado para criar perfil.
- O único `login(...)` do app é o de [use-login.ts](../../app/auth/login/_hooks/use-login.ts).
- `radix-ui` já está no `package.json`; o `dropdown-menu` do shadcn usa esse pacote.

## Pontos do briefing, resolvidos

- **Desktop:** `DropdownMenu` do shadcn no lugar do botão branco "Login", com o mesmo fundo, altura e canto. O texto é fixo, "Minha conta", numa linha só, com a setinha que gira com o menu aberto. O "Login" e o gatilho têm a mesma largura fixa (`w-48`), então os links ficam no mesmo lugar antes e depois da hidratação, com ou sem login (medido em 1024 e 1908 px; antes, com o "Login" estreito, eles pulavam 101 px em 1024 px; decisão do dono na conferência visual).
- **Celular:** os itens da conta ficam na lista do `HamburgerNav`, no lugar de "login": "Escolher tipo de perfil" (quando cabe) e "Sair", com o mesmo estilo dos outros itens, mas sem `capitalize` (o CSS poria maiúscula em cada palavra: "Escolher Tipo De Perfil"). Os textos vão escritos como devem aparecer. Tocar num deles fecha o menu. O item do `KNOWN-ISSUES.md` do `HamburgerNav` (não fecha com Esc nem com toque fora) **fica fora**: não muda com este PR, e corrigir pede outro componente.
- **Sessão `unknown` e `error`:** o cabeçalho usa a conta do `/me` e, enquanto ela não chega ou quando o `/me` falha por rede, a cópia. Assim, com cópia, o menu aparece na hora e o "Sair" continua ao alcance mesmo sem o `/me`. Sem conta e sem cópia, com a sessão `unknown` (HTML do servidor e hidratação), o lugar do botão mostra o "Login" invisível (`invisible`, `aria-hidden`): o espaço fica reservado, a tela não mostra "Login" para depois trocar por "Minha conta", e o primeiro render do navegador é igual ao HTML (sem aviso de hidratação).
- **Email não confirmado:** "Escolher tipo de perfil" não aparece. A regra fica numa função só, `canChooseProfile(account)` (email confirmado e algum tipo faltando), que o menu e a escolha do perfil usam. Com o `/me` em dia, o menu não leva a uma página que manda a pessoa embora. Com a cópia velha (outra aba ou outro aparelho criou o tipo que faltava), o item aparece até o `/me` responder, e a escolha do perfil devolve a pessoa na hora. Aceito: é raro e não perde nada.
- **Sessão que muda com o menu aberto:** quando a conta some (o `/me` responde `null`, ou o sair termina), o menu sai da tela e o Radix fecha junto. O `DropdownMenu` é `modal`: aberto, ele trava a rolagem e põe `pointer-events: none` no `body`, e a desmontagem desfaz as duas travas (conferido no jsdom pelo `account-menu.test.tsx` e no navegador, em "Testes empíricos adiados"). A cópia não escuta outras abas: um sair em outra aba só aparece nesta na próxima carga. Se a pessoa clicar em "Sair" nesta aba antes disso, o logout falha com `401` e a sessão local acaba do mesmo jeito.
- **Voltar para a página atual:** o caminho de volta é lido de `window.location` (caminho e `?...`) no clique, e não por `useSearchParams`, que obrigaria um `Suspense` em volta do cabeçalho em toda página. Por isso "Escolher tipo de perfil" é um item que navega com `router.push`, e não um link.

## Tarefas

1. Esperar o refresh antes de sair e de entrar
- [x] [axios-instance.ts](../../app/_lib/api/axios-instance.ts): guardar a promessa do refresh em andamento no lugar do booleano `isRefreshing`, e exportar `runSessionTransition(run)`: espera essa promessa terminar (com sucesso ou com erro), roda `run` e, enquanto roda, não deixa outro pedido que não seja o `/auth/logout` começar um refresh (um 401 desses volta sem refresh). Sem essa trava, um `/me` velho que recebe 401 depois do refresh do próprio logout começaria outro refresh, que pode responder depois do logout e gravar cookies válidos (achado na revisão do código).
- [x] [mutations.ts](../../app/_entities/auth/mutations.ts): `login` e `logout` fazem o `POST` dentro do `runSessionTransition`.
- [x] [axios-instance.test.ts](../../app/_lib/api/axios-instance.test.ts): `runSessionTransition` roda na hora sem refresh; só roda depois que o refresh em andamento responde; roda também quando o refresh falha; enquanto roda, um 401 de outro pedido não começa refresh; o logout ainda renova e se repete; depois que termina (também com erro), o refresh volta a funcionar.
- [x] [mutations.test.ts](../../app/_entities/auth/mutations.test.ts): o mock do `axios-instance` passa a exportar `runSessionTransition` (sem isso, todos os testes do arquivo quebram). No teste novo, ela espera uma promessa que o teste resolve na mão: `mockApi.history.post` fica vazio antes e tem o pedido depois, para `login` e para `logout`. A espera de verdade fica coberta em `axios-instance.test.ts`.

2. Regras da conta na entidade `auth`
- [x] [profiles.ts](../../app/_entities/auth/profiles.ts): `canChooseProfile(account)`: `account.isVerified && missingProfileTypes(account).length > 0`. Exportar no [index.ts](../../app/_entities/auth/index.ts).
- [x] [choose-profile-state.ts](../../app/auth/choose-profile/_config/choose-profile-state.ts): trocar a regra escrita à mão por `canChooseProfile`, sem mudar o resultado (os testes de hoje continuam passando sem mudança).
- [x] [use-logout.ts](../../app/_entities/auth/use-logout.ts): `onMutate` cancela o `/me` em andamento antes do `POST /auth/logout`. Com a trava do `runSessionTransition`, um 401 desse `/me` voltaria sem refresh, apagaria a cópia e mostraria "Login" no meio do sair (achado na revisão das correções; teste em `use-logout.test.tsx`).
- [x] [use-logout.ts](../../app/_entities/auth/use-logout.ts): `networkMode: 'always'`, para o sair sem internet chegar ao fim da sessão local em vez de ficar pausado (achado na revisão do código; teste em `use-logout.test.tsx`).
- [x] [use-logout.ts](../../app/_entities/auth/use-logout.ts) e [query-keys.ts](../../app/_entities/auth/query-keys.ts): `mutationKey` fixo `['auth', 'logout']` no `useLogout`, exportado como `AUTH_MUTATION_KEYS.logout`, para o cabeçalho saber que um sair está em andamento em qualquer instância (`useIsMutating`), mesmo depois de montar de novo numa troca de página.
- [x] [use-session.ts](../../app/_entities/auth/use-session.ts): `Session` ganha `provisionalAccount: CurrentAccount | null`, a conta da cópia quando ela existe, e `null` no servidor e na hidratação. `status` e `account` não mudam: a página de adoção e a escolha do perfil seguem esperando o `/me`.
- [x] [profiles.test.ts](../../app/_entities/auth/profiles.test.ts) e [use-session.test.tsx](../../app/_entities/auth/use-session.test.tsx): `canChooseProfile` com email não confirmado, sem tipo faltando e com um ou dois faltando; `provisionalAccount` com e sem cópia, e `null` no snapshot do servidor.

3. Componente `DropdownMenu`
- [x] `pnpm exec shadcn add dropdown-menu`, seguindo o checklist do [DESIGN-SYSTEM.md](../../DESIGN-SYSTEM.md#shadcnui): `cn` de `@/app/_lib/utils`, nenhum arquivo existente sobrescrito, `data-[state=open]:` e `data-[state=closed]:`, borda `border-border` no lugar do `ring`, e `hover:` junto do `data-highlighted:` nos itens (o mouse do WSL chega como ponteiro `pen`). Manter só as partes usadas.

4. Cabeçalho
- [x] `app/_widgets/page-header/header-account.ts` (novo): `resolveHeaderAccount(session)` devolve `{ kind: 'pending' }` (sessão `unknown` sem conta e sem cópia), `{ kind: 'anonymous' }` ou `{ kind: 'account', canChooseProfile }`, usando `account ?? provisionalAccount`; sessão `anonymous` dá `anonymous` mesmo com cópia. Também exporta `currentPath()` (caminho e `?...` de `window.location`), usado pelo `AccountMenu` e pelo `HamburgerNav`.
- [x] `app/_widgets/page-header/header-account.test.ts` (novo): cada `kind`; `error` com cópia vira `account`; o `/me` vem antes da cópia; conta sem email confirmado não escolhe perfil.
- [x] `app/_widgets/page-header/account-menu.tsx` (novo): o `DropdownMenu` do desktop. Gatilho branco com "Minha conta" (`whitespace-nowrap`, ícone `CaretDown` do Phosphor, que gira com o menu aberto). Com um sair em andamento (`useIsMutating({ mutationKey: AUTH_MUTATION_KEYS.logout }) > 0`), o gatilho fica com `aria-disabled` (continua focável, para não perder o foco que o Radix devolve a ele), não abre e mostra o `Spinner` no lugar do ícone. O "Sair" fica desligado com um sair em andamento e, antes de chamar o logout, confere `queryClient.isMutating` com a chave do logout: o Radix mantém o item na tela durante a animação de fechar, e um segundo clique mandaria outro logout (o `HamburgerNav` faz a mesma conferência). Itens: "Escolher tipo de perfil" (só com `canChooseProfile`; `router.push(withRedirect('/auth/choose-profile', caminho atual))`) e "Sair" (`useLogout({ redirectTo: '/' })`).
- [x] [main-nav.tsx](../../app/_widgets/page-header/main-nav.tsx): recebe só os links de páginas e mostra no fim, conforme `resolveHeaderAccount(useSession())`, o "Login" invisível, o "Login" ou o `AccountMenu`. O "Login" mantém o estilo e o sublinhado de hoje.
- [x] [hamburger-nav.tsx](../../app/_widgets/page-header/hamburger-nav.tsx): depois dos links, "login" (sem conta e no `pending`), ou "Escolher tipo de perfil" (quando cabe) e "Sair", como botões no mesmo estilo dos itens, sem `capitalize`. Cada um fecha o menu. Com um sair em andamento, o botão do menu (as três linhas) mostra o `Spinner` no lugar do ícone, como o gatilho do desktop (decisão do dono, 2026-12-07), e "Sair" fica desligado com o `Spinner`; "Escolher tipo de perfil" some até o sair terminar.
- [x] `app/_widgets/page-header/use-sign-out.ts` (novo): `useSignOut()` junta o `useLogout({ redirectTo: '/' })`, a trava contra um segundo sair e, quando o logout falha sem a API dizer que a sessão já tinha acabado (não 401 nem 403), o toast de erro "Não foi possível encerrar a sessão no servidor. Quando a conexão voltar, entre e saia de novo." (decisão do dono, 2026-12-07: sem internet, os cookies continuam válidos no navegador). O `AccountMenu` e o `HamburgerNav` usam esse hook. Testes em `account-menu.test.tsx`.
- [x] [page-header.tsx](../../app/_widgets/page-header/page-header.tsx): tirar `login` do array de links.
- [x] [main-nav.test.tsx](../../app/_widgets/page-header/main-nav.test.tsx) e [hamburger-nav.test.tsx](../../app/_widgets/page-header/hamburger-nav.test.tsx) (mais `account-menu.test.tsx`, novo): sem conta mostra "Login"; `pending` deixa o "Login" fora da árvore de acessibilidade; com conta mostra "Minha conta" e não mostra "Login"; o item de perfil aparece só com `canChooseProfile`, com o texto exato "Escolher tipo de perfil", e navega para `/auth/choose-profile?redirect=<caminho e ?... atuais>`; "Sair" chama o logout, apaga a cópia e vai para `/`; "Sair" também funciona quando o logout falha; com o logout pendente, o gatilho fica desligado, também depois de montar o cabeçalho de novo; com o menu aberto, a sessão que vira anônima tira o menu da tela e devolve `document.body.style.pointerEvents` a `''`.

5. Documentação
- [x] [app/_widgets/page-header/README.md](../../app/_widgets/page-header/README.md): links sem `login`, o menu da conta, o "Login" invisível. Efeitos colaterais: o `GET /auth/me` (e um refresh possível) em toda carga de página com cabeçalho quando há cópia, a leitura de novo ao voltar à janela para a conta sem email confirmado, e o sair (rede e navegação).
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md), seção `app/_lib/api`: a corrida de duas abas no refresh passa a valer em toda página com cabeçalho, e não só na adoção e na escolha do perfil.
- [x] [app/_entities/auth/README.md](../../app/_entities/auth/README.md): `canChooseProfile`, `provisionalAccount` (a cópia passa a servir também de dado provisório na tela, sem mudar `status` e `account`), e a espera do refresh no `login` e no `logout`.
- [x] [app/_lib/api/README.md](../../app/_lib/api/README.md): `runSessionTransition`, a trava do refresh durante o login e o logout, e a promessa do refresh no lugar do booleano.
- [x] [app/auth/choose-profile/_config/README.md](../../app/auth/choose-profile/_config/README.md), se citar a regra escrita à mão.
- [x] [DESIGN-SYSTEM.md](../../DESIGN-SYSTEM.md): linha do `DropdownMenu` na tabela de componentes. [CLAUDE.md](../../CLAUDE.md): `DropdownMenu` na lista de `_components/ui`.
- [x] [sessao-e-pedido-de-adocao.md](./sessao-e-pedido-de-adocao.md) e [escolha-do-tipo-de-perfil.md](./escolha-do-tipo-de-perfil.md): onde dizem que o menu ou o botão de sair vem no PR 10, apontar para este design.
- [x] [README.md](./README.md): linha deste design no índice.

6. Verificação
- [x] `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`, testes das pastas tocadas, `pnpm build` numa cópia.
- [x] Playwright, com a API local, uma tela por vez com o "sim" do dono: cabeçalho sem login, com conta sem perfil, com só abrigo, com os dois perfis e com email não confirmado; menu aberto; sair; em 375, 768, 1024 px e na largura da janela; console sem erros nem aviso de hidratação; com o menu aberto e a sessão encerrada, um clique na página ainda funciona. Para o pulo dos links: com uma conta de nome longo, recarregar a página na frente do dono (uma foto mostra só a tela final) e, se o pulo incomodar, trocar para o gatilho de largura fixa com o nome cortado.

## Testes empíricos adiados

- [x] ~~Largura do gatilho com um nome longo~~ Resolvido: o gatilho tem texto fixo e largura fixa. Antes: (100 caracteres, o máximo da API) em 1024 px e na largura da janela: a coluna do `MainNav` é estreita. Conferir no Playwright, medir quanto os links andam depois da hidratação e ajustar a largura máxima do gatilho.
- [x] Menu aberto quando a sessão acaba, no navegador (feito em 2026-12-07: o menu sumiu, `pointer-events` e `data-scroll-locked` saíram do `body`, a rolagem e um clique em "Sobre" funcionaram): com uma conta de email não confirmado (o `/me` dela roda de novo ao voltar à janela), abrir o menu, apagar os cookies com `context.clearCookies()` e disparar a volta à janela (evento `focus`); o `/me` responde `401`, o menu some, e um clique na página e a rolagem funcionam.
- [x] Ordem refresh, logout no navegador (feito em 2026-12-07: o refresh respondeu antes do logout, não sobrou cookie de acesso nem de refresh, e o `/me` respondeu `401`; o mesmo roteiro na `develop` não foi repetido, porque a `develop` não tem tela que chame o logout; os testes de `axios-instance.test.ts` e `mutations.test.ts` cobrem a ordem), com a API local e o Playwright: atrasar o refresh com `page.route('**/backend/auth/refresh', ...)` (uns 3 s antes do `route.continue()`), apagar o cookie de acesso com `context.clearCookies({ name })`, recarregar e clicar em "Sair" durante a espera. Passa quando, depois do `204` do logout e da resposta do refresh, `context.cookies()` não tem cookie de acesso nem de refresh válido, e um `fetch('/backend/auth/me', { credentials: 'include' })` responde `401`. Rodar o mesmo roteiro na `develop` (com `useLogout` chamado pelo console ou por uma página de teste local) para ver o teste falhar sem a espera.

## Exclusões combinadas antes da revisão

- O `HamburgerNav` que não fecha com Esc nem com toque fora (`KNOWN-ISSUES.md`) fica como está.
- Sair em todas as abas ou em todos os aparelhos. A espera do refresh cobre a aba onde a pessoa clica em sair.
- A cópia continua sem escutar outras abas (decisão do PR 9).
- Página de perfil, editar perfil, foto do perfil, middleware de rotas, mudanças no back-end.
- A corrida do salvar de perfil com um login novo (`app/auth/choose-profile/_hooks` no `KNOWN-ISSUES.md`): o sair leva para `/` e não começa um login, então não piora esse caso.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
