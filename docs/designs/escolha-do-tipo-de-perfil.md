# Escolha do tipo de perfil

*   **Author:** genesluna
*   **Status:** Proposed
*   **Date:** 2026-12-06

Branch `feature/escolha-do-tipo-de-perfil`, a partir da `develop` em `55dafff`. Back-end conferido na `origin/main` do `buddy-api` (`1e4f3c0`, v3.3.0).

"PR 10" é o próximo PR do plano do front: o menu do usuário. "Dono" é o autor deste design, que tomou as decisões no brainstorm de 2026-12-06.

Palavras usadas neste design:

*   **Conta:** o cadastro com email e senha. Uma conta tem zero ou mais perfis.
*   **Perfil:** o que a conta é no site: `USER` (quer adotar) ou `SHELTER` (abrigo). Uma conta pode ter os dois. Cada perfil tem um nome, único no site inteiro, mesmo entre perfis da mesma conta. O perfil `ADMIN` existe, mas o `/me` não o devolve.
*   **Tipos que faltam:** os tipos entre `USER` e `SHELTER` que a conta ainda não tem.
*   **Registro de abrigo:** o cadastro de `POST /v1/shelters/register` (nome, responsável, CPF, email, foto). Ele não tem ligação com a conta nem com o perfil `SHELTER`, e fica fora deste design.
*   **Conta sem perfil:** o `/me` devolve `profiles: []`. Inclui a conta nova e a conta de admin (o front não distingue as duas).
*   **Conta só de abrigo:** tem perfil `SHELTER` e não tem `USER`.
*   **Alvo:** para onde a pessoa ia. É o `?redirect=` da página depois do `safeRedirectPath`, ou `/` quando falta.
*   **Próximo login:** o próximo envio do formulário de login. Recarregar a página não conta.

--------------------------------------------------------------------------------

## Overview

Este PR muda três coisas no front.

1. **Escolha do tipo de perfil.** Uma página nova, `/auth/choose-profile`. Logo depois do login, a conta com email confirmado e sem perfil vai para lá. A pessoa marca "Quero adotar" (`USER`), "Sou um abrigo" (`SHELTER`) ou os dois, e dá um nome a cada perfil marcado. Ao salvar, o front cria os perfis na API, atualiza a sessão, mostra um toast e leva a pessoa ao alvo. "Agora não" pula a página. A página sempre oferece só os tipos que faltam, então a conta só de abrigo também pode voltar a ela para criar o perfil de adotante.
2. **Botão de adoção da conta só de abrigo.** No detalhe do pet, a conta só de abrigo vê "Solicitar adoção" desligado. Uma dica (Popover) explica o motivo. Na página de adoção, o aviso de abrigo ganha o botão "Criar perfil de adotante", que abre a escolha do perfil.
3. **Padrões de tela.** As regras gerais de UX do projeto, que hoje ficam em notas fora do repositório, vão para uma seção nova "Padrões de tela" no `DESIGN-SYSTEM.md`.

## The Problem

Depois do PR 9, toda conta nova volta do `/me` sem perfil. O cadastro não cria perfil, e o site não tem nenhum caminho para criar um. A rota existe na API (`POST /v1/profiles/register`), mas só um desenvolvedor consegue chamá-la.

Isso trava o abrigo. Um abrigo que se cadastra pelo site fica igual a quem quer adotar: sem perfil, e com o botão de adoção ligado. Ele não tem como dizer ao site que é um abrigo. E quem trabalha num abrigo e também quer adotar precisa dos dois perfis na mesma conta, que a API aceita.

Também falta uma explicação no detalhe do pet. Hoje a conta só de abrigo (criada pela API) vê "Solicitar adoção" ligado, toca nele e só na página de adoção descobre que não pode pedir. E o aviso de lá manda "entrar com uma conta pessoal", o que a pessoa não consegue fazer: não há botão de sair até o PR 10, e a mesma conta pode ter o perfil de adotante.

Por último, as regras de UX que o dono decidiu nos PRs 6 a 9 (padrão das telas de autenticação, onde mostrar cada erro, larguras para testar) estão num arquivo de notas que só existe na máquina do dono. O outro desenvolvedor não vê essas regras.

## Goals

