# Sessão pelo `/me` e novo fluxo de adoção (PR 9)

*   **Author:** genesluna
*   **Status:** Proposed
*   **Date:** 2026-12-06

Branch `feature/sessao-e-pedido-de-adocao`, a partir da `develop` em `758bb82`. Back-end conferido na `origin/main` do `buddy-api` (`1e4f3c0`, v3.3.0).

"PR 9", "PR 9b" e "PR 10" são os próximos PRs do plano do front: este PR; a escolha do tipo de perfil depois do primeiro login; o menu do usuário. "Dono" é o autor deste design, que tomou as decisões no brainstorm de 2026-12-06. O PR #142 é a primeira versão da sessão no buddy-client, fechada sem merge; o código dela serviu de base.

--------------------------------------------------------------------------------

## Overview

Este PR muda duas coisas no front.

1. **Quem está logado.** Hoje o front guarda os perfis da pessoa no `localStorage` durante o login e trata esse dado como a verdade. Depois deste PR, a verdade é o `GET /v1/auth/me` da API. O `localStorage` guarda só uma cópia dos dados do `/me` (nunca token). Neste PR, a cópia serve para uma coisa: quando ela não existe, o front não chama o `/me`, e o visitante sem sessão não faz nenhum pedido de sessão.
2. **Pedido de adoção.** Hoje a página `/pet/adoption` tem um formulário (nome, email, mensagem) que não envia nada. Depois deste PR, o formulário sai. A página exige login e mostra uma de quatro mensagens conforme a conta: entrar, confirmar o email, conta só de abrigo ou "ainda não disponível".

A API decide quem está logado. O front guarda a cópia para não perguntar nada quando não há sessão, o interceptor só encerra a sessão quando a API diz que ela acabou, e a página de adoção avisa que o pedido ainda não existe. De quebra, o login passa a mandar o email em minúsculas e troca "Registrar novo abrigo" por "Criar conta".

## The Problem

**A sessão some ao recarregar a página.** O `AuthProvider` lê os perfis do `localStorage` e passa cada um por uma checagem (`isProfileResponse`) que exige `description` em texto e `profileType` `ADOPTER`. A API manda `description: null` e o tipo `USER`. O dado é apagado, e a pessoa perde o login a cada recarga. Um `localStorage` bloqueado pelo navegador derruba a página inteira.

**O interceptor confunde senha errada com sessão vencida.** Um 401 do `POST /auth/login` (senha errada) dispara um `POST /auth/refresh`, que falha e manda o evento `auth:logout`. O formulário só mostra a mensagem certa porque o refresh também responde 401. Qualquer falha do refresh (429, erro do servidor, sem rede) também vira logout.

**O formulário de adoção não envia nada.** Ele aceita nome, email e mensagem, e a API não tem rota de pedido de adoção.

**Conta nova não tem perfil.** Medido em 2026-12-06 na API local: uma conta criada pelo cadastro e com o email confirmado volta do `/me` com `profiles: []`. O cadastro cria só a conta. Uma regra "só adota quem tem perfil `USER`" bloquearia toda pessoa nova.

**Chamar o `/me` sem sessão gera dois erros.** Sem sessão, o `/me` responde 401, o interceptor tenta o refresh, e o refresh responde 401: dois pedidos que falham e dois erros no console a cada visita, e mais uma tentativa gasta do limite do refresh na API.

## Goals

*   Recarregar a página não tira a sessão de quem está logado, com qualquer `description` e qualquer `profileType` que a API mande.
*   Visitante sem cópia guardada não faz nenhum pedido de sessão: zero pedidos ao `/me` e ao refresh, e console sem erro. Pessoa logada faz no máximo um `/me` por carga do site (abrir ou recarregar a aba), na primeira tela que usa a sessão (a adoção e, desde a [escolha do tipo de perfil](escolha-do-tipo-de-perfil.md), o detalhe do pet), fora o `/me` que o login busca.
*   `localStorage` bloqueado não derruba nenhuma página.
*   Senha errada no login mostra o erro do login, sem refresh e sem logout.
*   Só uma resposta da API apaga a cópia: o `/me` com 401 ou 403, ou o logout. Uma falha do refresh por 429, erro do servidor ou falta de rede devolve o erro e mantém a sessão.
*   Só o `/me` e o logout encerram a sessão no front.
*   `/pet/adoption?id=<id>` mostra exatamente um estado, decidido por uma função pura, sem mostrar o estado errado antes do certo.
*   Depois do login vindo da adoção, a pessoa volta para a mesma página, que já mostra o estado de logado. O destino aceita só caminho do próprio site.
*   Login com o email em maiúsculas funciona (o front manda o email em minúsculas).
*   O login troca "Registrar novo abrigo" por "Criar conta".
*   Na adoção, um gênero desconhecido passa a usar a forma masculina (hoje usa a feminina).
*   O PR apaga 8 linhas do `KNOWN-ISSUES.md`: 3 em `app/_entities/auth`, 2 em `app/_lib/api`, 1 em `app/pet/adoption` e 2 em `app/pet/adoption/_components`.

## Non-Goals

