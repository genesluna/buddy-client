# auth

## Visão geral

Login, logout e quem está logado. Quem diz quem está logado é a API, pelo `GET /auth/me`. Os tokens ficam em cookies httpOnly que o back-end grava. O `localStorage` guarda só uma cópia do corpo do `/me` (nunca token), e ela serve para duas coisas: sem cópia, o front não chama o `/me`; com cópia, a tela tem um dado provisório da conta para mostrar enquanto o `/me` não responde.

## Interface

- `AuthRequest`, `AuthResponse`: corpos do login. `AuthResponse` traz só `profiles`. [model.ts:AuthResponse]
- `ProfileResponse`: `name`, `description` (`string | null`) e `profileType`. [model.ts:ProfileResponse]
- `ProfileType`: `'USER' | 'SHELTER'` (o `/me` deixa os perfis `ADMIN` de fora). [model.ts:ProfileType]
- `CurrentAccount`: corpo do `/me`, com `accountId`, `email`, `isVerified` e `profiles`. [model.ts:CurrentAccount]
- `login(credentials)`: faz o `POST /auth/login` dentro do `runSessionTransition` de `app/_lib/api`, devolve `AuthResponse`. [mutations.ts:login]
- `logout()`: faz o `POST /auth/logout` dentro do `runSessionTransition`. [mutations.ts:logout]
- `authQueries.me()`: `queryOptions` do `/me`, chave `['auth', 'me']`, `retry: false`, `staleTime: Infinity`, `gcTime: Infinity` e `refetchOnWindowFocus` `'always'` só para a conta sem email confirmado. Devolve `CurrentAccount`, ou `null` quando a API responde `401` ou `403`. [queries.ts:authQueries]
- `AUTH_QUERY_KEYS`: `all` e `me()`. [query-keys.ts:AUTH_QUERY_KEYS]
- `AUTH_MUTATION_KEYS`: `logout`, igual a `['auth', 'logout']`. [query-keys.ts:AUTH_MUTATION_KEYS]
- `useSession()`: devolve `{ status, account, provisionalAccount, refetch }`. Tipos `Session` e `SessionStatus`. O `status` é, nesta ordem: `unknown` no servidor e na hidratação; `authenticated` com conta no cache do `/me`; `anonymous` com `null` no cache ou sem cópia; `error` com cópia e o `/me` em erro; `unknown` com cópia e o `/me` carregando. O `provisionalAccount` é a conta da cópia quando há cópia, e `null` sem cópia, no servidor e na hidratação, qualquer que seja o `status`. [use-session.ts:useSession]
- `useLogout({ redirectTo, onError })`: `useMutation` com `mutationKey` `AUTH_MUTATION_KEYS.logout` e `networkMode: 'always'` (sem internet, o logout falha na hora e a sessão local acaba, em vez de ficar pausado). Antes do pedido (`onMutate`), cancela o `/me` que está em andamento no clique: um 401 dele durante o sair não apaga a cópia antes da hora nem mostra "Login" no meio do sair. Um `/me` que começa depois do clique não é coberto (ver `KNOWN-ISSUES.md`). Depois chama `logout` e encerra a sessão no front. [use-logout.ts:useLogout]
- `reloadSession(queryClient)`: cancela o `/me` em andamento e busca de novo com `staleTime: 0` e `networkMode: 'always'` (sem internet, falha na hora em vez de esperar a internet voltar). Devolve `CurrentAccount` ou `null`; outros erros sobem. Usada pelo login e pela escolha do perfil. [queries.ts:reloadSession]
- `isShelterOnly(account)`: `true` quando a conta tem perfil `SHELTER` e não tem `USER`. [profiles.ts:isShelterOnly]
- `missingProfileTypes(account)`: os tipos entre `USER` e `SHELTER` que a conta não tem, nessa ordem. Um tipo desconhecido no `/me` não conta. [profiles.ts:missingProfileTypes]
- `choosesProfileAfterLogin(account)`: `true` para conta com email confirmado e sem perfil. É a regra que leva o login à escolha do perfil. [profiles.ts:choosesProfileAfterLogin]
- `canChooseProfile(account)`: `true` para conta com email confirmado e algum tipo faltando (`missingProfileTypes` não vazio). [profiles.ts:canChooseProfile]
- A cópia (`session-copy.ts`) não sai pelo `index.ts`: só o `/me`, o `useSession` e o `useLogout` a usam. [session-copy.ts]

## Invariantes