*   Uma conta com email confirmado e sem perfil cria os próprios perfis, `USER`, `SHELTER` ou os dois, sem ajuda, logo depois do login.
*   O login leva essa conta para `/auth/choose-profile?redirect=<alvo>`. Toda outra conta vai direto ao alvo, como hoje.
*   A página `/auth/choose-profile` oferece só os tipos que faltam. Ela se protege de visitas diretas (recarregar, endereço digitado, outra aba, o link do aviso de abrigo, o link futuro do menu): só mostra o formulário para a conta com email confirmado e com algum tipo faltando. Ao salvar, ela lê o `/me` de novo e pula o tipo que a conta já tem. Assim, a tela não cria um segundo perfil do mesmo tipo quando outra aba já gravou esse tipo. Duas abas que salvam quase ao mesmo tempo ainda podem criar o repetido; só a API pode impedir (hywenklis/buddy-api#440).
*   Uma sessão vencida enquanto a página está aberta se renova sozinha ao salvar. A pessoa só vê "Sua sessão terminou" quando a renovação também falha.
*   Quem escolheu "Sou um abrigo" por engano, ou o abrigo que também quer adotar, cria o perfil de adotante pelo botão do aviso de abrigo na página de adoção.
*   O 201 da API é o ponto de sucesso de cada perfil. Depois dos 201, a página sempre mostra o toast e vai ao alvo, mesmo se a busca do `/me` falhar.
*   Com os dois tipos marcados, uma falha no segundo pedido não desfaz o primeiro: a página mostra só o tipo que faltou, com o erro no campo dele.
*   No detalhe do pet, a conta só de abrigo vê o botão desligado, com a dica, por mouse, toque e teclado.
*   O `DESIGN-SYSTEM.md` ganha a seção "Padrões de tela", com as regras que hoje só estão nas notas do dono. O esqueleto e o erro de tela da adoção passam para `app/_components/ui/`, e a página nova usa os mesmos.
*   O design `sessao-e-pedido-de-adocao.md` e os `README.md` das pastas tocadas passam a descrever o código novo.
*   **Como medir:** no Playwright, uma conta nova faz cadastro, verificação, login, escolha de abrigo e chega ao detalhe do pet com o botão desligado, sem ajuda, em 375 px e na largura da janela. O site não tem telemetria (o rastreador está desligado e o `reportError` não manda nada em produção). O número real de abrigos que criam o perfil sai de uma contagem no banco, que o dev do back-end pode fazer quando o dono pedir.

## Non-Goals

*   Registro de abrigo (`POST /v1/shelters/register`): a API não liga o abrigo a uma conta.
*   Cadastro de pets.
*   Editar ou apagar um perfil, ou trocar o nome depois. Apagar um perfil `SHELTER` criado por engano só se faz pelo back-end; o perfil de adotante, que a página permite criar, devolve o pedido de adoção.
*   Um segundo perfil do mesmo tipo. A API aceita, mas a página não oferece.
*   Menu do usuário e botão de sair (PR 10, em [menu-da-conta.md](./menu-da-conta.md)). O PR 10 ganha o link para `/auth/choose-profile` para a conta com algum tipo faltando.
*   Lembrar que a pessoa pulou a página. Nada novo é guardado: a página volta no próximo login enquanto a conta não tiver perfil.
*   Levar à página, no login, a conta que já tem um perfil e não tem o outro. Ela chega lá só pelo botão do aviso de abrigo ou, depois, pelo menu.
*   Mostrar a página para a conta sem email confirmado: ela vai direto ao alvo, e a página de adoção já cuida do aviso de email.
*   Separar a conta de admin da conta nova: o `/me` devolve as duas com `profiles: []`.
*   Middleware do Next para páginas que exigem login.
*   Qualquer mudança no back-end.

## Open Questions

Nenhuma. Respondidas no draft: `registerProfile` numa entidade nova `profile` (pela arquitetura); o cadastro passa a mostrar "Email já em uso." embaixo do campo; o login fica como o padrão de dois botões; a dica fecha quando o mouse sai do botão e da dica; a dica tem o link "Criar perfil de adotante"; a unicidade do nome foi para a hywenklis/buddy-api#436.

## Critical User Journeys (CUJs)

### CUJ 1: adotante novo

*   **Given**: uma conta com email confirmado e sem perfil, na página de login sem `?redirect=`.
*   **When**: a pessoa entra, marca só "Quero adotar", digita um nome e toca em "Criar perfil".
*   **Then**: a API responde 201. O toast de sucesso aparece uma vez, e a página troca para `/` (sem entrada nova no histórico). O `/me` e a cópia `buddy_session` passam a ter o perfil `USER`. O próximo login vai direto ao alvo.

### CUJ 2: abrigo novo

*   **Given**: uma conta com email confirmado e sem perfil, que acabou de confirmar o email.
*   **When**: a pessoa entra, marca só "Sou um abrigo", digita o nome do abrigo e salva.
*   **Then**: o perfil `SHELTER` é criado, o toast aparece, e a página vai ao alvo. No detalhe de qualquer pet, "Solicitar adoção" aparece desligado, com a dica.

### CUJ 3: os dois perfis de uma vez

*   **Given**: uma conta com email confirmado e sem perfil, na página.
*   **When**: a pessoa marca os dois tipos, digita um nome para cada e salva.
*   **Then**: o front manda os dois pedidos, um depois do outro. Com os dois 201, aparece um toast só, e a página vai ao alvo. O detalhe do pet mostra o botão de adoção ligado (a conta tem `USER`).

### CUJ 4: o segundo perfil falha

*   **Given**: a pessoa marcou os dois tipos, e o nome do abrigo já é usado por outro perfil do site.
*   **When**: ela salva.
*   **Then**: o primeiro pedido responde 201, e o segundo 400 com o campo `name`. A página não sai. Ela passa a oferecer só "Sou um abrigo", com o nome digitado e "Este nome já está em uso. Escolha outro." embaixo do campo. Um texto diz que o outro perfil já foi criado. Salvar de novo manda só o pedido que faltou.

### CUJ 5: "Agora não"

*   **Given**: a conta sem perfil está na página, vinda do login com `?redirect=/pet/details?id=7`.
*   **When**: a pessoa toca em "Agora não".
*   **Then**: nenhum pedido vai à API. A página troca para `/pet/details?id=7`. A seta do `HorizontalLayout` volta para a página anterior ao login, que pode ser outra. No próximo login, a página aparece de novo.

### CUJ 6: conta sem email confirmado

*   **Given**: uma conta sem perfil e com email não confirmado.
*   **When**: a pessoa entra pelo login, ou digita `/auth/choose-profile` no navegador.
*   **Then**: ela vai direto ao alvo, sem a página. Depois de confirmar o email, a página aparece no próximo login.

### CUJ 7: visita direta

*   **Given**: alguém digita `/auth/choose-profile?redirect=/pet/details?id=7`.
*   **When**: a página carrega.
*   **Then**: enquanto o `/me` responde, aparece o esqueleto. Sem sessão: a página troca para o login, com o mesmo alvo. Conta sem email confirmado, ou que já tem os dois tipos: a página troca para o alvo, sem toast. Conta com algum tipo faltando: o formulário, só com os tipos que faltam. Se o `/me` falhar: erro de tela com "Tentar novamente".

### CUJ 8: conta só de abrigo cria o perfil de adotante

*   **Given**: uma conta só de abrigo abre `/pet/adoption?id=7` e vê o aviso de abrigo.
*   **When**: ela toca em "Criar perfil de adotante", digita um nome e salva.
*   **Then**: a página de escolha mostra só "Quero adotar", já marcado. Depois do 201, o toast aparece, e a página volta a `/pet/adoption?id=7`, que agora mostra o estado de quem pode pedir.

### CUJ 9: nome repetido

*   **Given**: outro perfil do site já usa o nome "Patinhas".
*   **When**: a pessoa digita "Patinhas" e salva.
*   **Then**: a API responde 400 com o campo `name`. Embaixo do campo aparece "Este nome já está em uso. Escolha outro.", e o campo fica marcado como inválido. O erro some quando a pessoa digita.

### CUJ 10: o `/me` falha depois do 201

*   **Given**: a API cria os perfis e responde 201, mas o `/me` seguinte falha (500 ou sem rede).
*   **When**: a página recebe as respostas.
*   **Then**: a página mostra o toast e vai ao alvo, como no sucesso. O `/me` fica marcado como velho, sem nova busca na hora, e é buscado de novo quando a próxima tela que lê a sessão abrir. A pessoa nunca vê um erro no formulário depois de um 201.

### CUJ 11: sessão vencida ao salvar

*   **Given**: a pessoa deixou a página aberta por mais de 15 minutos, e o cookie de acesso venceu.
*   **When**: ela salva.
*   **Then**: a leitura do `/me` antes dos pedidos recebe 401, o interceptor renova a sessão, e o perfil é criado como no sucesso. Se a renovação também falha (a sessão terminou de verdade), nenhum pedido de perfil sai, e o formulário mostra "Sua sessão terminou. Entre de novo." com o link "Entrar" para o login com o alvo. Um 401 ou 403 num pedido de perfil mostra a mesma mensagem. Depois do login, a conta sem perfil volta à página; a conta só de abrigo vai ao alvo.

### CUJ 12: conta só de abrigo no detalhe do pet

*   **Given**: uma conta só de abrigo, com sessão confirmada pelo `/me`, abre o detalhe de um pet.
*   **When**: a pessoa passa o mouse no botão, toca nele, ou chega nele com Tab e aperta Enter ou espaço.
*   **Then**: o botão não leva a lugar nenhum. A dica abre com o texto do motivo, e fecha com Esc ou com um toque fora. O leitor de tela lê o motivo junto do botão, mesmo com a dica fechada. Enquanto o `/me` não responde, o botão é o link normal; um toque nesse meio tempo leva à página de adoção, que mostra o aviso de abrigo.

### CUJ 13: abrigo que veio de um link de adoção

*   **Given**: um visitante sem login toca em "Solicitar adoção", entra pela página de adoção e é levado à escolha do perfil.
*   **When**: ele marca só "Sou um abrigo" e salva.
*   **Then**: a página vai ao alvo, `/pet/adoption?id=<pet>`, que mostra o aviso de abrigo com o botão "Criar perfil de adotante".

### CUJ 14: seta de voltar depois da verificação do email

*   **Given**: uma conta nova abre o link do email, vê "Email verificado!" e toca em "Ir para o login".
*   **When**: ela entra, chega à escolha do perfil e toca na seta de voltar.
*   **Then**: a seta não reabre a página de verificação com o link já usado. O botão "Ir para o login" troca a página em vez de empilhar.

### CUJ 15: perfil criado em outra aba

*   **Given**: duas abas na página de escolha, abertas antes de qualquer perfil. Na aba A, a pessoa criou o perfil de abrigo.
*   **When**: na aba B, que ainda oferece "Sou um abrigo", ela marca esse tipo e salva.
*   **Then**: a leitura do `/me` antes dos pedidos mostra que a conta já tem `SHELTER`. Nenhum pedido sai para esse tipo. O toast aparece, e a página vai ao alvo, como no sucesso. O mesmo vale para quem reenvia depois de um 201 que se perdeu na rede.

## Technical Plan (Architecture)

### Fatos conferidos antes

*   **Back-end (`main`, v3.3.0):** `POST /v1/profiles/register` exige `SCOPE_VERIFIED`. Corpo: `accountId` (tem de ser a própria conta), `name` (3 a 100, conferido antes do `trim`, gravado depois do `trim`), `description` e `bio` opcionais, `profileType` (`USER` ou `SHELTER`; `ADMIN` recusado). Resposta 201. Nome repetido: 400 com `errors[].field === "name"` (`ProfileNameAlreadyRegisteredException`, pelo `GlobalExceptionHandler`). Nada impede `USER` e `SHELTER` na mesma conta, nem dois perfis do mesmo tipo (hywenklis/buddy-api#440).
*   **Papéis:** a API recarrega os papéis do banco a cada pedido (`CustomUserDetailsService`). Um perfil novo vale no pedido seguinte, sem refresh do token. Todo login recebe `ROLE_USER`, mesmo sem perfil `USER` (nota na hywenklis/buddy-api#435).
*   **Unicidade do nome:** só no serviço, sem `UNIQUE` no banco, diferencia maiúsculas e conta perfis apagados (hywenklis/buddy-api#436). O front não tenta repetir essa regra; ele só confere que os dois nomes do formulário são diferentes entre si.
*   **403:** o interceptor só renova a sessão num 401. Uma sessão vencida em rota fora de `/v1/auth` pode responder 403 (hywenklis/buddy-api#429, aberta). O `/me` fica em `/v1/auth` e responde 401 com a sessão vencida, então ler o `/me` renova a sessão. O cookie de acesso dura 15 minutos, e o `/me` é lido uma vez por carga do site: sem uma leitura antes, o salvar de quem passou esse tempo no site cairia no 403.
*   **Detalhe do pet:** `pet-details.tsx` mostra o esqueleto até o pet chegar, e a página não busca nada no servidor. O botão de adoção nunca sai no HTML do servidor, então não há aviso de hidratação. A troca do botão acontece quando o `/me` responde. A nota de hidratação de `sessao-e-pedido-de-adocao.md` está errada e muda neste PR.
*   **Login:** `useLogin` já busca o `/me` depois do login, mas chama `onSuccess()` sem a conta, e o `login-form.tsx` sempre faz `router.replace(redirectTo)`.
*   **`safeRedirectPath`:** recusa todo caminho que começa com `/auth/`. Por isso, a página nunca recebe a si mesma como alvo, e nenhum laço de redirecionamento é possível. Consequência: o link "Entrar" do 403 manda o alvo, não a própria página; o login devolve a conta sem perfil à página sozinho.
*   **Componentes:** `Checkbox`, `Field`, `FieldSet`, `FieldLegend`, `FieldError`, `FieldDescription`, `Input` e `Dialog` já existem em `app/_components/ui/`. `Popover` não existe. O esqueleto (`AdoptionSkeleton`) e o erro de tela (`RetryError`, dentro de `adoption-gate.tsx`) existem só em `app/pet/adoption/_components/`, e a feature `auth` não pode importar da feature `pet`.
*   **Seta de voltar:** o `BackButton` só vai a `/` quando o histórico tem uma entrada. Com `router.push`, a seta da página seguinte volta à verificação de email com o link já usado.

### Desenho

```text
login-form ──onSuccess(account)──► choosesProfileAfterLogin(account)?
   │ não                                  │ sim
   ▼                                      ▼
 alvo                     /auth/choose-profile?redirect=<alvo>
                                          │
           page.tsx (servidor): safeRedirectPath(redirect) ──► alvo
                                          │
           ChooseProfileContent: useSession() + resolveChooseProfileState()
              unknown ─► esqueleto     error ─► erro de tela
              anonymous ─► /auth/login?redirect=<alvo>
              sem email confirmado ou sem tipo faltando ─► alvo
              tipo faltando ─► ChooseProfileForm(tipos = missingProfileTypes)
                                          │ salvar
           useRegisterProfiles: reloadSession() ─► null: "Sua sessão terminou"
              tipos que a conta já tem ─► pulados
              registerProfile(USER), depois registerProfile(SHELTER)
              algum 201 ─► reloadSession() (falhou: /me velho)
              tudo certo ─► toast ─► alvo
              falha ─► form só com o tipo que faltou

aviso de abrigo (/pet/adoption) e dica do detalhe
   ──► withRedirect('/auth/choose-profile', <página do pet, feita do petId>)
```

### Regras de perfil na entidade `auth`

`app/_entities/auth/profiles.ts` ganha duas funções puras ao lado de `isShelterOnly`:

*   `missingProfileTypes(account): ProfileType[]`: `USER` e `SHELTER`, nessa ordem, menos os que a conta já tem. Um tipo que o front não conhece no `/me` não conta.
*   `choosesProfileAfterLogin(account): boolean`: `account.isVerified && account.profiles.length === 0`. É a regra do login. A conta que já tem um perfil e não tem o outro não passa pela página no login (decisão do dono).

`app/_entities/auth/queries.ts` ganha `reloadSession(queryClient): Promise<CurrentAccount | null>`: cancela o `/me` em andamento e busca de novo com `staleTime: 0`. Os erros sobem. É o código que o `useLogin` já tem, e passa a ter três usos: o login, a leitura antes de salvar e a leitura depois do 201.

A frase "só a conta só de abrigo fica de fora da adoção" sai do `README.md` de `app/pet/adoption/_config` e vira invariante de `isShelterOnly` no `README.md` da entidade `auth`, porque a adoção e o detalhe do pet dependem dela.

### Entidade `profile`

Pelo `ARCHITECTURE.md`, cada domínio da API tem a sua entidade (`account` para `/accounts`, `terms` para `/terms`). O cadastro de perfil é do domínio `profiles` da API, então ganha `app/_entities/profile/`:

*   `model.ts`: `ProfileRequest { accountId: string; name: string; profileType: ProfileType }`. `ProfileType` vem de `../auth/model`, como `pet/model.ts` já importa de `../shelter/model`. `description` e `bio` não vão: a página não pede esses campos.
*   `mutations.ts`: `registerProfile(request)` faz `POST /profiles/register` pela instância `api` e devolve nada. Os erros sobem sem tratamento.
*   Sem `index.ts`, como `pet` e `terms`.

### Login e destino

*   `useLogin` passa a conta ao `onSuccess(account)` e usa `reloadSession`.
*   `login-form.tsx` decide o destino: `choosesProfileAfterLogin(account)` leva a `withRedirect('/auth/choose-profile', <alvo>)`; senão, o alvo. Sempre com `router.replace`.

### Peças compartilhadas em `app/_lib`

*   `withRedirect(path, target)` em `app/_lib/safe-redirect.ts`: devolve `` `${path}?${new URLSearchParams({ redirect: target })}` ``. Todo link com `?redirect=` deste PR usa essa função, e o `signInHref` da adoção passa a usá-la. Os testes conferem o alvo codificado (`%2Fpet%2Fadoption%3Fid%3D7`).
*   `hasApiFieldError(error, field)` em `app/_lib/api/api-errors.ts`: `true` quando a resposta da API tem `errors[].field === field`. Substitui o `isEmailError` do cadastro e serve ao campo `name` da página nova.

### Esqueleto e erro de tela compartilhados

`AdoptionSkeleton` vira `app/_components/ui/screen-skeleton.tsx` (`ScreenSkeleton`), e `RetryError` sai de `adoption-gate.tsx` para `app/_components/ui/retry-error.tsx` (props `{ title, onRetry }`), sem mudar a marcação. A página de adoção e a escolha do perfil usam os dois.

### Página `/auth/choose-profile`

`page.tsx` é um componente do servidor, como o login: lê `?redirect=`, passa pelo `safeRedirectPath` e entrega o alvo ao `ChooseProfileContent` (prop `redirectTo`, como no login), dentro do `HorizontalLayout`. `metadata.title`: "Buddy | Tipo de perfil".

**Estados (`resolveChooseProfileState`, em `_config`, função pura testada por tabela).** Devolve `{ kind }`, e `{ kind: 'form', accountId, types }` com o id da conta e os tipos que faltam. A primeira linha que bate vale:

| Sessão | Estado | A página faz |
| --- | --- | --- |
| `unknown` | `skeleton` | `ScreenSkeleton` |
| `error` | `session-error` | `RetryError` com o título "Não conseguimos confirmar a sua conta"; "Tentar novamente" chama `refetch` |
| `anonymous`, ou `authenticated` sem conta | `sign-in` | `ScreenSkeleton` e `router.replace(withRedirect('/auth/login', <alvo>))` |
| conta sem email confirmado, ou `missingProfileTypes` vazio | `leave` | `ScreenSkeleton` e `router.replace(<alvo>)`, sem toast |
| conta com tipo faltando | `form` | o formulário, com os tipos que faltam |

Enquanto o estado é `skeleton` ou `session-error`, ele é calculado de novo a cada mudança da sessão: assim, "Tentar novamente" leva ao formulário quando o `/me` volta. O primeiro `form`, `leave` ou `sign-in` fica guardado (o `form` com a conta e os seus tipos), e a página não reage mais ao `/me`: quem navega e mostra o toast é o salvar. Sem isso, o `/me` atualizado depois do 201 faria a página trocar para o alvo ao mesmo tempo que o salvar, com duas navegações e um toast perdido. `isSettledState(state)`, no mesmo arquivo, diz se o estado é um desses três, e o `ChooseProfileContent` usa essa função para decidir quando guardar.

**Formulário (`ChooseProfileForm`).**

*   Um `FieldSet` com `FieldLegend` (`sr-only`, "Tipo de perfil") e uma `Checkbox` por tipo oferecido. Com os dois tipos, nenhum vem marcado. Com um tipo só (vindo do aviso de abrigo ou da dica), ele vem marcado.
*   Embaixo de cada opção, uma linha do que ela significa. Cada opção marcada mostra o seu campo de nome, com o rótulo do tipo e `autoComplete` `nickname` (adotante) ou `organization` (abrigo).
*   O erro de nome repetido fica em `names.SHELTER`, então mudar o nome do adotante, ou marcar e desmarcar "Quero adotar", confere de novo o campo do abrigo. Só quando esse campo já foi tocado e o erro dele não veio da API.
*   Os tipos oferecidos ficam num estado local, que começa com `missingProfileTypes` e perde os tipos já criados depois de uma falha parcial. Assim, a página não depende do `/me` para esconder o tipo criado.
*   Schema Zod em `_config`, no formato `{ types: ProfileType[]; names: { USER?: string; SHELTER?: string } }`, com `superRefine`:
    *   `types` com pelo menos um. Erro em `types`, mostrado num `FieldError` embaixo do `FieldSet`.
    *   Para cada tipo marcado, `names.<tipo>` com `trim`, mínimo 3 e máximo 100. Erro em `names.<tipo>`. O nome de um tipo não marcado é ignorado.
    *   Com os dois marcados, os nomes (depois do `trim`) precisam ser diferentes. Erro em `names.SHELTER`.
*   Modo `onTouched`. "Criar perfil" fica desligado com `!isValid || isPending`, como no login, e também depois do sucesso. Por isso, "Escolha uma das opções." aparece quando a pessoa desmarca a última caixa, e não ao tocar no botão.
*   Botões no padrão de dois botões do login: "Criar perfil" (cheio, `type='submit'`) e "Agora não" (`outline`), lado a lado a partir de 1024 px. "Agora não" faz `router.replace(<alvo>)` sem pedido nenhum.
*   Enquanto salva e depois do sucesso, as caixas, os campos e os dois botões ficam desligados. Uma `ref` impede um segundo envio no mesmo quadro, porque o `isPending` só muda no render seguinte. A `ref` é solta quando o salvar falha e fica presa depois do sucesso.

**Salvar (`useRegisterProfiles`, em `_hooks`).** O hook devolve o `useMutation`. Variáveis: `{ accountId: string; profiles: { profileType: ProfileType; name: string }[] }`, com os nomes depois do `trim` e na ordem `USER`, `SHELTER`. Todo o trabalho com a API fica no `mutationFn`, para terminar mesmo se a página sair da tela no meio do salvar. O `useMutation` usa `networkMode: 'always'`, e o `reloadSession` também: sem isso, sem internet, o TanStack pausa o salvar e a busca antes do axios e do timeout dele, e o formulário ficaria travado até a internet voltar (medido na revisão). O `useMutation` tem `scope: { id: 'register-profiles' }`, então dois salvar da mesma aba rodam um depois do outro.

1. Chama `reloadSession`. Com `null`, ou com uma conta diferente da que abriu o formulário (outra aba entrou com outra conta), devolve `{ kind: 'session-ended' }` sem pedido de perfil. Com qualquer erro (5xx, sem rede, leitura cancelada), devolve `{ kind: 'failed', created: [], existing: [], failed: <primeiro tipo>, error }` sem pedido de perfil: sem a leitura, o salvar não sabe que tipos a conta já tem. Com a conta, os tipos que ela já tem viram `existing` e não são pedidos de novo (outra aba, ou um 201 que se perdeu na rede).
2. Para cada tipo que falta, chama `registerProfile({ accountId, name, profileType })`. Para no primeiro erro, de qualquer tipo, e guarda os tipos já criados.
3. Se algum pedido respondeu 201, chama `reloadSession` de novo. Essa busca regrava a cópia `buddy_session` pelo único lugar que escreve nela (`fetchMe`). Se a busca falhar, ou devolver uma conta sem os tipos criados (uma busca cancelada porque a página saiu devolve a conta antiga da cache), marca o `/me` como velho com `invalidateQueries({ queryKey: AUTH_QUERY_KEYS.me(), refetchType: 'none' })` e segue. Sem o `refetchType: 'none'`, o TanStack buscaria o `/me` de novo na hora, porque a própria página o observa.
4. Devolve `{ kind: 'done', created, existing }` ou `{ kind: 'failed', created, existing, failed, error }`, com `failed` sendo o tipo do pedido que falhou. Não rejeita: todo erro vira resultado, para não perder os tipos já criados.

O formulário cuida da tela nas funções do `mutate(variáveis, { onSuccess, onError })`, e não nas opções do `useMutation`. O TanStack não chama essas funções depois que a página sai da tela, então quem sai no meio do salvar não é puxado de volta:

*   `done`: toast ("Perfil criado." ou "Perfis criados.", pela soma de `created` e `existing` deste envio) e `router.replace(<alvo>)`. A `ref` fica presa.
*   `failed`: os tipos de `created` e `existing` saem do formulário. Um parágrafo `role='status'`, acima do parágrafo de erro, diz "O perfil de adotante já foi criado." (ou "de abrigo"). O erro de `failed` vai para o lugar que a tabela abaixo indica.
*   `session-ended`: o parágrafo de erro com a mensagem de sessão da tabela.
*   `onError` (a rejeição inesperada): o texto genérico da tabela e `reportError`.

**Erros.** O erro de um campo usa `setError` do React Hook Form e aparece embaixo do campo, com `aria-invalid`, e some quando a pessoa digita. O resto vai no parágrafo do formulário, com `role='alert'` e `text-center lg:text-left`. O parágrafo some quando a pessoa digita um nome ou marca ou desmarca uma caixa.

| Resposta | Onde | Texto |
| --- | --- | --- |
| 400 com `field: "name"` (`hasApiFieldError`) | embaixo do campo do tipo que falhou (`names.<tipo>`) | "Este nome já está em uso. Escolha outro." |
| 401, 403, ou `session-ended` | parágrafo, com o link "Entrar" para `withRedirect('/auth/login', <alvo>)`, com `replace` | "Sua sessão terminou. Entre de novo." |
| 429 | parágrafo | "Muitas tentativas. Aguarde antes de tentar novamente." |
| qualquer outro status, ou sem resposta | parágrafo | "Não conseguimos criar o perfil. Tente novamente." |

Só a última linha chama `reportError(error, { source: 'ChooseProfileForm', status })`, como o `useLogout`.

**Textos.** O dono confere na tela:

| Lugar | Texto |
| --- | --- |
| Título | "Como você vai usar o Buddy?" |
| Subtítulo | "Marque uma opção ou as duas, e dê um nome a cada perfil." (com um tipo só: "Dê um nome ao seu perfil.") |
| Legenda das caixas (`sr-only`) | "Tipo de perfil" |
| "Quero adotar" | linha: "Para quem procura um pet para adotar." campo: "Como quer ser chamado" |
| "Sou um abrigo" | linha: "Para abrigos, ONGs e protetores que colocam pets para adoção. Sozinho, este perfil não pede adoção." campo: "Nome do abrigo" |
| Validação | "Escolha uma das opções."; "O nome precisa ter pelo menos 3 caracteres."; "O nome pode ter até 100 caracteres."; "Use um nome diferente para cada perfil." |
| Toast | "Perfil criado." ou "Perfis criados.", com `id` fixo `choose-profile-success` |

### Aviso de abrigo na página de adoção

O estado `shelter` de `adoption-notice.tsx` muda:

*   Título: "Perfis de abrigo não pedem adoção", como hoje. Texto: "Para adotar, crie também um perfil de adotante nesta conta." (o "entre com uma conta pessoal" sai: não há botão de sair, e a mesma conta pode ter o perfil de adotante).
*   Ação: "Criar perfil de adotante" (cheio) para `withRedirect('/auth/choose-profile', '/pet/adoption?id=<pet>')`, com `replace` e com o alvo feito do `petId`, como o "Entrar". Embaixo dele, o "Voltar para o <pet>" (`outline`) que já existe. Os dois ficam um embaixo do outro em todas as larguras, cada um com `w-full lg:w-72`: lado a lado, os textos quebram em duas linhas (conferido no Playwright).
*   Com `replace`, o histórico fica [detalhe, adoção] depois do salvar, e a seta volta ao detalhe. Com `push`, ficaria [detalhe, adoção, adoção].

### Detalhe do pet

Um componente novo, `adoption-button.tsx` (`'use client'`, props `{ petId }`), sai do `pet-details-card.tsx`:

*   Lê `useSession()`. Só com `status === 'authenticated'` e `isShelterOnly(account)` o botão fica desligado. Em `unknown`, `anonymous` e `error`, é o link de hoje para `/pet/adoption?id=`. Um toque no link antes do `/me` responder leva à página de adoção, que mostra o aviso de abrigo: a página de adoção continua como rede de segurança.
*   Desligado: um `<Button aria-disabled>` de verdade, não um link (o `Button` com `asChild` não aceita `disabled`, e os estilos de `aria-disabled` já existem). Clique e Enter não navegam.
*   Dica: `Popover` do shadcn, com `open` controlado. O botão fica dentro de `PopoverTrigger asChild`. Com `PopoverAnchor`, o Radix não devolve o foco ao botão depois do Esc, e um toque no botão conta como toque fora (a dica fecha e abre de novo).
    *   Mouse (`onPointerEnter` e `onPointerLeave` com qualquer `pointerType` menos `touch`, no botão e no conteúdo; conferido no Playwright: em alguns notebooks com Windows, o mouse chega como `pen`): abre ao entrar no botão. Fecha 150 ms depois que o ponteiro sai do botão e da dica; voltar a um dos dois cancela o fechamento. Sem a folga, o mouse nunca chegaria ao link.
    *   Toque, Enter e espaço: o `onClick` chama `preventDefault()` e `setOpen(true)`. Com o evento marcado, o `PopoverTrigger` não alterna. Sem isso, um toque dispara a entrada do ponteiro e o clique, e a dica abriria e fecharia na hora.
    *   Esc e toque fora fecham (`onOpenChange(false)`).
    *   Foco: `onOpenAutoFocus` sempre chama `preventDefault()`, porque o foco automático do Radix pula links e iria para a caixa da dica. Aberta pelo teclado (o clique chega com `detail === 0`), o código põe o foco no link. Aberta pelo mouse ou pelo toque, o foco não sai do lugar. Ao fechar, `onCloseAutoFocus` devolve o foco ao botão só quando a dica foi aberta pelo teclado.
*   Conteúdo: "Perfis de abrigo não pedem adoção." e o link "Criar perfil de adotante" para `withRedirect('/auth/choose-profile', '/pet/details?id=<pet>')`, com `replace`. Assim, depois do salvar, o histórico volta a ter só o detalhe.
*   O botão tem `aria-describedby` para um `<span className='sr-only'>` com o motivo, que fica sempre na página. O conteúdo do `Popover` sai da página quando fecha, então não serve para isso.
*   A página de detalhe passa a chamar o `/me` para quem tem a cópia da sessão. Continua uma chamada por carga do site.

### Padrões de tela no `DESIGN-SYSTEM.md`

Uma seção nova, "Padrões de tela", depois de "Componentes base". Ela recebe as regras que hoje ficam soltas ("sem ícone grande acima do título", em Ícones; "Onde mostrar cada aviso", em Componentes base), com uma nota no lugar antigo apontando para a seção nova, e as regras das notas do dono. A lista abaixo é o conteúdo inteiro da seção, já conferido para um repositório público:

*   **Telas com `HorizontalLayout`:** sem card; título `brand-600`; sem ícone grande acima do título; texto no meio abaixo de 1024 px e à esquerda a partir de 1024 px; um botão: cheio, `w-full lg:w-72`; dois botões: lado a lado a partir de 1024 px, como no login (`xl:w-40` e `xl:w-72`), quando os textos cabem numa linha; senão, um embaixo do outro, cada um com `w-full lg:w-72`; sem botão "Voltar" próprio quando a seta do layout já volta.
*   **Onde mostrar cada aviso:** confirmação vira toast; erro de formulário fica no formulário; **erro da API ligado a um campo fica embaixo do campo** (`FieldError`, `aria-invalid`), o resto no parágrafo acima do botão, com `text-center lg:text-left`.
*   **Carregando e erro de tela:** `ScreenSkeleton` (com `role='status'`) e `RetryError` (com "Tentar novamente"), de `app/_components/ui/`.
*   **Botão desligado com explicação:** só o botão, com uma dica (`Popover`) que abre com mouse, toque e teclado; nunca uma caixa de texto embaixo.
*   **Responsividade:** conferir cada tela em 375, 768, 1024 px e na largura da janela, com menus, modais e dicas abertos.

No `CLAUDE.md`, a linha da tabela "Keeping the docs current" que já manda o lugar do toast e do erro para o `DESIGN-SYSTEM.md` passa a cobrir todo padrão de tela, apontando para "Padrões de tela".

O cadastro passa a seguir a regra do erro de campo: "Email já em uso." sai do parágrafo e vai para baixo do campo de email.

### Verificação de email

`verify-email-content.tsx` troca os dois `router.push('/auth/login')` por `router.replace`, para que a seta de voltar da página seguinte não reabra a verificação com o link já usado (ver "Seta de voltar" em "Fatos conferidos antes").

## Alternatives Considered

### Alternativa A: mostrar a página só quando a pessoa pede uma adoção

*   **Pros**: não interrompe o login de quem só quer olhar os pets.
*   **Cons**: o abrigo nunca pede adoção, então nunca acharia a página.
*   **Reason for Rejection**: Rejected by author: o abrigo é o público principal da página.

### Alternativa B: página obrigatória

*   **Pros**: toda conta sai do login com perfil.
*   **Cons**: trava quem só quer olhar os pets, e a conta sem perfil já pode pedir adoção.
*   **Reason for Rejection**: Rejected by author: "Agora não" custa pouco e não tira nada de ninguém.

### Alternativa C: sugerir outro nome quando o nome já existe

*   **Pros**: menos tentativas para a pessoa.
*   **Cons**: a API não tem rota para conferir um nome antes; a tela teria de chutar e tentar de novo.
*   **Reason for Rejection**: Rejected by author: o erro no campo resolve com bem menos código.

### Alternativa D: pedir o nome real da pessoa

*   **Pros**: mais natural para quem quer adotar.
*   **Cons**: o nome é único no site inteiro, então nomes comuns batem, e a pessoa não entende por que o próprio nome "já está em uso".
*   **Reason for Rejection**: Rejected by author: um apelido único não tem esse problema. O abrigo usa o nome real ("Nome do abrigo").

### Alternativa E: mesmo rótulo de nome para os dois tipos

*   **Pros**: um texto só.
*   **Cons**: o abrigo poria um apelido em vez do nome pelo qual quer ser achado.
*   **Reason for Rejection**: Rejected by author: o rótulo muda com o tipo.

### Alternativa F: criar o registro de abrigo junto com o perfil

*   **Pros**: o abrigo sairia da página com o cadastro completo.
*   **Cons**: o registro de abrigo não tem ligação com a conta nem com o perfil; ficaria um abrigo sem dono e um CPF solto, e a foto teria de ser uma URL de um host liberado (não há rota de envio de foto).
*   **Reason for Rejection**: Rejected by author: volta quando o back-end ligar abrigo e conta.

### Alternativa G: faixa no topo do site enquanto a conta não tem perfil

*   **Pros**: quem pulou a página acha o caminho de volta logo.
*   **Cons**: incomoda o adotante, que não precisa de perfil para pedir adoção.
*   **Reason for Rejection**: Rejected by author: a conta sem perfil volta à página no próximo login e, depois, pelo menu do PR 10. A conta só de abrigo tem também o aviso de abrigo e a dica do detalhe.

### Alternativa H: página travada para a conta sem email confirmado

*   **Pros**: a pessoa saberia que precisa confirmar o email antes de criar o perfil.
*   **Cons**: repete o aviso de email que a página de adoção já mostra.
*   **Reason for Rejection**: Rejected by author: a conta sem email confirmado vai direto ao alvo.

### Alternativa I: escolha única (um tipo por vez)

*   **Pros**: um campo de nome, um pedido, sem falha parcial.
*   **Cons**: quem trabalha num abrigo e quer adotar teria de voltar à página depois.
*   **Reason for Rejection**: Rejected by author: a API aceita os dois perfis na mesma conta, e a regra "a página oferece o que falta" já cobre a falha parcial.

### Alternativa J: página só para a conta sem nenhum perfil

*   **Pros**: regra mais simples.
*   **Cons**: quem marcou "Sou um abrigo" por engano ficaria sem pedir adoção para sempre: o site não troca perfil e não tem botão de sair até o PR 10.
*   **Reason for Rejection**: Rejected by author: a página oferece os tipos que faltam.

### Alternativa K: confirmar "Sou um abrigo" com um `Dialog`

*   **Pros**: protege do toque errado antes de gravar.
*   **Cons**: um passo a mais para todo abrigo, e não conserta o erro depois de feito.
*   **Reason for Rejection**: Rejected by author: com a página oferecendo o que falta, o engano se conserta criando o perfil de adotante.

### Alternativa L: texto visível embaixo do botão desligado, sem `Popover`

*   **Pros**: sem componente novo; igual no mouse e no toque; menos testes.
*   **Cons**: vai contra a preferência do dono de não ter caixa de texto embaixo do botão.
*   **Reason for Rejection**: Rejected by author: fica o `Popover`, como planejado.

### Alternativa M: dica só com texto, sem link

*   **Pros**: sem cuidado de foco e de ponteiro entre o botão e a dica.
*   **Cons**: o botão desligado bloqueia o caminho até o aviso de abrigo, então a conta só de abrigo não acharia "Criar perfil de adotante" a partir do detalhe.
*   **Reason for Rejection**: Rejected by author: a dica tem o link.

### Alternativa N: dica que fica aberta quando o mouse sai

*   **Pros**: a pessoa tem tempo de ler e de chegar ao link.
*   **Cons**: a dica fica por cima da página depois que a pessoa já foi embora com o mouse.
*   **Reason for Rejection**: Rejected by author: fecha ao sair do botão e da dica, com uma folga curta para atravessar.

### Alternativa O: `registerProfile` na entidade `auth`

*   **Pros**: os tipos de perfil já moram lá; um `README.md` a menos.
*   **Cons**: foge da regra do `ARCHITECTURE.md` de uma entidade por domínio da API.
*   **Reason for Rejection**: Rejected by author: seguir a arquitetura do projeto.

### Alternativa P: corrigir a cache do `/me` com `setQueryData` depois do 201

*   **Pros**: a cache fica certa mesmo sem rede.
*   **Cons**: a cache ganha um terceiro lugar que escreve nela, e a cópia `buddy_session` ficaria diferente da cache até o próximo `/me`.
*   **Reason for Rejection**: Rejected by author: buscar o `/me` de novo, e marcá-lo como velho se a busca falhar, mantém um lugar só que escreve a sessão.

### Alternativa Q: página que reage a toda mudança do `/me`

*   **Pros**: menos estado guardado.
*   **Cons**: o `/me` atualizado depois do 201 faria a página trocar para o alvo ao mesmo tempo que o salvar: duas navegações e um toast perdido ou duplicado.
*   **Reason for Rejection**: Rejected by author: o estado fica guardado a partir do primeiro `form`, `leave` ou `sign-in`. O esqueleto e o erro de tela continuam a reagir, para que "Tentar novamente" funcione.

### Alternativa R: conferir o `/me` quando um 201 se perde na rede

*   **Pros**: quem reenvia depois de perder a resposta não vê "nome já em uso" para o próprio nome.
*   **Cons**: mais um caminho no salvar, para um caso que precisa perder a resposta depois que a API gravou.
*   **Reason for Rejection**: Rejected by author na revisão do design (2026-12-07), no lugar da decisão do draft: o salvar lê o `/me` antes de todo envio, para renovar a sessão vencida, e essa mesma leitura já pula o tipo que existe. Um caminho só para o 201 perdido fica sem uso.

### Alternativa S: erro genérico no 403

*   **Pros**: menos código.
*   **Cons**: tentar de novo não resolve, e a pessoa fica presa.
*   **Reason for Rejection**: Rejected by author: mensagem de sessão vencida com o link "Entrar".

### Alternativa T: deixar "Email já em uso." no parágrafo do cadastro

*   **Pros**: menos mudança neste PR.
*   **Cons**: o app fica com duas regras para o mesmo tipo de erro.
*   **Reason for Rejection**: Rejected by author: o cadastro passa a mostrar o erro embaixo do campo.

### Alternativa U: dividir em três PRs (padrões de tela, página, botão)

*   **Pros**: cada PR menor.
*   **Cons**: três rodadas de revisões, de telas e de drift para partes pequenas.
*   **Reason for Rejection**: Rejected by author: um PR só.

### Alternativa V: arquivo separado para as regras de UX

*   **Pros**: separa bem as regras de UX.
*   **Cons**: um segundo lugar para olhar, e parte das regras já está no `DESIGN-SYSTEM.md`.
*   **Reason for Rejection**: Rejected by author: seção "Padrões de tela" no `DESIGN-SYSTEM.md`.

## Riscos e mitigações

| Risco | Mitigação |
| --- | --- |
| A sessão dura muito, e quem pulou a página quase não faz login de novo | Aceito até o PR 10: a conta sem perfil volta à página só no próximo login (não há botão de sair) ou, depois, pelo menu ([menu-da-conta.md](./menu-da-conta.md)). A conta só de abrigo tem também o aviso de abrigo e a dica do detalhe |
| Conta de admin vê a página a cada login (o `/me` devolve `profiles: []`) | Aceito: o front não distingue admin de conta nova. Ela toca em "Agora não". Só a equipe tem essa conta |
| Perfil `SHELTER` criado por engano | A página deixa criar o perfil de adotante, que devolve o pedido de adoção. Apagar o perfil de abrigo continua só pelo back-end |
| Falha no segundo pedido com os dois tipos marcados | O tipo criado sai do formulário, a página avisa que ele foi criado e mostra só o que falta |
| 201 perdido na rede, ou perfil criado em outra aba | O salvar lê o `/me` antes e pula o tipo que a conta já tem (CUJ 15) |
| Sessão vencida ao salvar | A leitura do `/me` antes dos pedidos renova a sessão. Se a renovação falha, ou um pedido responde 401 ou 403, mensagem com "Entrar" |
| Um `/me` a mais em todo salvar | Aceito: renova a sessão e evita perfil repetido |
| Uma aba velha ainda mostra um tipo que a conta já tem | O salvar pula esse tipo e termina como sucesso; a tela só fica certa ao recarregar |
| Unicidade do nome mais fraca no back-end (maiúsculas, perfis apagados, dois pedidos ao mesmo tempo) | hywenklis/buddy-api#436. O front não repete a regra |
| A futura rota de adoção usar `hasRole('USER')` e deixar a conta só de abrigo passar | Nota na hywenklis/buddy-api#435 |
| O detalhe do pet passa a chamar o `/me` | Uma chamada por carga do site, só para quem tem a cópia |
| Botão ligado por um instante antes do `/me` responder | O toque leva à página de adoção, que mostra o aviso de abrigo |
| O salvar continua depois que a pessoa sai da página. Se ele termina durante um login novo, a leitura do `/me` do salvar cancela a do login, e o login pode decidir o destino com a conta antiga | Aceito e anotado no `KNOWN-ISSUES.md`: só acontece com um login logo depois de sair no meio do salvar |

## Non-Functional Requirements

*   **Segurança:** a tela só espelha regras. A API confere o email confirmado, a própria conta, o tipo e o nome. O `accountId` sai do `/me`, e a API recusa outra conta. Nenhum dado novo vai para o `localStorage`: a cópia continua a ser o corpo do `/me`.
*   **Acessibilidade:** as caixas ficam num `FieldSet` com legenda; erro de campo com `aria-invalid` e o texto ligado ao campo; o botão desligado recebe foco e tem o motivo sempre na página para o leitor de tela; a dica abre e fecha pelo teclado.
*   **Desempenho:** a página faz um `/me` ao abrir (quando não há dado na cache). O salvar faz um `/me`, um ou dois `POST` e mais um `/me`. O detalhe do pet faz no máximo um `/me` por carga.
*   **Volta atrás:** os perfis criados ficam na API. Desfazer o PR não estraga a cópia `buddy_session`, que não muda de formato.

## Additional Resources

*   `docs/designs/sessao-e-pedido-de-adocao.md`: sessão pelo `/me` e página de adoção.
*   Contrato da API: `buddy-api/src/main/java/com/buddy/api/web/profiles/` e `domains/profile/services/impl/CreateProfileImpl.java` (`main`, `1e4f3c0`).
*   Issues do back-end: hywenklis/buddy-api#429 (403 de sessão vencida), #435 (regras da futura rota de adoção), #436 (unicidade do nome do perfil), #440 (a API aceita dois perfis do mesmo tipo na mesma conta).

## Future Improvements

*   **Link no menu do usuário** (PR 10): feito em [menu-da-conta.md](./menu-da-conta.md), com a regra `canChooseProfile`.
*   **Registro de abrigo** quando o back-end ligar abrigo e conta.
*   **Editar ou apagar perfil**, incluindo apagar um perfil de abrigo criado por engano.
*   **403 de sessão vencida:** quando a hywenklis/buddy-api#429 entrar, um pedido de perfil com a sessão vencida também renova a sessão pelo interceptor, e a mensagem de 403 pode sair.

## Detailed Implementation Plan

### Fases

Depois de cada fase: `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture` e os testes das pastas da fase (`NEXT_PUBLIC_API_URL=https://api.example.com pnpm test <pastas>`).

1. **Regras, entidade e peças compartilhadas.** `missingProfileTypes`, `choosesProfileAfterLogin`, `reloadSession`, `withRedirect`, `hasApiFieldError`, a entidade `profile`, e o esqueleto e o erro de tela em `app/_components/ui/`.
2. **Página e login.** A página `/auth/choose-profile`, o destino do login, o erro de email do cadastro embaixo do campo e o `replace` da verificação de email.
3. **Detalhe e adoção.** O `Popover`, o botão desligado e o aviso de abrigo com "Criar perfil de adotante".
4. **Documentação.** "Padrões de tela", `README.md` das pastas, `CLAUDE.md`, `ARCHITECTURE.md`, o design da sessão, o `KNOWN-ISSUES.md` e o índice dos designs.

### Target Files to Create/Modify

#### Fase 1: regras, entidade e peças compartilhadas

1. **`app/_entities/auth/profiles.ts`** (Modify). Acrescenta `missingProfileTypes(account): ProfileType[]` e `choosesProfileAfterLogin(account): boolean`, como descrito em "Regras de perfil na entidade `auth`".
2. **`app/_entities/auth/profiles.test.ts`** (Modify). `missingProfileTypes`: sem perfil (os dois, `USER` antes), só `USER`, só `SHELTER`, os dois (vazio), tipo desconhecido no `/me` (não conta). `choosesProfileAfterLogin`: confirmada sem perfil (sim), não confirmada sem perfil (não), com um perfil (não).
3. **`app/_entities/auth/queries.ts`** (Modify). `reloadSession(queryClient)`.
4. **`app/_entities/auth/queries.test.ts`** (Modify). `reloadSession` cancela o `/me` em andamento antes de buscar; devolve a conta; devolve `null` sem sessão; um 500 sobe como erro.
5. **`app/_entities/auth/index.ts`** (Modify). Exporta `missingProfileTypes`, `choosesProfileAfterLogin` e `reloadSession`.
6. **`app/_entities/profile/model.ts`** (Create). `ProfileRequest`, com `ProfileType` de `../auth/model`.
7. **`app/_entities/profile/mutations.ts`** (Create). `registerProfile(request)`: `POST /profiles/register` pela instância `api`.
8. **`app/_entities/profile/mutations.test.ts`** (Create). Com `axios-mock-adapter`: caminho e corpo exatos (`accountId`, `name`, `profileType`, sem `description` e `bio`); 201 resolve; 400, 403 e falha de rede sobem como erro.
9. **`app/_lib/safe-redirect.ts`** (Modify). `withRedirect(path, target)`.
10. **`app/_lib/safe-redirect.test.ts`** (Modify). `withRedirect('/auth/login', '/pet/adoption?id=7')` dá `/auth/login?redirect=%2Fpet%2Fadoption%3Fid%3D7`.
11. **`app/_lib/api/api-errors.ts`** (Create). `hasApiFieldError(error, field)`.
12. **`app/_lib/api/api-errors.test.ts`** (Create). Erro do axios com `errors[].field` igual (sim) e diferente (não); sem resposta, sem `errors` e erro que não é do axios (não).
13. **`app/_components/ui/screen-skeleton.tsx`** (Create). O `AdoptionSkeleton`, com o nome `ScreenSkeleton` e a mesma marcação.
14. **`app/_components/ui/retry-error.tsx`** (Create). O `RetryError` de `adoption-gate.tsx`, com props `{ title, onRetry }` e a mesma marcação.
15. **`app/_components/ui/retry-error.test.tsx`** (Create). `role='alert'`, o título, o texto fixo, e o clique em "Tentar novamente" chama `onRetry`.
16. **`app/pet/adoption/_components/adoption-gate.tsx`** (Modify). Usa `ScreenSkeleton` e `RetryError` de `app/_components/ui/`.
17. **`app/pet/adoption/_components/adoption-skeleton.tsx`** (Delete). Vira o item 13.

#### Fase 2: página e login

18. **`app/auth/login/_hooks/use-login.ts`** (Modify). Usa `reloadSession`. `onSuccess` recebe a conta: `(account: CurrentAccount) => void`.
19. **`app/auth/login/_hooks/use-login.test.tsx`** (Modify). `onSuccess` recebe a conta do `/me`.
20. **`app/auth/login/_components/login-form.tsx`** (Modify). Destino com `choosesProfileAfterLogin` e `withRedirect`, sempre com `router.replace`.
21. **`app/auth/login/_components/login-form.test.tsx`** (Modify). A conta de exemplo compartilhada ganha um perfil `USER`, para os testes de hoje continuarem a ir ao alvo. Casos novos: confirmada sem perfil vai para a página com o alvo codificado; não confirmada sem perfil vai ao alvo; com perfil vai ao alvo.
22. **`app/auth/choose-profile/page.tsx`** (Create). Componente do servidor: `metadata`, `safeRedirectPath(redirect)`, `HorizontalLayout` e `ChooseProfileContent` com `redirectTo`.
23. **`app/auth/choose-profile/page.test.tsx`** (Create). Alvo válido passa; endereço de fora, `//`, `/auth/...` e `redirect` repetido na URL (`?redirect=/a&redirect=/b`) viram `/`.
24. **`app/auth/choose-profile/_config/choose-profile-state.ts`** (Create). `resolveChooseProfileState(session)`, pela tabela de estados, e `isSettledState(state)`.
25. **`app/auth/choose-profile/_config/choose-profile-state.test.ts`** (Create). Uma linha por estado da tabela, e a ordem: não confirmada e sem perfil dá `leave`; conta só de abrigo dá `form` com `['USER']`; sem perfil dá `form` com `['USER', 'SHELTER']`.
26. **`app/auth/choose-profile/_config/choose-profile-schema.ts`** (Create). Schema Zod e os textos de validação, no formato de "Formulário".
27. **`app/auth/choose-profile/_config/choose-profile-schema.test.ts`** (Create). Nenhum tipo falha em `types`; `'  abc  '` vira `'abc'`; 2 caracteres falha em `names.<tipo>`; 3 e 100 passam; 101 falha; nome de tipo não marcado é ignorado; dois nomes iguais (depois do `trim`) falham em `names.SHELTER` com "Use um nome diferente para cada perfil."
28. **`app/auth/choose-profile/_hooks/use-register-profiles.ts`** (Create). Como em "Salvar".
29. **`app/auth/choose-profile/_hooks/use-register-profiles.test.tsx`** (Create). Com `MockAdapter` em `api`:
    *   um tipo: `/me`, 201 e `/me` de novo, nessa ordem; o cancelamento do `/me` vem antes de cada busca; resultado `done`;
    *   dois tipos: ordem `USER` e depois `SHELTER`;
    *   `/me` antes do salvar já tem `SHELTER`: nenhum `POST` de `SHELTER`, e `SHELTER` em `existing`;
    *   `/me` antes do salvar devolve `null`: `session-ended`, sem `POST`;
    *   `/me` antes do salvar dá 500: `failed` sem `POST`;
    *   sem internet antes do salvar: `failed` na hora, sem pedido nenhum;
    *   sem internet depois do 201: `done` sem esperar o `/me`, que fica marcado como velho;
    *   segundo pedido 400 `name`: `failed` com `USER` em `created`, e o `/me` buscado de novo;
    *   primeiro pedido falha: o segundo não sai, e o `/me` não é buscado de novo;
    *   `/me` 500 depois dos 201: ainda `done`, e o `/me` fica marcado como velho sem nova busca;
    *   a página sai da tela no meio do salvar: o `/me` ainda é buscado de novo depois do 201.
30. **`app/auth/choose-profile/_components/choose-profile-content.tsx`** (Create, `'use client'`). Lê a sessão, calcula o estado como em "Estados", e mostra `ScreenSkeleton`, `RetryError`, o formulário ou troca de página.
31. **`app/auth/choose-profile/_components/choose-profile-form.tsx`** (Create, `'use client'`). Caixas, campos, botões, erros e toast, como em "Formulário", "Salvar" e "Erros".
32. **`app/auth/choose-profile/_components/choose-profile-form.test.tsx`** (Create).
    *   Com dois tipos, nenhuma caixa vem marcada; com um tipo só, ele vem marcado e o subtítulo é o de um tipo.
    *   Marcar mostra o campo com o rótulo do tipo; desmarcar a última caixa mostra "Escolha uma das opções." embaixo das caixas.
    *   `done` dá um toast e `replace(alvo)`; `done` com um tipo em `existing` também.
    *   400 `name` mostra o erro embaixo do campo, com `aria-invalid`, e o erro some ao digitar.
    *   Falha parcial esconde o tipo criado, mostra "O perfil de adotante já foi criado." e troca o subtítulo para o de um tipo. Salvar de novo com o tipo que faltava dá "Perfil criado."
    *   401, 403 e `session-ended` mostram o link "Entrar" com o alvo codificado.
    *   429 e 500 vão para o parágrafo; o 500 chama `reportError`, e o 429 não.
    *   Dois cliques rápidos fazem um pedido só. "Agora não" troca para o alvo sem pedido e fica desligado durante o salvar.
33. **`app/auth/choose-profile/_components/choose-profile-content.test.tsx`** (Create). Esqueleto em `unknown`; `error` mostra "Tentar novamente", e depois do clique um `/me` 200 leva ao formulário (com o esqueleto no meio); `anonymous` troca para o login com o alvo; conta não confirmada e conta com os dois tipos trocam para o alvo; depois do sucesso, a mudança do `/me` não causa uma segunda troca de página.
34. **`app/auth/register/_components/register-form.tsx`** (Modify). "Email já em uso." sai do parágrafo e vai para baixo do campo de email, com `setError` e `hasApiFieldError` no lugar do `isEmailError`.
35. **`app/auth/register/_components/register-form.test.tsx`** (Modify). O erro aparece embaixo do campo de email, com `aria-invalid`, e some ao digitar.
36. **`app/auth/verify-email/_components/verify-email-content.tsx`** (Modify). Os dois `router.push('/auth/login')` viram `router.replace`.
37. **`app/auth/verify-email/_components/verify-email-content.test.tsx`** (Modify). "Ir para login" chama `replace`.

#### Fase 3: detalhe e adoção

38. **`app/_components/ui/popover.tsx`** (Create). `pnpm exec shadcn add popover`, e depois o roteiro "Depois de cada add" do `DESIGN-SYSTEM.md`. Também `border border-border` no lugar do `ring`, porque o token `ring` do app é o anel de foco (`brand-400`). As variantes de animação `data-open:` e `data-closed:` viram `data-[state=open]:` e `data-[state=closed]:`. O Radix marca o elemento com `data-state`, e o `data-open:` do Tailwind procura um atributo `data-open` que o Radix nunca põe: as variantes antigas nunca casavam, e a dica abria e fechava sem animação.
    *   **`app/_components/ui/dialog.tsx`** (Modify). O `DialogOverlay` e o `DialogContent` tinham as mesmas variantes `data-open:` e `data-closed:`, e o modal também não animava. Ganham a mesma troca.
39. **`app/pet/details/_components/adoption-button.tsx`** (Create, `'use client'`). Link ou botão desligado com a dica, como em "Detalhe do pet".
40. **`app/pet/details/_components/adoption-button.test.tsx`** (Create). A sessão vem de uma cópia `buddy_session` mais o `/me` no `MockAdapter` (200, pendente ou 500), como nos testes de `useSession`.
    *   Conta só de abrigo: um botão `aria-disabled`, sem link, e o `aria-describedby` aponta para o motivo com a dica fechada. Clique e Enter não navegam.
    *   Enter e espaço abrem a dica com o link "Criar perfil de adotante" e o alvo do pet codificado. O foco vai para o link. Esc fecha e devolve o foco ao botão.
    *   Mostram o link: conta com `USER` e `SHELTER`; conta sem perfil; sessão `unknown` (`/me` pendente), `anonymous` (sem cópia) ou `error` (`/me` 500).
    *   Mouse e toque ficam para o Playwright.
41. **`app/pet/details/_components/pet-details-card.tsx`** (Modify). Usa `AdoptionButton` no lugar do link.
42. **`app/pet/details/_components/pet-details.test.tsx`** (Modify). Os testes de hoje continuam sem mudança (sem cópia, a sessão é `anonymous` e o link aparece). Caso novo: com a cópia e o `/me` de uma conta só de abrigo, o botão fica `aria-disabled` e o link some.
43. **`app/pet/adoption/_components/adoption-notice.tsx`** (Modify). Texto novo do estado `shelter`, o botão "Criar perfil de adotante" com `withRedirect` e `replace`, os dois botões um embaixo do outro, e o `signInHref` com `withRedirect`.
44. **`app/pet/adoption/_components/adoption-gate.test.tsx`** (Modify). O estado `shelter` mostra o texto novo e o link para `/auth/choose-profile?redirect=%2Fpet%2Fadoption%3Fid%3D<pet>`.

#### Fase 4: documentação

45. **`DESIGN-SYSTEM.md`** (Modify). Seção "Padrões de tela". As regras soltas saem de "Ícones" e "Componentes base", que ficam com uma nota apontando para a seção nova. Linhas de `Popover`, `ScreenSkeleton` e `RetryError` na tabela de "Componentes base". Um passo novo no roteiro "Depois de cada `add`": trocar `data-open:` e `data-closed:` por `data-[state=open]:` e `data-[state=closed]:` (item 38).
46. **`CLAUDE.md`** (Modify). Árvore (`_entities/profile`, `auth/choose-profile`, `Popover`, `ScreenSkeleton` e `RetryError` na lista de `ui`, comentários de `profiles.ts` e `queries.ts`, `withRedirect` em `safe-redirect.ts`, `api/api-errors.ts`) e a linha da tabela "Keeping the docs current" que passa a cobrir os padrões de tela.
47. **`ARCHITECTURE.md`** (Modify). A árvore (`_entities/profile`, `auth/choose-profile`, os componentes novos de `_components/ui`), o comentário de `profiles.ts` (`isShelterOnly`, `missingProfileTypes`, `choosesProfileAfterLogin`), o exemplo do `LoginForm` (destino com `choosesProfileAfterLogin`) e o exemplo do `useLogin` (`onSuccess(account)` e `reloadSession`).
48. **`app/_entities/README.md`** (Modify). Entidade `profile`.
49. **`app/_entities/profile/README.md`** (Create). Interface, efeito `POST /profiles/register`.
50. **`app/_entities/auth/README.md`** (Modify). `missingProfileTypes`, `choosesProfileAfterLogin`, `reloadSession` (quem mexe na cache do `/me`) e a invariante de `isShelterOnly`.
51. **`app/_lib/README.md`** e **`app/_lib/api/README.md`** (Modify). `withRedirect` e `hasApiFieldError`.
52. **`app/auth/README.md`** (Modify). Rota nova e o fluxo do login.
53. **`app/auth/login/README.md`**, **`_hooks/README.md`**, **`_components/README.md`** (Modify). Assinatura do `onSuccess` e o destino.
54. **`app/auth/choose-profile/README.md`**, **`_components/README.md`**, **`_hooks/README.md`**, **`_config/README.md`** (Create). Contratos da página nova, incluindo "o alvo nunca é uma rota `/auth/`", "o estado fica guardado a partir do primeiro `form`, `leave` ou `sign-in`" e "o salvar lê o `/me` antes e depois dos pedidos".
55. **`app/auth/register/_components/README.md`** (Modify). Erro de email embaixo do campo.
56. **`app/auth/verify-email/_components/README.md`** (Modify). "Ir para login" troca a página.
57. **`app/pet/README.md`** (Modify). `details/_components/adoption-button.test.tsx` na lista de testes.
58. **`app/pet/details/README.md`** e **`_components/README.md`** (Modify). `AdoptionButton`, a invariante "sempre um link" muda, e o efeito novo (`/me`).
59. **`app/pet/adoption/_components/README.md`** e **`_config/README.md`** (Modify). Aviso de abrigo com o botão; `ScreenSkeleton` e `RetryError` vêm de `app/_components/ui/`; a frase da regra de adoção passa a apontar para a entidade `auth`.
60. **`app/_components/ui/README.md`** (Modify). `Popover`, `ScreenSkeleton`, `RetryError` e a lista de componentes `'use client'`.
61. **`docs/designs/sessao-e-pedido-de-adocao.md`** (Modify). Nas seções de lá:
    *   Goals: o `/me` agora também no detalhe.
    *   Non-Goals e "Detalhe do pet": o botão veio para este PR.
    *   A CUJ 4 de lá: a conta só de abrigo agora também nasce pelo site, e o "Then" troca o texto antigo do aviso de abrigo.
    *   A linha `shelter` da tabela de textos de lá: texto e botão novos.
    *   A Alternativa G de lá: feita; corrigir a nota de hidratação, porque o botão não sai no HTML do servidor.
    *   Future Improvements de lá: tirar o botão desligado com dica, que este PR faz.
62. **`docs/designs/README.md`** (Modify). Linha deste design no topo do índice.
63. **`KNOWN-ISSUES.md`** (Modify). A linha do foco depois de "Tentar novamente" passa para uma seção `app/_components/ui` (`retry-error.tsx`). Seção nova `app/auth/choose-profile/_components`, com os dois casos que a página herda da adoção: sem internet, o esqueleto fica para sempre; e um `/me` que falha rápido faz "Tentar novamente" parecer sem efeito. Na mesma seção, todo 400 com `field: "name"` vira "Este nome já está em uso", mesmo quando a API recusa o nome por outra regra. Seção nova `app/auth/choose-profile/_hooks`: duas abas que salvam o mesmo tipo ao mesmo tempo podem criar o repetido; e um salvar que termina fora da tela pode cancelar o `/me` de um login novo. Em `app/pet/adoption/_components`: a conta só de abrigo com email não confirmado vê "Criar perfil de adotante", mas a escolha do perfil a devolve ao alvo sem explicação. Em `app/auth/register/_components`: "Criar conta" só liga depois que o foco sai da caixa dos termos.

Fora do PR: o dono atualiza a sua anotação local de retomada (`.docs/retomar-front-auth.md`, fora do git), com o que ficou pronto nesta parte do plano do front e o ponto de partida do PR 10.

### Verification Plan

*   **Build:** `pnpm build` numa cópia do repositório fora da pasta do projeto, porque o build regrava a pasta `.next` que o `pnpm dev:local` do dono usa.
*   **Testes:** `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` nas pastas tocadas durante as fases; a suíte inteira uma vez no fim.
*   **Análise:** `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture`.
*   **API publicada:** um `POST /v1/profiles/register` sem sessão pelo `/backend` responde 401 ou 403, nunca 404 (a rota existe na produção).
*   **Playwright** (API local, uma tela por vez, com o "sim" do dono), em 375, 768, 1024 px e na largura da janela:
    *   Conta nova: cadastro, verificação, login, escolha (adotante, abrigo e os dois), toast e alvo. A seta de voltar depois do login não reabre a verificação.
    *   Falha parcial (nome do abrigo já usado), nome repetido, "Agora não", visita direta sem sessão e com perfil.
    *   Sessão vencida: apagar o cookie de acesso e salvar; o perfil é criado sem pedir login.
    *   Duas abas: criar o perfil de abrigo numa e salvar o mesmo tipo na outra; nenhum perfil repetido.
    *   Conta só de abrigo: aviso na adoção com "Criar perfil de adotante"; detalhe com a dica por mouse (abrir, atravessar até o link, sair), toque e teclado.
    *   Cadastro com "Email já em uso." embaixo do campo.
    *   Console sem erros, fora os `Failed to load resource` dos pedidos que o roteiro faz falhar de propósito (nome repetido, visita sem sessão, sessão vencida).

*Drafted with EGM*