*   Enviar o pedido de adoção. A rota não existe no back-end. As regras de quem pode pedir estão registradas para o back-end na [hywenklis/buddy-api#435](https://github.com/hywenklis/buddy-api/issues/435); ver "Riscos e mitigações".
*   Botão "Solicitar adoção" desligado com dica para a conta só de abrigo. Foi feito no PR 9b, junto com a escolha do tipo de perfil ([escolha-do-tipo-de-perfil.md](escolha-do-tipo-de-perfil.md)), quando o front passou a criar essa conta.
*   Fim de sessão nas caches do `QueryClient`. Nenhuma consulta deste PR precisa de sessão além do `/me`. O mecanismo entra com a primeira consulta privada.
*   Menu do usuário e botão de sair (PR 10, em [menu-da-conta.md](./menu-da-conta.md)). A tela de abrigo oferece só "Voltar para <pet>" (o PR 9b acrescenta "Criar perfil de adotante").
*   `middleware.ts`. Nenhuma página tem dado que só quem está logado pode ver.
*   Levar o destino pelo cadastro e pelo "esqueci a senha". Nesses caminhos, a volta ao pet se perde.
*   Assuntos levantados no brainstorm e adiados: formulário de contato, prova de aceite dos termos com versão e IP, repassar o IP real do visitante pelo proxy.
*   Qualquer mudança no back-end.

## Open Questions

*   Os textos das telas e o texto do 403 do login esperam a conferência do dono no Playwright, como nos PRs anteriores.

## Critical User Journeys (CUJs)

### CUJ 1: visitante sem login pede uma adoção

*   **Given**: um navegador sem cópia da sessão; o pet Thor (macho) existe.
*   **When**: a pessoa abre o detalhe do Thor e toca em "Solicitar adoção".
*   **Then**: nenhuma página faz pedido ao `/me`. `/pet/adoption?id=<id>` mostra "Entre para pedir a adoção do Thor" e o botão "Entrar". O console não tem erro.

### CUJ 2: entrar e voltar ao pedido

*   **Given**: a CUJ 1 terminou; a conta tem email confirmado e não é só de abrigo.
*   **When**: a pessoa toca em "Entrar" e entra com `Fulano@Example.com`.
*   **Then**: o login manda o email em minúsculas, busca o `/me`, grava a cópia e troca a página por `/pet/adoption?id=<id>`, que mostra "Adoção do Thor" e "Voltar para o Thor". O `BackButton` da página leva ao detalhe do pet, não ao login nem à mesma página.

### CUJ 3: conta com email não confirmado

*   **Given**: uma conta logada com `isVerified: false`.
*   **When**: a pessoa abre a página de adoção e toca em "Enviar novo link".
*   **Then**: o link vai para o email do `/me`, aparece o toast "Enviamos um novo link para <email>.", e o botão fica desligado durante o envio. Depois de confirmar o email em outra aba e voltar, a página busca o `/me` de novo e passa para "Adoção do Thor".

### CUJ 4: conta só de abrigo abre o link de adoção

*   **Given**: uma conta logada com perfil `SHELTER` e sem `USER` (criada pela API ou, desde o PR 9b, pela escolha do tipo de perfil no site).
*   **When**: a pessoa abre o link de adoção de um pet.
*   **Then**: a página mostra "Perfis de abrigo não pedem adoção", "Para adotar, crie também um perfil de adotante nesta conta.", "Criar perfil de adotante" e "Voltar para <pet>".

### CUJ 5: recarregar a página logado

*   **Given**: uma conta logada com perfil `USER` e `description: null`.
*   **When**: a pessoa recarrega a página de adoção.
*   **Then**: a cópia existe, o `/me` confere uma vez, e a sessão continua.

### CUJ 6: senha errada

*   **Given**: um visitante na tela de login.
*   **When**: ele erra a senha.
*   **Then**: o formulário mostra o erro do login. Nenhum `POST /auth/refresh` sai, e a cópia e o cache do `/me` não mudam.

### CUJ 7: sessão que venceu de verdade

*   **Given**: a cópia existe, mas o refresh token já venceu.
*   **When**: a pessoa abre a página de adoção.
*   **Then**: o `/me` responde 401, o refresh responde 401, o `/me` é repetido uma vez e responde 401, o `/me` vira `null`, a cópia sai, e a página mostra "Entre para pedir a adoção...". Nenhum ciclo de pedidos.

### CUJ 8: várias abas ao mesmo tempo

*   **Given**: duas abas abertas com a cópia, e o cookie de acesso já vencido.
*   **When**: as duas abas fazem pedidos ao mesmo tempo, e as duas tentam o refresh.
*   **Then**: uma aba renova a sessão; a outra recebe 401 no refresh, repete o pedido original uma vez com os cookies novos, e recebe a resposta certa. A cópia continua, e as duas abas seguem logadas. Exceção registrada no `KNOWN-ISSUES.md` (`app/_lib/api`): se a resposta da aba que renovou ainda não chegou ao navegador, a repetição sai com os cookies velhos, e um `/me` repetido assim apaga a cópia.

### CUJ 9: o `/me` falha logo depois do login

*   **Given**: o `POST /auth/login` responde 200, mas o `/me` em seguida responde 500 ou demora demais.
*   **When**: a pessoa envia o formulário de login.
*   **Then**: o formulário mostra "Erro ao fazer login. Tente novamente." e não navega. Nenhuma cópia é gravada.

--------------------------------------------------------------------------------

## Technical Plan (Architecture)

### Fatos conferidos antes

Back-end na `origin/main` do `buddy-api` (`1e4f3c0`, v3.3.0), API local medida em 2026-12-06:

*   `GET /v1/auth/me`: `200` com `{ accountId, email, isVerified, profiles: [{ name, description, profileType }] }`; `description` pode ser `null`; `profileType` é `USER` ou `SHELTER` (perfis `ADMIN` e apagados ficam de fora, então a conta de admin volta com `profiles: []`); `401` sem sessão válida; `403` para conta bloqueada ou apagada.
*   Conta nova com email confirmado volta com `profiles: []` (medido).
*   `POST /v1/auth/login` devolve só `{ profiles }`; os tokens vão nos cookies `access_token` e `refresh_token` (`httpOnly`, `Secure`, `SameSite=Strict`, `Path=/`). O login aceita conta com email não confirmado.
*   Uma falha do `POST /v1/auth/refresh` não apaga os cookies. Só o logout e a troca de senha apagam.
*   `POST /v1/auth/logout` responde `401` quando o cookie de acesso venceu (15 minutos). Por isso o logout continua passando pelo refresh.
*   API publicada: `GET /auth/me` e `POST /auth/refresh` sem cookie respondem `401`.
*   Rotas protegidas fora do `/v1/auth` respondem `403` com a sessão vencida ([hywenklis/buddy-api#429](https://github.com/hywenklis/buddy-api/pull/429), aberto, troca para `401`). Neste PR, "403 quer dizer sem login" vale só para o `/me`.
*   No front, o `QueryClient` fica em `app/_lib/providers`, e o `_lib` não pode importar a entidade `auth`.
*   O `clearAuthState` de hoje chama `cancelQueries()` sem filtro e depois apaga toda consulta fora de `['pets', ...]`, inclusive `['terms', 'active']`.
*   O caminho que o interceptor vê é o `config.url` do pedido, relativo à base `/backend` (que o proxy do Next leva a `/api/v1`): por exemplo, `/auth/login`.

### Desenho

```text
                         navegador
 ┌────────────────────────────────────────────────────────────────┐
 │ localStorage "buddy_session"  (cópia do /me, nunca token)       │
 │        │ lê ao montar                 ▲ grava / apaga           │
 │        ▼                              │                         │
 │  useSession() ──► useQuery(authQueries.me())                    │
 │   (_entities/auth)   enabled: só com cópia                      │
 │                      queryFn: GET /auth/me                      │
 │                          200 → dados (grava a cópia)            │
 │                          401/403 → null (apaga a cópia)         │
 │                                                                 │
 │  login: POST /auth/login → fetchQuery(/me) → router.replace     │
 │  logout: POST /auth/logout → apaga a cópia, /me = null          │
 │                                                                 │
 │  api (axios) ─ interceptor 401 ─► POST /auth/refresh            │
 │     sem refresh em /auth/login e /auth/refresh                  │
 │     refresh 401/403 → repete o pedido original uma vez          │
 │     refresh 429/5xx/rede → devolve o erro, sessão fica          │
 └────────────────────────────────────────────────────────────────┘
                 │ /backend/* (mesma origem, proxy do Next)
                 ▼
            buddy-api (/api/v1)
```

### Sessão

**A cópia.** Fica no `localStorage`, chave `buddy_session`, com o corpo inteiro do `/me` (`accountId`, `email`, `isVerified`, `profiles` com `name`, `description` e `profileType`; decisão do dono, para o menu do PR 10). Nunca token: os tokens estão em cookies `httpOnly` que o JavaScript não lê. Toda leitura, escrita e remoção fica dentro de `try/catch`. A leitura é tolerante: basta um objeto com `accountId` em texto e `profiles` em lista; entradas de `profiles` que não são objeto são descartadas; `description` pode ser `null`; um `profileType` desconhecido fica guardado e não apaga nada. Um dado inválido (JSON quebrado, formato errado) é apagado sem erro na tela. A chave velha `buddy_user` (do `user-storage` antigo) e uma cópia ilegível são apagadas uma vez por carga, na primeira tela que usa a sessão.

A leitura tem três resultados: `copy` (há cópia), `none` (não há) e `unknown` (servidor e hidratação). Um `localStorage` bloqueado conta como `none`: nos navegadores comuns, quem bloqueia o armazenamento do site também bloqueia os cookies dele, então essa pessoa não consegue manter sessão em nenhum desenho.

**A cópia no React.** A leitura usa `useSyncExternalStore`. O valor do servidor é uma constante `unknown`, então o HTML do servidor e o primeiro render do navegador saem iguais, sem aviso de hidratação. A leitura guarda o último texto lido e devolve o mesmo objeto enquanto ele não muda (constantes para `none` e `unknown`). Gravar e apagar a cópia avisam os ouvintes da mesma aba. A cópia não escuta outras abas (sem evento `storage`): cada aba lê ao montar.

**A consulta `/me`.** `authQueries.me()` em `app/_entities/auth/queries.ts`, chave `['auth', 'me']`. O `queryFn` chama `GET /auth/me` com o sinal de cancelamento da consulta: com `200`, grava a cópia e devolve os dados; com `401` ou `403`, apaga a cópia e devolve `null`; qualquer outro erro sobe para a consulta (estado `error`) e não toca a cópia; um pedido cancelado também não toca a cópia, e a consulta volta ao estado de antes. `retry: false`. `staleTime: Infinity` e `gcTime: Infinity`: o `/me` roda uma vez por carga do site, mesmo depois que a tela que o usa fecha. Na volta à aba, busca de novo só quando a conta não confirmou o email: `refetchOnWindowFocus: (query) => (query.state.data && !query.state.data.isVerified ? 'always' : false)`.

**`useSession()`.** Hook da entidade. Roda a consulta só quando a leitura deu `copy`. Devolve `{ status, account, refetch }`:

| Situação | `status` | `account` |
| --- | --- | --- |
| Servidor e hidratação | `unknown` | `null` |
| Cache do `/me` com dados | `authenticated` | os dados |
| Cache do `/me` com `null` | `anonymous` | `null` |
| Sem cópia e sem dado no cache | `anonymous` | `null` |
| Com cópia e `/me` carregando | `unknown` | `null` |
| Com cópia e `/me` com erro | `error` | `null` |

O cache vem antes da cópia: depois do login, o `/me` já está no cache e a tela mostra a sessão sem esperar.

**Tipos.** `ProfileType = 'USER' | 'SHELTER'`; `ProfileResponse.description: string | null`; `CurrentAccount` com os quatro campos; `Session` e `SessionStatus` exportados. `isShelterOnly(account)` (tem `SHELTER` e não tem `USER`) fica na entidade, porque é uma regra sobre a conta.

**Fim de sessão.** Só dois lugares apagam a cópia e põem `null` no `/me`: o `queryFn` do `/me` (com `401` ou `403`) e o `useLogout`. O evento `auth:logout`, o `AuthProvider` e o `PET_PUBLIC_QUERY_KEYS` saem.

### Interceptor

*   Sem refresh para pedidos a `/auth/login` e `/auth/refresh`. O logout continua com refresh.
*   Pedido repetido da fila sai com `_retry`, então um segundo `401` não abre outro refresh.
*   Refresh com `401` ou `403`: repete o pedido original (e os da fila) uma vez. Outra aba pode já ter renovado a sessão, e uma falha do refresh não apaga os cookies, então a repetição usa os cookies novos. Se a repetição falha, devolve o erro dela.
*   Refresh com `429`, erro do servidor ou falta de rede: devolve o erro do refresh e não encerra nada.

### Login e destino

**Login.** O formulário manda o email sem espaços nas pontas e em minúsculas ([hywenklis/buddy-api#434](https://github.com/hywenklis/buddy-api/issues/434)), com `autoCapitalize='none'`, `autoCorrect='off'` e `spellCheck={false}` no campo. Depois do `POST /auth/login`, o hook cancela um `/me` que ainda esteja rodando (ele levaria os cookies da conta anterior, e o `fetchQuery` o reaproveitaria) e busca o `/me` com `queryClient.fetchQuery({ ...authQueries.me(), staleTime: 0 })` (o `queryFn` grava a cópia). Com dados, chama o `onSuccess` do formulário, que faz `router.replace(destino)`. Se o `/me` falha ou volta `null`, o formulário mostra "Erro ao fazer login. Tente novamente." e não navega. Um `403` do login mostra "Esta conta não está ativa.". "Registrar novo abrigo" vira "Criar conta".

**`safeRedirectPath(raw)`.** Função pura em `app/_lib`. Recebe o valor já decodificado do `searchParams`. Aceita só texto que comece com `/`; interpreta com `new URL(raw, 'https://buddy.local')`; exige a mesma origem; exige que o `pathname` final comece com uma `/` só (nunca `//`); recusa caminho que comece com `/auth/`; devolve `pathname + search + hash`. Qualquer outra entrada vira `/`. A checagem olha o resultado, não o texto que chegou: o parser de URL resolve `..` e `.` e pode transformar uma entrada como `/x/..//evil.com` em `//evil.com`.

**Logout.** `useLogout` fica (a tela é o menu da conta, em [menu-da-conta.md](./menu-da-conta.md)): `POST /auth/logout`; no sucesso ou no erro, cancela um `/me` em andamento, apaga a cópia e põe `null` no `/me`.

### Página `/pet/adoption`

`page.tsx` (servidor) confere o `id` com `z.string().uuid()`, como a página de detalhe faz, e chama `notFound()` se o `id` for inválido (inclusive repetido). Deixa de ler `name` e `gender` da URL; links velhos com esses parâmetros continuam a funcionar. Um componente cliente busca o pet (`petQueries.detail(id)`, a mesma chave do detalhe, então quem vem do detalhe já tem o pet no cache) e a sessão (`useSession`), e passa os dois para a função pura `resolveAdoptionState`. O `id` já foi conferido no servidor; das linhas abaixo, a primeira que vale decide:

| # | Situação | Estado |
| --- | --- | --- |
| 1 | pet sem dado e carregando, ou sessão `unknown` | `skeleton`: título, duas linhas de texto e botão |
| 2 | pet com erro e sem dado | `pet-error`: erro com "Tentar novamente" |
| 3 | pet `null` (a API não achou) | 404 |
| 4 | sessão `error` | `session-error`: erro com "Tentar novamente" |
| 5 | sessão `anonymous` | `sign-in` |
| 6 | conta só de abrigo | `shelter` |
| 7 | `isVerified` falso | `verify-email` |
| 8 | o resto | `coming-soon` |

A decisão usa os dados do cache, não o `isError`: uma nova busca que falha com dado no cache não troca o estado.

Textos (a conferir na tela com um pet macho, uma fêmea e um sem nome):

| Estado | Título | Texto | Botão |
| --- | --- | --- | --- |
| `sign-in` | Entre para pedir a adoção do Thor / da Mel / deste pet | Para pedir uma adoção, você precisa entrar na sua conta. Assim o abrigo sabe quem está pedindo e consegue falar com você. | Entrar |
| `verify-email` | Confirme seu email | Enviamos um link para <email>. Abra o link e volte aqui para pedir a adoção do Thor / da Mel / deste pet. | Enviar novo link |
| `shelter` | Perfis de abrigo não pedem adoção | Para adotar, crie também um perfil de adotante nesta conta. | Criar perfil de adotante (leva à escolha do tipo de perfil) e Voltar para o Thor / a Mel / o pet |
| `coming-soon` | Adoção do Thor / da Mel / deste pet | O pedido de adoção pelo site ainda não está disponível. Quando estiver, ele vai ficar nesta página. | Voltar para o Thor / a Mel / o pet |
| `pet-error` | Não conseguimos carregar este pet | Pode ser a conexão ou uma falha nossa. Tente de novo em instantes. | Tentar novamente |
| `session-error` | Não conseguimos confirmar a sua conta | Pode ser a conexão ou uma falha nossa. Tente de novo em instantes. | Tentar novamente |

"Deste pet" e "o pet" aparecem quando o nome vem vazio. O gênero vem do pet (`Macho`, `Fêmea`; outro valor usa a forma masculina).

**"Entrar".** Leva a `/auth/login?redirect=` + `/pet/adoption?id=<id>`, montado com `URLSearchParams` a partir do `id` (nunca da URL atual). Navega com `replace`: o histórico fica [detalhe, login] e, depois do login, [detalhe, adoção], e o `BackButton` da página leva ao detalhe. Num link aberto em aba nova, o `BackButton` vai para `/` (o contrato atual dele).

**"Enviar novo link".** `useMutation` com o `requestEmailVerification` da entidade `account`, dentro do componente do aviso, com o email do `/me`. Desligado durante o envio. Sucesso: toast "Enviamos um novo link para <email>." com `id` `'adoption-resend-verification'`. Erro dentro da tela, com `role='alert'`, como a tela `/auth/verification-pending` faz: `429` com "Muitas tentativas. Aguarde antes de tentar novamente."; outro erro com "Erro ao reenviar email. Tente novamente.". O erro some no próximo clique.

**Visual.** `HorizontalLayout`, sem card, sem ícone grande, sem foto; título `brand-600`, texto `content-300`, 467 px no máximo; centralizado abaixo de 1024 px e à esquerda a partir de 1024 px. O erro do "Enviar novo link" segue a regra das telas de autenticação do `DESIGN-SYSTEM.md` ("Onde mostrar cada aviso"). Os estados `pet-error` e `session-error` ocupam a tela como os outros avisos (título, texto e botão cheio "Tentar novamente"); a nova busca volta a mostrar o esqueleto. O esqueleto tem `role='status'`, `aria-busy` e o nome "Carregando"; o bloco de erro tem `role='alert'`, como as telas de erro do app. Nenhum token de design novo. Foco visível; nenhuma animação nova.

### Detalhe do pet

O link "Solicitar adoção" leva só o `id`. Desde o PR 9b, a conta só de abrigo vê o botão desligado com dica ([escolha-do-tipo-de-perfil.md](escolha-do-tipo-de-perfil.md)).

--------------------------------------------------------------------------------

## Alternatives Considered

### Alternativa A: sessão só pelo `/me`, sem nada no `localStorage`

*   **Pros**: um lugar só para o estado da sessão; nenhum dado da conta no navegador.
*   **Cons**: o visitante sem sessão paga dois pedidos que falham (`/me` e refresh) e deixa dois erros no console a cada carga, e o refresh sem sessão gasta o limite de tentativas da API.
*   **Reason for Rejection**: Rejected by author: a cópia evita esses pedidos e a API continua a decidir. O defeito do PR #142 era tratar a cópia como verdade e apagá-la com uma checagem estrita, não o `localStorage` em si.

### Alternativa B: cookie de dica no domínio do front

*   **Pros**: o servidor do Next também lê o cookie; sem dado da conta no navegador.
*   **Cons**: um segundo mecanismo para manter em dia (gravar no login e no refresh, apagar no fim da sessão).
*   **Reason for Rejection**: Rejected by author: a cópia no `localStorage` já faz esse papel e ainda serve ao menu do PR 10.

### Alternativa C: ler o cookie `refresh_token` no servidor do Next

*   **Pros**: o servidor sabe, antes do HTML, se há uma sessão provável.
*   **Cons**: com `SameSite=Strict`, o primeiro pedido de uma página aberta a partir de outro site (WhatsApp, email) chega sem cookie, e a pessoa parece deslogada; prende o front ao nome de um cookie interno da API.
*   **Reason for Rejection**: Rejected by author: quebra no link aberto a partir de outro site e faz o front depender de um detalhe interno do back-end.

### Alternativa D: `middleware.ts` protegendo a página de adoção

*   **Pros**: o redirecionamento acontece antes de a página aparecer.
*   **Cons**: nenhuma página tem dado que só quem está logado pode ver; a página de adoção precisa mostrar uma mensagem, não redirecionar; o mesmo problema de `SameSite=Strict` da alternativa C.
*   **Reason for Rejection**: Rejected by author: entra junto com a primeira página que tiver dado privado.

### Alternativa E: só quem tem perfil `USER` pede adoção

*   **Pros**: regra simples e igual ao modelo v2 de pedido do back-end, que liga o pedido a um perfil.
*   **Cons**: o cadastro não cria perfil (medido), então toda conta nova seria bloqueada, e a mensagem "Perfis de abrigo não pedem adoção" apareceria para quem não é abrigo.
*   **Reason for Rejection**: Rejected by author: bloqueia apenas a conta só de abrigo. A escolha do tipo de perfil vem no PR 9b.

### Alternativa F: escolher o tipo de perfil no cadastro

*   **Pros**: toda conta nasceria com perfil.
*   **Cons**: a rota de perfil exige login e email confirmado, que a pessoa ainda não tem no cadastro.
*   **Reason for Rejection**: impossível com o contrato atual. Vai para o PR 9b, depois do primeiro login.

### Alternativa G: botão desligado com dica no detalhe, já neste PR

*   **Pros**: a conta só de abrigo vê o motivo no próprio botão.
*   **Cons**: o front ainda não cria essa conta; pede um componente novo (`Popover`), regras de mouse, toque, teclado e foco, um texto escondido para o leitor de tela e uma troca do botão quando o `/me` responde. Não há aviso de hidratação: o detalhe mostra o esqueleto até o pet chegar, então o botão nunca sai no HTML do servidor.
*   **Reason for Rejection**: Rejected by author (adiado): entrou no PR 9b, junto com a escolha "abrigo" ([escolha-do-tipo-de-perfil.md](escolha-do-tipo-de-perfil.md)).

### Alternativa H: "Entrar com outra conta" na tela de abrigo

*   **Pros**: dá uma saída para quem entrou com a conta errada.
*   **Cons**: precisa do fluxo de sair, que só chega com o menu do usuário.
*   **Reason for Rejection**: Rejected by author: fica só "Voltar para <pet>". Desde o PR 9b, o aviso também tem "Criar perfil de adotante" ([escolha-do-tipo-de-perfil.md](escolha-do-tipo-de-perfil.md)).

### Alternativa I: botão "Criar conta" na tela sem login

*   **Pros**: um caminho direto para quem não tem conta.
*   **Cons**: dois botões na tela; a volta ao pet se perde no cadastro de qualquer jeito.
*   **Reason for Rejection**: Rejected by author: a tela fica só com "Entrar"; o login ganha "Criar conta".

### Alternativa J: mensagem no login quando vem da adoção

*   **Pros**: a pessoa lembra por que está no login.
*   **Cons**: mais um estado na tela de login.
*   **Reason for Rejection**: Rejected by author: uma linha a mais no login não ajuda quem acabou de ler o motivo na tela anterior.

### Alternativa K: foto do pet nas telas de adoção

*   **Pros**: ajuda a lembrar qual pet foi escolhido.
*   **Cons**: quebra a regra das telas de autenticação (sem imagem acima do título); mais estados (foto carregando, foto quebrada).
*   **Reason for Rejection**: Rejected by author: o nome no título basta.

### Alternativa L: cópia só com o mínimo (sem nome e sem email)

*   **Pros**: nenhum dado pessoal no navegador.
*   **Cons**: o menu do PR 10 esperaria o `/me` para mostrar o nome.
*   **Reason for Rejection**: Rejected by author: mostrar o nome no menu do PR 10 sem esperar o `/me` vale o custo de privacidade, registrado em "Riscos e mitigações".

### Alternativa M: dividir o PR 9 em dois (sessão, depois adoção)

*   **Pros**: PRs menores.
*   **Cons**: a sessão sozinha não tem tela que a use; duas rodadas de revisão e de docs.
*   **Reason for Rejection**: Rejected by author: dois PRs dobram revisão e docs sem entregar nada que se possa ver na tela entre eles.

### Alternativa N: lista fechada de destinos do `redirect`

*   **Pros**: a regra mais simples.
*   **Cons**: a próxima página que pedir login precisa mudar a lista.
*   **Reason for Rejection**: Rejected by author: um validador de caminho do próprio site, com tabela de testes, serve a esta e às próximas páginas.

### Alternativa O: fim de sessão nas caches do `QueryClient`, já neste PR

*   **Pros**: um lugar só para encerrar a sessão quando existirem consultas privadas.
*   **Cons**: nenhuma chamada deste PR chega a ele: as rotas usadas são públicas, o `/me` vira `null` sozinho e o logout limpa tudo; seriam cinco arquivos sem uso real.
*   **Reason for Rejection**: Rejected by author (adiado): entra com a primeira consulta privada.

### Alternativa P: travar o refresh entre abas (`navigator.locks` ou `BroadcastChannel`)

*   **Pros**: só uma aba renova a sessão de cada vez.
*   **Cons**: precisa de alternativa para navegador sem a API, e um refresh parado prende as outras abas até o tempo limite de 30 s.
*   **Reason for Rejection**: Rejected by author: repetir o pedido original uma vez resolve, porque uma falha do refresh não apaga os cookies.

--------------------------------------------------------------------------------

## Riscos e mitigações

*   **Sessão válida que aparece deslogada.** Se a cópia some e os cookies continuam válidos (a pessoa limpa o armazenamento do site, por exemplo), o front não chama o `/me` até o próximo login. Mitigação: só uma resposta da API apaga a cópia, e o interceptor repete o pedido antes de desistir. Aceito: um novo login resolve. Um caso raro que chega aqui está no `KNOWN-ISSUES.md` (`app/_lib/api`): a repetição com cookies velhos entre abas.
*   **Aba aberta por muito tempo.** Com `staleTime: Infinity`, uma aba que fica aberta mostra a sessão da última carga. Aceito: neste PR não existe ação privada; a página de adoção busca o `/me` ao carregar.
*   **Privacidade.** A cópia guarda email e nome do perfil no navegador até sair por um destes caminhos: logout, `/me` com `401` ou `403`. Aceito pelo dono, para o menu do PR 10. O menu acabou com o texto fixo "Minha conta" ([menu-da-conta.md](./menu-da-conta.md)), e a cópia continua inteira para a futura página de perfil (decisão do dono, 2026-12-07).
*   **Regras de adoção só na tela.** Nenhuma regra da tela vale como segurança. Hoje não há rota de pedido, então não há o que contornar. Quando a rota existir, a API confere as mesmas regras com os dados do banco e da sessão: [hywenklis/buddy-api#435](https://github.com/hywenklis/buddy-api/issues/435).
*   **Refresh com `429`.** O refresh pode responder `429`. A página mostra "Tentar novamente", e a sessão fica.
*   **`/me` lento.** O esqueleto da adoção espera o `/me`; o pior caso segue o tempo limite de 30 s do `axios` do app. Sem internet, as consultas ficam pausadas e o esqueleto fica na tela até a conexão voltar (no `KNOWN-ISSUES.md`). Depois de "Tentar novamente", o foco do teclado cai no `body` (também no `KNOWN-ISSUES.md`).

## Non-Functional Requirements

*   **Segurança**: a cópia só muda o que a tela mostra; quem decide é a API, pelos cookies `httpOnly`. A cópia nunca guarda token. O destino do login passa por `safeRedirectPath`.
*   **Pedidos**: visitante sem cópia: zero pedidos de sessão. Pessoa logada: um `GET /auth/me` por carga do site. A página de adoção reaproveita o pet do cache do detalhe.
*   **Rollout e rollback**: só front, sem variável nova. Reverter o PR volta ao `localStorage` antigo; a chave `buddy_session` fica esquecida no navegador, sem efeito, e quem teve `buddy_user` apagada entra de novo. A API publicada já tem o `/me` (`401` medido em 2026-12-06).

## Future Improvements

*   **Tela na hora pela cópia** (PR 10): feito em [menu-da-conta.md](./menu-da-conta.md), pelo `provisionalAccount` do `useSession`.
*   **Fim de sessão nas caches do `QueryClient`**, com a primeira consulta privada.
*   **Menu do usuário e botão de sair** (PR 10): feito em [menu-da-conta.md](./menu-da-conta.md). A tela de abrigo pode ganhar "Entrar com outra conta".
*   **`middleware.ts`** quando existir a primeira página com dado privado.
*   **Destino pelo cadastro e pelo "esqueci a senha"**, para a volta ao pet não se perder.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

### Fases

Cada fase compila e passa nos testes. Depois de cada uma: `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture` e `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` nas pastas da fase.

1. **`_lib`**: itens 17 a 21. O `AuthProvider` antigo continua a funcionar sem o evento `auth:logout` até a fase 2.
2. **Entidade `auth`, chaves de pet, layout e login**: itens 1 a 16 e 22 a 30.
3. **Adoção e detalhe**: itens 31 a 44.
4. **Docs**: itens 45 a 52.

### Target Files to Create/Modify

#### Entidade `auth`

1. **`app/_entities/auth/model.ts`** (Modify). `ProfileType = 'USER' | 'SHELTER'`; `ProfileResponse.description: string | null`; tipo novo `CurrentAccount { accountId: string; email: string; isVerified: boolean; profiles: ProfileResponse[] }`. `AuthRequest` e `AuthResponse` ficam. Motivo: os tipos de hoje (`ADOPTER`, `description: string`) não batem com a API.
2. **`app/_entities/auth/query-keys.ts`** (Create). `AUTH_QUERY_KEYS = { all: ['auth'], me: () => ['auth', 'me'] }`, no padrão de `pet` e `terms`.
3. **`app/_entities/auth/session-copy.ts`** (Create). Chave `buddy_session`. Tipo `SessionCopyRead = { kind: 'copy'; account: CurrentAccount } | { kind: 'none' } | { kind: 'unknown' }`. `getSessionCopySnapshot()`: lê o texto guardado; devolve o mesmo objeto enquanto o texto não muda; constantes para `none` e `unknown`; leitura tolerante (descarta entradas de `profiles` que não são objeto); `localStorage` bloqueado vira `none`. `getSessionCopyServerSnapshot()`: a constante `unknown`. `writeSessionCopy(account)` e `clearSessionCopy()`: gravam ou apagam e avisam um `Set` de ouvintes. `subscribeSessionCopy(listener)`: só ouvintes da mesma aba, sem evento `storage`. A limpeza de `buddy_user` e de dado inválido roda uma vez por carga (flag de módulo), fora da leitura. Tudo em `try/catch`.
4. **`app/_entities/auth/session-copy.test.ts`** (Create). Sem cópia: `none`. Cópia boa com `description: null`: `copy`. `profileType` desconhecido mantido. Entrada de `profiles` que não é objeto descartada. JSON quebrado e formato errado apagados. `SecurityError` na leitura, na escrita e na remoção: nunca lança, leitura vira `none`. Duas leituras sem mudança devolvem o mesmo objeto (`toBe`). Gravar e apagar avisam o ouvinte. Valor do servidor: `unknown`. `buddy_user` apagada uma vez.
5. **`app/_entities/auth/queries.ts`** (Create). `fetchMe(signal)`: `GET /auth/me` pela instância `api`, com o `signal` da consulta (um pedido cancelado não toca a cópia); `200` grava a cópia e devolve `CurrentAccount`; `401` e `403` apagam a cópia e devolvem `null`; outro erro relança sem tocar a cópia. `authQueries.me()`: `queryOptions` com `AUTH_QUERY_KEYS.me()`, `fetchMe`, `retry: false`, `staleTime: Infinity`, `gcTime: Infinity`, `refetchOnWindowFocus: (query) => (query.state.data && !query.state.data.isVerified ? 'always' : false)`.
6. **`app/_entities/auth/queries.test.ts`** (Create). Usa a instância real (`api` e `refreshApi`) com `MockAdapter` nas duas, como `app/_lib/api/axios-instance.test.ts`, com `NEXT_PUBLIC_API_URL` definido. Casos: `200` grava a cópia; `401`, refresh `401`, `/me` repetido `401`: `null`, cópia apagada, um refresh só; `403`: `null` e cópia apagada; `500`: rejeita e a cópia fica; `401` com refresh `429` ou sem rede: rejeita e a cópia fica; `401`, refresh `200`, `/me` `200`: devolve a conta com um refresh só; o `refetchOnWindowFocus` devolve `'always'` só para conta com `isVerified: false`.
7. **`app/_entities/auth/profiles.ts`** (Create). `isShelterOnly(account: CurrentAccount): boolean`, com `profiles.some`. Não confere se o tipo é conhecido.
8. **`app/_entities/auth/profiles.test.ts`** (Create). Lista vazia, só `USER`, só `SHELTER`, os dois, tipo desconhecido.
9. **`app/_entities/auth/use-session.ts`** (Create). `useSession(): Session`, com `Session = { status: SessionStatus; account: CurrentAccount | null; refetch: () => void }` e `SessionStatus = 'unknown' | 'anonymous' | 'authenticated' | 'error'`. Lê a cópia com `useSyncExternalStore` (itens 3); roda `useQuery({ ...authQueries.me(), enabled: leitura.kind === 'copy' })`; devolve o estado pela tabela de "Sessão" (o cache vem antes da cópia).
10. **`app/_entities/auth/use-session.test.tsx`** (Create). Uma linha de teste por linha da tabela de "Sessão": render no servidor com `renderToString` dentro de um `QueryClientProvider` (`unknown`); sem cópia: `anonymous` e nenhum pedido; com cópia e `/me` carregando: `unknown`; `/me` com dados: `authenticated`; `/me` `null`: `anonymous`; com cópia e `/me` `500`: `error`; cache com dados e sem cópia: `authenticated`.
11. **`app/_entities/auth/use-logout.ts`** (Modify). Tira o `useAuth`. Depois do `POST /auth/logout`, com sucesso ou erro: `cancelQueries` do `/me`, `clearSessionCopy()` e `setQueryData(AUTH_QUERY_KEYS.me(), null)`. O resto (redirecionar, `reportError`, `onError`) fica.
12. **`app/_entities/auth/use-logout.test.tsx`** (Modify). Sem `AuthProvider`. Confere cópia apagada e `/me` `null`, no sucesso e no erro.
13. **`app/_entities/auth/auth-context.tsx`**, **`auth-context.test.tsx`**, **`use-auth.ts`**, **`use-auth.test.ts`**, **`user-storage.ts`**, **`user-storage.test.ts`** (Delete). Substituídos pela cópia, pela consulta e pelo `useSession`.
14. **`app/_entities/auth/index.ts`** (Modify). Exporta `AuthRequest`, `AuthResponse`, `ProfileResponse`, `ProfileType`, `CurrentAccount`, `Session`, `SessionStatus`, `login`, `logout`, `authQueries`, `AUTH_QUERY_KEYS`, `useSession`, `useLogout`, `isShelterOnly`. Sai tudo do `AuthProvider` e do `user-storage`. `clearSessionCopy` não é exportado.
15. **`app/_entities/auth/README.md`** (Modify). Reescrito: interface, invariantes (a cópia nunca é a verdade; só uma resposta da API a apaga; `401` e `403` do `/me` viram `null`; uma busca do `/me` por carga; só a cópia liga a consulta) e efeitos (`localStorage` `buddy_session`, `GET /auth/me`).

#### Outras entidades

16. **`app/_entities/pet/query-keys.ts`**, **`app/_entities/pet/README.md`**, **`app/_entities/terms/README.md`**, **`app/_entities/README.md`** (Modify). Sai o `PET_PUBLIC_QUERY_KEYS` (o logout não apaga mais consultas por chave). No README de pet, sai a linha da interface (:14) e a invariante do prefixo `'pets'` (:22). No de terms, sai a frase do logout que apaga `['terms', 'active']` (:19). No de entidades, a linha de `auth` (:5, :10) descreve a sessão pelo `/me` e a cópia; a linha de `pet` (:11) perde "as chaves de cache que o logout preserva".

#### `_lib`

17. **`app/_lib/api/axios-instance.ts`** (Modify). Sem refresh quando o `config.url` é `/auth/login` ou `/auth/refresh`. Pedido da fila repetido com `_retry = true`. Refresh com `401` ou `403`: repete o pedido original e os da fila uma vez e devolve o resultado ou o erro dessa repetição. Outro erro do refresh: rejeita com esse erro. Sai o `window.dispatchEvent('auth:logout')`. Motivo: um `401` do login (senha errada) disparava refresh e logout, e uma falha qualquer do refresh encerrava a sessão.
18. **`app/_lib/api/axios-instance.test.ts`** (Modify). Senha errada no login: nenhum refresh. `401` no `/auth/refresh` pela instância `api`: nenhum refresh. Logout com `401`: tenta o refresh. Fila: dois pedidos com `401`, um refresh só, os dois repetidos com `_retry`, e um segundo `401` não abre outro refresh. Refresh `401` e `403`: o pedido original é repetido uma vez (com sucesso quando outra aba renovou; com o erro dele quando não). Refresh `429`, `500` e erro de rede: o erro do refresh, sem repetição. Nenhum evento `auth:logout`.
19. **`app/_lib/api/README.md`**, **`app/_lib/providers/README.md`** (Modify). Contrato novo do interceptor; a lista de quem usa a instância passa a "account, auth, pet e terms" (:5). No de providers, sai "por fora do `AuthProvider`, que depende dele" (:5).
20. **`app/_lib/safe-redirect.ts`** (Create). `safeRedirectPath(raw: unknown): string`, com a regra de "Login e destino". Funciona no servidor (origem fixa `https://buddy.local`, sem `window`).
21. **`app/_lib/safe-redirect.test.ts`** (Create) e **`app/_lib/README.md`** (Modify). Tabela: volta igual: `/pet/adoption?id=<uuid>`, `/pet/adoption?id=<uuid>#x`. Vira `/`: `//evil.com`, `/\evil.com`, `\evil.com`, `https://evil.com`, `javascript:alert(1)`, `/x/..//evil.com`, `/.//evil.com`, `/\t/evil.com`, `/auth/login`, `/auth/login?redirect=//evil.com`, `''`, `undefined`, `['/a', '/b']`. Fica caminho do site: `/%2F%2Fevil.com` → `/%2F%2Fevil.com`. No README, `safeRedirectPath` na interface e o teste novo na lista (:33).

#### Raiz e login

22. **`app/layout.tsx`** (Modify). Sai o `AuthProvider`; `Toaster` e `SpeedInsights` ficam dentro do `ReactQueryProvider`.
23. **`app/README.md`** (Modify). O `RootLayout` passa a `ReactQueryProvider` com os filhos, `Toaster` e `SpeedInsights` (:9); sai a menção ao `AuthProvider` no `GlobalError` (:12); sai a invariante do `AuthProvider` e do `clearAuthState` (:30).
24. **`README.md`** (Modify). A linha de privacidade (:134) passa a dizer que o app guarda no `localStorage` uma cópia do `GET /auth/me` (chave `buddy_session`: conta, email, confirmação e perfis), nunca token.
25. **`app/auth/login/page.tsx`** (Modify). `async`, lê `searchParams.redirect`, passa `safeRedirectPath(redirect)` ao formulário como `redirectTo`.
26. **`app/auth/login/page.test.tsx`** (Create). Destino válido chega ao formulário; destino de fora vira `/`.
27. **`app/auth/login/_components/login-form.tsx`** (Modify). Prop `redirectTo?: string` (padrão `/`); `router.replace(redirectTo)` no sucesso; schema com `trim()` e `toLowerCase()` antes do `email()`; `autoCapitalize='none'`, `autoCorrect='off'` e `spellCheck={false}` no campo de email; `403` com "Esta conta não está ativa."; falha do `/me` depois do login com "Erro ao fazer login. Tente novamente."; "Criar conta" no lugar de "Registrar novo abrigo", sem `aria-label` que repita o texto. Motivo: o celular põe maiúscula no começo do email e a sessão falhava; a tela sem login não tem "Criar conta", então o login ganha o link.
28. **`app/auth/login/_components/login-form.test.tsx`** (Modify). Sem `AuthProvider`. Email `Fulano@Example.com ` vai como `fulano@example.com`; `router.replace` com o destino; `403`; falha do `/me` mostra o erro e não navega; "Criar conta" leva a `/auth/register`.
29. **`app/auth/login/_hooks/use-login.ts`** (Modify). Tira o `useAuth`. No sucesso do `POST /auth/login`: `await queryClient.cancelQueries({ queryKey: AUTH_QUERY_KEYS.me() })` e `await queryClient.fetchQuery({ ...authQueries.me(), staleTime: 0 })`; com dados, chama o `onSuccess` de quem usa; com `null` ou erro, chama o `onError` com um erro próprio de "sessão não confirmada", que o formulário mostra como o erro geral.
30. **`app/auth/login/_hooks/use-login.test.tsx`** e os READMEs **`app/auth/login/README.md`**, **`_components/README.md`**, **`_hooks/README.md`** (Modify). Teste: o `/me` é buscado antes do `onSuccess`; `/me` com erro ou `null` chama o `onError` e não o `onSuccess`; erro do login não busca o `/me`. READMEs: destino, email em minúsculas, `/me` depois do login, "Criar conta".

#### Adoção e detalhe

31. **`app/pet/adoption/_config/adoption-state.ts`** (Create). `AdoptionState = 'skeleton' | 'pet-error' | 'not-found' | 'session-error' | 'sign-in' | 'shelter' | 'verify-email' | 'coming-soon'`. `resolveAdoptionState(input: { pet: Pet | null | undefined; petStatus: 'pending' | 'error' | 'success'; session: Pick<Session, 'status' | 'account'> }): AdoptionState`, na ordem da tabela. `petPhrases(pet: Pet | null | undefined): { ofPet: string; toPet: string }`, com o nome sem espaços nas pontas ("do Thor" / "da Mel" / "deste pet" e "o Thor" / "a Mel" / "o pet").
32. **`app/pet/adoption/_config/adoption-state.test.ts`** (Create). Cada linha da tabela, inclusive a conta sem perfil (vai para `verify-email` ou `coming-soon`), a conta com `USER` e `SHELTER` (não é `shelter`), a nova busca que falha com dado no cache (não troca o estado). Frases com `Macho`, `Fêmea`, outro valor e nome vazio ou só com espaços.
33. **`app/pet/adoption/_config/README.md`** (Create). As funções e o motivo da ordem.
34. **`app/pet/adoption/page.tsx`** (Modify). Confere o `id` com `z.string().uuid()` (inclusive repetido) e chama `notFound()`; `metadata` com `title: 'Buddy | Adoção'` e `description: 'Pedido de adoção'`; renderiza o `AdoptionGate` com `petId` no `HorizontalLayout`. Deixa de ler `name` e `gender` da URL: o portão busca o pet pelo `id`.
35. **`app/pet/adoption/page.test.tsx`** (Modify). `id` inválido ou repetido: 404; `id` válido: o portão recebe o `petId`.
36. **`app/pet/adoption/_components/adoption-gate.tsx`** (Create). Cliente, props `{ petId: string }`. `useQuery(petQueries.detail(petId))` e `useSession()`; chama `resolveAdoptionState` e mostra o esqueleto, o erro com "Tentar novamente" ou o aviso, ou chama `notFound()`.
37. **`app/pet/adoption/_components/adoption-notice.tsx`** (Create). Props `{ state, pet, account, petId }`. Título, texto e botão de cada estado, pela tabela de textos. "Entrar" é um `Link` com `replace` para o destino montado com o `id`. "Voltar para" leva a `/pet/details?id=<id>`. "Enviar novo link": `useMutation` com `requestEmailVerification`, toast e erro dentro da tela como em "Página `/pet/adoption`".
38. **`app/pet/adoption/_components/adoption-skeleton.tsx`** (Create). `Skeleton` com a forma do título, de duas linhas de texto e do botão, no alinhamento das telas de autenticação.
39. **`app/pet/adoption/_components/adoption-gate.test.tsx`** (Create). Cada estado na tela com o texto certo; "Entrar" com `replace` e o destino codificado; nenhum pedido ao `/me` sem cópia; "Tentar novamente" nos estados `pet-error` e `session-error`, com o esqueleto durante a nova busca; "Enviar novo link" desligado durante o envio, toast no sucesso, `429` e outro erro dentro da tela, erro que some no próximo clique.
40. **`app/pet/adoption/_components/pet-adoption-form.tsx`** (Delete). O formulário sai: a API não tem rota de adoção, e a página passa a mostrar só o aviso de cada estado.
41. **`app/pet/adoption/README.md`**, **`app/pet/adoption/_components/README.md`**, **`app/pet/README.md`** (Modify). O contrato novo da página. No README de pet, a adoção deixa de ser formulário (:12), `_config` deixa de ser só os filtros (:11), e a lista de testes ganha os novos (:26).
42. **`app/pet/details/_components/pet-details-card.tsx`** (Modify). O link de adoção leva só o `id`.
43. **`app/pet/details/_components/pet-details.test.tsx`** (Modify). O link de adoção leva só o `id`.
44. **`app/pet/details/_components/README.md`** (Modify). A invariante do link (:19) passa a dizer que ele leva só o `id`.

#### Documentação

45. **`ARCHITECTURE.md`** (Modify). Árvore da entidade `auth` e do `_lib` (:103-111, com `safe-redirect.ts`); exemplos com `ProfileType` (:330), `description` (:310), `PET_PUBLIC_QUERY_KEYS` (:732), `useLogin` com `setAuthUser` (:631-659), `LoginForm` com `router.push('/')` (:568), testes com `<AuthProvider>` (:878, :905) e `jest.mock` de `use-auth` (:970-974), ordem de imports com `useAuth` (:1280), import proibido em `auth-context.tsx` (:229); tabela de nomes sem `auth-context.tsx`; a adoção deixa de ser "Formulário de adoção".
46. **`CLAUDE.md`** (Modify). Árvore da entidade `auth`; `_lib` com `safe-redirect.ts` (:115-118); "Pet adoption form" trocado; comentário de `_config` (:128) e os locais de teste (:192, :198) com `adoption/_config`.
47. **`KNOWN-ISSUES.md`** (Modify). Apaga as 3 linhas de `app/_entities/auth`, as 2 de `app/_lib/api`, a de `app/pet/adoption` e as 2 de `app/pet/adoption/_components` (resolvidas por este PR), e registra os casos raros achados nas revisões: 1 em `app/_lib/api` e 3 em `app/pet/adoption/_components`.
48. **`docs/designs/sessao-e-pedido-de-adocao.md`** (Create). Este design.
49. **`docs/designs/README.md`** (Modify). Registro do design no índice e a regra de nomes.
50. **`docs/designs/*.md`** (Rename). Os 6 designs antigos com nomes pela parte do app (`git mv`), links atualizados.
51. **`CONTRIBUTING.md`** (Modify). O caminho do design aponta para a regra de nomes.
52. **`.docs/retomar-front-auth.md`** (local, fora do git). Decisões deste PR e o prompt do PR 9b com o botão do abrigo.

### Verification Plan

*   **Testes das pastas tocadas**, durante o trabalho: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/auth app/_lib app/auth/login app/pet` (o valor de teste que o CI usa; sem ele, as suítes que importam o `axios-instance` falham).
*   **Suíte inteira uma vez**, no fim: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test`, porque tirar exports pode quebrar testes fora dessas pastas.
*   **Tipos e regras**: `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`.
*   **Build** numa cópia em `scratchpad` (pasta temporária da sessão), nunca na pasta principal, porque o `pnpm dev:local` do dono usa a mesma `.next`: copiar os arquivos do `git ls-files`, `pnpm install --frozen-lockfile --prefer-offline` e `NEXT_PUBLIC_API_URL=https://api.example.com pnpm build`.
*   **Playwright, com a API local** (o dono aprova uma tela por vez), em 375, 768, 1024 e 1908 px:
    *   Cada estado da adoção. Como montar: sem login (navegador limpo); conta não confirmada (cadastro novo sem abrir o link); conta só de abrigo (`POST /v1/profiles/register` com `SHELTER` numa conta confirmada, pela API); `session-error` (`page.route('**/backend/auth/me', (r) => r.fulfill({ status: 500 }))` com a cópia); `pet-error` (mesmo método no `/pets`); 404 (`id` de pet que não existe).
    *   CUJ 2: login vindo da adoção volta à mesma página, e o `BackButton` leva ao detalhe.
    *   CUJ 3: reenvio do link, confirmação em outra aba, volta à aba e a página muda.
    *   CUJ 6: senha errada, sem `POST /auth/refresh` na aba de rede.
    *   CUJ 7: `context.clearCookies()` mantendo `buddy_session`; um `/me`, um refresh, um `/me` repetido, estado `sign-in`, sem ciclo.
    *   CUJ 9: `/me` com `500` logo depois do login; o formulário mostra o erro e não navega.
    *   Email com maiúscula entra.
    *   Console sem erros, fora os `Failed to load resource` de pedidos que falham de verdade: sem login (nenhum pedido ao `/me` na aba de rede) e logado depois de recarregar (nenhum aviso de hidratação).
    *   `localStorage` bloqueado (`addInitScript` que faz o `Storage.prototype.getItem` lançar `SecurityError`): nenhuma página cai.
*   **API publicada**: `GET /auth/me` sem cookie responde `401` (conferido em 2026-12-06; conferir de novo antes do merge).
*   **Drift do EGM**: depois de todas as revisões e antes do push, pedir ao dono o `/egm:egm-drift-report` sobre este design e o `README.md` de cada pasta tocada, com os caminhos prontos para colar.

--------------------------------------------------------------------------------

*Drafted with EGM*