- A cópia nunca é a verdade. Ela liga a consulta do `/me` no `useSession` (`enabled` com cópia): sem cópia e sem dado no cache, o `useSession` não faz nenhum pedido. O login busca o `/me` por conta própria, logo depois do `POST /auth/login`. [use-session.ts:useSession]
- A cópia só chega à tela pelo `provisionalAccount`, para mostrar. Ela não muda o `status` nem o `account`: quem decide pela conta (a página de adoção, a escolha do perfil) continua esperando o `/me`. [use-session.ts:useSession]
- Só dois caminhos apagam uma cópia válida: o `/me` com `401` ou `403` (vira `null`) e o logout, que termine como for (sucesso, erro da API ou falha de rede; nos dois casos também põe `null` no `/me`). Outro erro do `/me` sobe para a consulta (`status: 'error'`) e não toca a cópia. Um `/me` cancelado também não toca a cópia, e a consulta volta ao estado de antes da busca. [queries.ts:fetchMe] [use-logout.ts:useLogout]
- O `/me` usa o sinal de cancelamento da consulta, e o logout cancela um `/me` em andamento antes de apagar a cópia: uma resposta atrasada, com os cookies antigos, não grava a cópia de novo. [queries.ts:authQueries] [use-logout.ts:useLogout]
- O `/me` roda uma vez por carga do site (`staleTime` e `gcTime` `Infinity`: o dado não vence nem sai do cache quando a tela que o usa fecha). Na volta à aba, busca de novo só quando a conta não confirmou o email. O login busca de novo de propósito, e a escolha do perfil também, antes e depois de salvar. [queries.ts:authQueries] [queries.ts:reloadSession]
- No servidor e na hidratação, `useSession` devolve `unknown`: o valor do servidor da cópia é uma constante, então o HTML e o primeiro render do navegador saem iguais. [session-copy.ts:getSessionCopyServerSnapshot]
- O cache do `/me` vem antes da cópia: com dado no cache, a sessão é `authenticated` mesmo sem cópia; com `null`, `anonymous`. [use-session.ts:useSession]
- A leitura da cópia é tolerante: basta um objeto com `accountId` em texto e `profiles` em lista. Entradas de `profiles` que não são objeto são descartadas; `description` `null` e `profileType` desconhecido ficam. Enquanto o texto guardado não muda, a leitura devolve o mesmo objeto (o `useSyncExternalStore` exige). [session-copy.ts:getSessionCopySnapshot]
- Nenhuma leitura, escrita ou remoção do `localStorage` lança erro. Armazenamento bloqueado conta como sem cópia. [session-copy.ts]
- A cópia não escuta outras abas (sem evento `storage`): cada aba lê ao montar. Apagar sempre avisa os ouvintes da mesma aba; gravar avisa quando o `localStorage` aceita o dado. [session-copy.ts:subscribeSessionCopy]
- `login` e `logout` esperam o refresh em andamento terminar antes do `POST`: o refresh troca os cookies a cada uso, e uma resposta dele que chega depois do logout ou do login grava de novo os cookies antigos. [mutations.ts:login] [mutations.ts:logout]
- O `useLogout` usa sempre a chave `AUTH_MUTATION_KEYS.logout`: o cabeçalho lê com `useIsMutating` que um sair está em andamento, vindo de qualquer instância. [use-logout.ts:useLogout]
- `canChooseProfile` é a regra única de quem pode escolher um tipo de perfil: o menu da conta e a escolha do perfil dependem dela. [profiles.ts:canChooseProfile]
- `isShelterOnly` é a regra que tira uma conta da adoção: só a conta só de abrigo fica de fora. A página de adoção e o botão do detalhe do pet dependem dela. [profiles.ts:isShelterOnly]
- Só o `/me`, o `useLogout` e o `reloadSession` gravam na cache do `/me`, fora as consultas do `useSession`. Quem precisa da conta atualizada chama o `reloadSession`, e não escreve na cache. A escolha do perfil também pode marcar o `/me` como velho, com `invalidateQueries({ queryKey: AUTH_QUERY_KEYS.me(), refetchType: 'none' })`, sem gravar dado nenhum. [queries.ts:reloadSession] [app/auth/choose-profile/_hooks/use-register-profiles.ts:useRegisterProfiles]
- `useLogout` guarda as opções num `ref`, então o `onError` e o `redirectTo` usados são os do último render. [use-logout.ts:optionsRef]

## Efeitos colaterais

- Rede: `POST /auth/login`, `POST /auth/logout` e `GET /auth/me` pela instância `api`. O login e o logout rodam dentro do `runSessionTransition` de `app/_lib/api`: esperam o refresh em andamento e, enquanto correm, nenhum outro pedido começa um refresh. [mutations.ts:login] [mutations.ts:logout] [queries.ts:fetchMe]
- `localStorage`, chave `buddy_session`: gravada pelo `/me` com `200`, apagada pelo `/me` com `401` ou `403` e pelo logout. Uma vez por carga, na primeira inscrição do `useSession`, a limpeza apaga a chave antiga `buddy_user` e uma `buddy_session` que não dá para ler; depois disso, um dado ilegível só é lido como sem cópia. [session-copy.ts:cleanUpOnce]
- Cache do React Query: `useLogout` cancela o `/me` em andamento e põe `null` em `['auth', 'me']`. `reloadSession` cancela o `/me` em andamento e grava a resposta nova. [use-logout.ts:useLogout] [queries.ts:reloadSession]
- Navegação: `router.push(redirectTo)` depois do logout, se `redirectTo` vier. [use-logout.ts:useLogout]
- `reportError` quando o logout falha, por erro da API ou falha de rede. [use-logout.ts:useLogout]

## Verificação

- Testes em `mutations.test.ts`, `queries.test.ts`, `session-copy.test.ts`, `profiles.test.ts`, `use-session.test.tsx` e `use-logout.test.tsx`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/auth`
