# Checklist: cadastro, termos de uso e verificação de email (PR 8)

Branch `feature/cadastro-termos`, a partir da `develop` em `0846291`.

**Base da revisão:** commit `0846291`, árvore limpa antes da primeira edição.

Objetivo: modal de termos de uso no cadastro; correções de erro no cadastro, na verificação de email e no reenvio (6 linhas do `KNOWN-ISSUES.md`, listadas na tarefa 8); rastreador desligado por causa da LGPD. Design final em `docs/designs/cadastro-e-termos-de-uso.md`.

Decisões do dono (2026-12-06): `/egm:egm-lite`; código de base da branch local `pr-142` (PR #142), adaptado ao app de hoje; aceite só com `termsOfUserConsent` (sem `POST /terms/accept`, prova com versão e IP adiada); email repetido no cadastro mostra "Email já em uso.", seguindo o que a API conta (decisão do dono na implementação, 2026-12-06, depois de olhar a OWASP: aceito para o porte do projeto porque a API limita o cadastro por IP e por email com `@RateLimited`; troca a decisão anterior de mensagem geral); rastreador desligado no front, arquivo mantido, até o dono conversar com o dev do back-end; a explicação pública do desligamento é a LGPD.

## Fatos conferidos antes

Back-end na `origin/main` do `buddy-api` (`1e4f3c0`, v3.3.0; a `develop` local tem o mesmo conteúdo):

- `GET /v1/terms/active` é pública (`SecurityConfig`, linha 59) e devolve `TermsVersionResponse { termsVersionId: UUID, versionTag: String, content: String, isActive: Boolean, publicationDate: LocalDate }`.
- API local: `200` com `local-v1` e `content` em texto puro com `\n`. API publicada (`buddy.propresto.app`, medido em 2026-12-06): `404` com `"No active terms found"`.
- Cadastro com email repetido: `400` com `errors[0].field = "email"` (`CreateAccountImpl` lança `EmailAlreadyRegisteredException`, `BAD_REQUEST`). Medido na API local.
- Confirmação de email: token inválido, vencido ou já usado responde `404` (`TokenManager.consumeToken`); token que não é UUID responde `400` (`@Pattern` em `ConfirmEmailRequest`); excesso responde `429` (`@RateLimited`).
- Reenvio da verificação: sempre `202` (o serviço engole o `NotFoundException`).

Front, na `develop`:

- [register-form.tsx](../../app/auth/register/_components/register-form.tsx) trata `409` ("Este email já está cadastrado") e `400` ("Dados inválidos. Verifique os campos."). O rótulo do `Checkbox` tem links para `/terms-of-service` e `/privacy-policy`, em nova aba; nenhuma das duas rotas existe.
- [verify-email-content.tsx](../../app/auth/verify-email/_components/verify-email-content.tsx): `400` "Token inválido ou expirado.", `404` "Verificação não encontrada.", resto "Erro ao verificar email. Tente novamente." sem botão para tentar de novo. `hasAttemptedRef` impede a segunda chamada.
- [verification-pending-content.tsx](../../app/auth/verification-pending/_components/verification-pending-content.tsx): ramo `404` "Email não encontrado..."; o campo usa `register('email')` sem limpar `apiError`.
- [layout.tsx](../../app/layout.tsx), linhas 48 a 54: `<Script id="tracker-collector">` só com `VERCEL_ENV === 'production'`. Nenhum outro código lê `VERCEL_ENV`.
- [react-query-provider.tsx](../../app/_lib/providers/react-query-provider.tsx): `staleTime` de 60 s e `retry` padrão do TanStack (3 tentativas, cerca de 7 s até o erro).
- `components.json` com estilo `radix-nova`, `radix-ui` 1.8 e `lucide-react` instalados. Sem `dialog.tsx` em `app/_components/ui`.

## Tarefas

1. Entidade `terms` (nova)
- [x] `app/_entities/terms/model.ts`: `TermsVersion { termsVersionId: string; versionTag: string; content: string; isActive: boolean; publicationDate: string }`.
- [x] `app/_entities/terms/query-keys.ts`: `TERMS_QUERY_KEYS = { all: ['terms'], active: () => ['terms', 'active'] }`.
- [x] `app/_entities/terms/queries.ts`: `termsQueries.active()` com `queryOptions`, `queryFn` faz `api.get<TermsVersion>('/terms/active')` e devolve `data`.
- [x] Sem `app/_entities/terms/index.ts`, como em `pet`: quem usa importa direto do arquivo (`app/_entities/README.md` diz que só `account` e `auth` têm `index.ts`).
- [x] `app/_entities/terms/queries.test.ts` (base: `pr-142`): devolve os dados no `200`; o erro sobe no `404` e no `500`; a chave é `['terms', 'active']`.
- [x] `app/_entities/terms/README.md`, no modelo dos outros READMEs de entidade.

2. Dialog do shadcn
- [x] `pnpm exec shadcn add dialog` gera `app/_components/ui/dialog.tsx`. O registro do `dialog` puxa o `button` (`registryDependencies`): recusar a sobrescrita de qualquer arquivo que já existe em `app/_components/ui/` (regra do [DESIGN-SYSTEM.md](../../DESIGN-SYSTEM.md), seção shadcn/ui) e rodar num terminal que aceite a resposta, sem deixar o padrão decidir. Trocar o import de `cn` para `@/app/_lib/utils` e rodar `pnpm remove cn` se o pacote entrar. Depois, `git diff` em `app/_components/ui/` (o `button.tsx` não pode mudar), `styles/globals.css`, `components.json` e `package.json`; restaurar pelo git o que mudou sem querer.
- [x] Traduzir os textos em inglês do `dialog.tsx`: o `sr-only` "Close" do X do `DialogContent` e o "Close" do `showCloseButton` do `DialogFooter` viram "Fechar".
- [x] Ajustar a base às medidas do app: `border-border` em toda borda (sem a camada base, `border` sem cor sai escura), fonte e cores do app (`text-brand-600` no título, `text-content-300` no corpo), fundo `bg-white`. O ícone de fechar do shadcn segue com o Lucide (decisão de 2026-11-30).

3. Modal de termos no cadastro
- [x] `app/auth/register/_components/terms-dialog.tsx` (cliente, base: `pr-142:app/_widgets/terms-modal/terms-modal.tsx`). Um `Dialog` com o gatilho embutido: `DialogTrigger asChild` num `<button type='button'>` com o texto "Termos de Uso", no estilo do link de hoje (`text-brand-600 underline hover:text-brand-400`).
- [x] Busca: `useQuery({ ...termsQueries.active(), enabled: open, retry: false })`. Sem `retry`, a API publicada (sempre `404` hoje) deixaria o modal girando cerca de 7 s antes do erro; a pessoa tem o botão "Tentar novamente".
- [x] Um só controle de fechar com nome: `DialogContent` com `showCloseButton={false}` e o `Button` "Fechar" no rodapé. Assim, `getByRole('button', { name: 'Fechar' })` acha um elemento só.
- [x] Conteúdo: título "Termos de Uso" (`DialogTitle`); no `DialogDescription`, "Versão {versionTag}" quando há termos na tela, senão "Leia os termos antes de criar a conta.". Os termos só aparecem quando a última busca não falhou (`terms = isError ? undefined : data`). O `DialogContent` tem `max-h-[85vh]` e `grid-rows-[auto_minmax(0,1fr)_auto]`; o corpo rola com `min-h-0` e `overflow-y-auto`, com `whitespace-pre-wrap` (texto puro, nunca `dangerouslySetInnerHTML`). Carregando: `Spinner` com `role='status'` sempre que não há termos nem erro assentado (`isError && !isFetching && !isPaused` mostra o erro), o que inclui o "Tentar novamente" e a busca parada sem internet. Erro: "Não foi possível carregar os termos de uso." e `Button` "Tentar novamente" (`type='button'`, chama `refetch`). Rodapé: `Button` "Fechar" (`DialogClose asChild`). A área do texto tem `tabIndex={0}`, `role='region'` e `aria-label='Texto dos termos de uso'`, para rolar pelo teclado (o Safari não põe foco em área com rolagem). `DialogDescription` (ou `aria-describedby={undefined}`) para o Radix não avisar no console.
- [x] Foco, Esc e volta do foco ao gatilho vêm do Radix. Larguras: manter o `max-w-[calc(100%-2rem)]` da base (margem em 375 px) e passar `sm:max-w-2xl`, que troca o `sm:max-w-sm` da base. Um `max-w-2xl` sem `sm:` apagaria a margem pelo tailwind-merge e deixaria o modal com 384 px a partir de 640 px.
- [x] [register-form.tsx](../../app/auth/register/_components/register-form.tsx): o link "Termos de Uso" do rótulo vira o `TermsDialog`. O link "Política de Privacidade" fica como está (fora do escopo).
- [x] O gatilho fica fora do `<label>` (um `<label>` não pode conter outro controle; achado do `/code-review high`): só "Li e aceito os" é `<label htmlFor='terms'>`, e o `Checkbox` tira o nome do parágrafo com `aria-labelledby='terms-text'`. Clicar no gatilho abre o modal e não marca a caixa; clicar em "Li e aceito os" marca. Provar em teste e no Playwright.
- [x] `terms-dialog.test.tsx`: não busca com o modal fechado; abre pelo gatilho e busca uma vez; mostra versão e texto com quebras; mostra o erro no `404` e, no "Tentar novamente", mostra o `Spinner` durante a nova busca e o texto quando ela passa; Esc fecha e o foco volta ao gatilho; abrir não marca o `Checkbox` (no teste do formulário, com `axios-mock-adapter` na instância `api` para `GET /terms/active`, como em `pets-list.test.tsx`, para não sair pedido de verdade).

4. Erros do cadastro
- [x] [register-form.tsx](../../app/auth/register/_components/register-form.tsx): `400` com algum item de `errors` com `field: "email"` mostra "Email já em uso."; outro `400` (outro campo, sem corpo ou corpo inesperado) mostra "Dados inválidos. Verifique os campos."; sai o ramo `409`, que a API nunca manda. O `429` e o erro geral ficam como estão. A leitura do corpo aceita qualquer formato sem quebrar (`isEmailError`).
- [x] `register-form.test.tsx`: "Email já em uso." no `400` com `field: "email"`; "Dados inválidos" no `400` com outro campo, sem corpo e com corpo inesperado.

5. Verificação de email
- [x] [verify-email-content.tsx](../../app/auth/verify-email/_components/verify-email-content.tsx): `400` e `404` mostram "Link inválido ou expirado."; `429` mostra "Muitas tentativas. Aguarde antes de tentar novamente."; qualquer outro erro mostra "Não foi possível verificar o email."; o `Button` "Tentar novamente" (acima do "Ir para login", que vira `variant='outline'` só nesse caso) aparece só quando nenhuma resposta chegou (rede ou tempo esgotado), porque a API gasta o token antes de tudo (achado do `/code-review high`). "Tentar novamente" volta ao estado `loading` e chama `confirmEmail({ token })` de novo.
- [x] `400`, `404`, `429` e qualquer outra resposta (como `500` e `403`) ficam sem "Tentar novamente": a nova tentativa daria o mesmo resultado ou `404`.
- [x] As mensagens de antes da chamada ("Token de verificação não encontrado." e "Formato de token inválido.") ficam como estão.
- [x] `verify-email-content.test.tsx`: cada mensagem nova; "Tentar novamente" chama a API de novo e mostra sucesso quando a segunda chamada passa; o botão não aparece no `400`, `404` e `429`.

6. Reenvio da verificação
- [x] [verification-pending-content.tsx](../../app/auth/verification-pending/_components/verification-pending-content.tsx): sai o ramo `404` (cai no erro geral "Erro ao reenviar email. Tente novamente."); digitar no campo apaga `apiError`, como no cadastro (`onChange` que chama o do `register` e limpa o erro).
- [x] `verification-pending-content.test.tsx`: troca os testes do "Email não encontrado" por: `404` mostra o erro geral; digitar apaga o erro.

7. Rastreador desligado (LGPD)
- [x] [layout.tsx](../../app/layout.tsx): apagar o bloco do `<Script id="tracker-collector">` e o import de `next/script`, se ficar sem uso. `public/scripts/tracker-collector.js` não muda.
- [x] Docs que dizem que o rastreador carrega em produção passam a dizer que ele está desligado desde o PR 8 por preocupações com a LGPD (manda IP e localização do visitante para `ipinfo.io`, `ipwho.is` e `tracker.propresto.app`, e o site não tem página de privacidade) e porque o time precisa entender melhor o que o serviço faz e se ele é necessário. Só fatos, sem dizer que algo é ilegal. Mesmo texto na descrição do PR: [README.md](../../README.md) (linhas 63, 129, 135 e 142), [public/README.md](../../public/README.md), [public/scripts/README.md](../../public/scripts/README.md) (visão geral e interface), [app/README.md](../../app/README.md) (linhas 9 e 36).
- [x] `VERCEL_ENV` deixa de ser lido: sai de "Environment Variables" no [CLAUDE.md](../../CLAUDE.md) e da linha 3 do [.env.example](../../.env.example).
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md), seção `public/scripts`: uma frase no começo dizendo que o script está desligado; as linhas ficam (valem se ele voltar).
- [x] [docs/designs/console-sem-erros.md](../../docs/designs/console-sem-erros.md): uma linha no topo dizendo que o PR 8 desligou o rastreador e apontando para `cadastro-e-termos-de-uso.md`.

8. Docs do resto
- [x] READMEs: [register/_components](../../app/auth/register/_components/README.md) (linha 26 e mensagens), `verify-email/_components`, `verification-pending/_components`, [app/_components/ui](../../app/_components/ui/README.md) (Dialog), [app/_entities](../../app/_entities/README.md) (entidade `terms`).
- [x] [DESIGN-SYSTEM.md](../../DESIGN-SYSTEM.md): Dialog na lista de componentes, com a regra do `border-border`.
- [x] [CLAUDE.md](../../CLAUDE.md) e [ARCHITECTURE.md](../../ARCHITECTURE.md): entidade `terms` na árvore e `Dialog` na lista de `_components/ui`.
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): apagar 6 linhas: 1 em `app/auth/register/_components` (409), 2 em `app/auth/verification-pending/_components` (404 e erro que não some) e 3 em `app/auth/verify-email/_components` (400/404, 429 e "Tente novamente" sem botão).
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): sem nomes de skills, agentes ou revisores (pedido do dono na implementação): saem os 20 "Achado do ... no PR ..." e o nome da skill na regra do topo.
- [x] Design final em `docs/designs/cadastro-e-termos-de-uso.md` (este checklist, com os resultados).

9. Verificação
- [x] `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` só nas pastas tocadas; `pnpm lint`; `pnpm typecheck`; `pnpm validate:architecture`; `pnpm build` numa cópia em `scratchpad` (nunca na pasta principal: divide a `.next` com o `pnpm dev:local` do dono).
- [x] Rastreador, prova sem deploy: na cópia, `VERCEL_ENV=production pnpm build` e o HTML de `/` e de `/about` sem `tracker-collector`.
- [x] Playwright com a API local, depois das revisões: cadastro com o modal aberto (carregando, texto, erro com a API fora ou com `page.route` devolvendo `404`), foco preso, Esc, volta do foco, clique no gatilho sem marcar a caixa, cor das bordas do modal por `getComputedStyle`; cadastro com email repetido; verificação com link vencido, com `429` e com erro de rede seguido de "Tentar novamente"; reenvio com erro que some ao digitar. Cada tela em 375, 768, 1024 e 1908 px. Console sem erros (exceção aceita: `Failed to load resource` de pedidos que falham de verdade).

## Resultados da implementação

- Testes das pastas tocadas (`app/auth/register`, `app/auth/verify-email`, `app/auth/verification-pending`, `app/_entities/terms`, `app/_components/ui`): 13 suítes, 125 testes no fim das revisões (114 na primeira rodada), todos passam, sem `console.error` nem `console.warn`.
- `pnpm lint`, `pnpm typecheck` e `pnpm validate:architecture` sem erros.
- `pnpm build` na cópia em `scratchpad`, com `VERCEL_ENV=production`: passa. `tracker-collector` aparece 0 vezes no HTML de `/` (dinâmica, servida por `pnpm start`), `/about` e `/auth/register`.
- `shadcn add dialog`: recusou a sobrescrita do `button.tsx`; trouxe o pacote `cn`, removido com `pnpm remove cn`; `package.json`, `pnpm-lock.yaml`, `globals.css` e `components.json` sem mudança no fim.

## Revisões

### Goldfish do checklist

8 achados (5 P2, 3 P3), todos corrigidos no checklist antes do código: largura do modal (`sm:max-w-2xl` sem perder a margem), um só botão "Fechar" e o "Close" traduzido, recusar a sobrescrita do `button.tsx` no `shadcn add`, spinner no "Tentar novamente", 6 linhas (não 5) no `KNOWN-ISSUES.md`, pedido falso no teste do formulário, área do texto com foco pelo teclado. O achado sobre revelar o email virou decisão do dono (aceito).

### Goldfish do código

6 achados (4 P2, 2 P3). Corrigidos: modal sem internet ficava vazio (agora mostra o spinner enquanto não há texto nem erro, com teste do `onlineManager` desligado); `dialog.tsx` na árvore do `ARCHITECTURE.md`; seção "Verificação" de `public/scripts/README.md` ainda mandava testar com `VERCEL_ENV`; pontos duplos no `KNOWN-ISSUES.md`; frase com parênteses dentro de parênteses em `public/README.md`. Para o `KNOWN-ISSUES.md` (raro): "Email já em uso." também aparece para email mal formado que o Zod aceita e o `@Email` da API recusa (separar os dois exigiria ler o texto da mensagem da API).

### `/code-review high` (agente novo)

3 achados, todos corrigidos. "Tentar novamente" da verificação aparecia depois de qualquer resposta de erro, mas a API gasta o token antes de tudo (`EmailVerificationServiceImpl.confirmEmail` chama `consumeToken` na primeira linha), então a nova tentativa sempre recebia 404: agora o botão só aparece quando nenhuma resposta chegou (rede ou tempo esgotado), com testes de 500 e 403 sem botão. O botão "Termos de Uso" ficava dentro do `<label>` (HTML inválido): agora só "Li e aceito os" é `<label>`, e a caixa tira o nome do parágrafo (`aria-labelledby='terms-text'`). Design em `docs/designs/` criado (o link de `console-sem-erros.md` apontava para um arquivo que não existia). Para o `KNOWN-ISSUES.md` (raro): confirmação que passa dos 30 s do `axios`, mas termina na API, mostra "Tentar novamente", e a nova tentativa diz "Link inválido ou expirado." para uma conta já verificada.

### `/security-review` (agente novo)

Nada achado. Conferido: o texto dos termos entra como texto do React (sem `dangerouslySetInnerHTML`), `isEmailError` só escolhe uma mensagem fixa, o reenvio revela menos que antes, a nova tentativa da verificação repete o mesmo token, e desligar o rastreador só tira superfície de ataque.

### Codex (uma vez)

2 achados médios, corrigidos. (1) Termos velhos como atuais: o TanStack guarda os dados da última busca boa quando uma nova falha, e o modal dava prioridade aos dados; agora, se a última busca falhou, o modal mostra o erro (teste: abre, fecha, reabre com `404`). (2) Em tela baixa (568×320), o painel de erro de 192 px passava da linha do meio e o "Fechar" cobria o "Tentar novamente"; agora carregando e erro encolhem e rolam (`min-h-0`, `overflow-y-auto`, sem altura fixa). Conferir no Playwright em 568×320. Correções conferidas com `/code-review high` por um agente novo.

### `/code-review high` das correções do Codex (agente novo)

As duas correções valem (medido com o `@tanstack/query-core` instalado e num Chrome sem tela em 568×320: "Tentar novamente" termina em y=182 e "Fechar" começa em y=221). Corrigido: "Tentar novamente" sem internet com termos velhos no cache não mostrava nada (agora `!isPaused` também), com testes da nova tentativa com cache, com e sem internet. Descartados: `data-open` e `data-closed` existem no `shadcn/tailwind.css` (alarme falso); sobreposição abaixo de cerca de 270 px de altura (fora do alvo); erro de uma busca em segundo plano trocando o texto aberto (segue a regra de nunca mostrar termos cuja última busca falhou). As rodadas param aqui: os achados eram sobre a correção da rodada anterior (regra do ciclo).

### Conferência no Playwright (dono, 2026-12-06)

O dono aprovou as 5 telas: modal com o texto, modal com erro e "Tentar novamente", cadastro com "Email já em uso.", verificação (link vencido, 429, sem internet com nova tentativa que termina em "Email verificado!") e reenvio com o erro que some ao digitar. Medido nas 4 larguras: bordas do modal `rgb(205, 232, 229)` (`border-border`), modal com 20 px de margem em 375 px, abrir o modal não marca a caixa, em 568×320 "Tentar novamente" termina em y=186 e "Fechar" começa em y=221. Console sem erros, fora os `Failed to load resource` dos pedidos que falham de verdade (exceção aceita no PR 4c).

Achado na conferência e corrigido a pedido do dono: em 768 px, com o foco na caixa (pelo Tab), clicar em "Li e aceito os" não marcava a caixa. A caixa perdia o foco, o erro dos termos aparecia, o formulário centralizado subia e o clique caía fora do texto. Agora o `mousedown` do rótulo não tira o foco da caixa (`preventDefault`), com teste. Conferido em 375, 768, 1024 e 1908 px. Correção conferida com `/code-review high` por um agente novo.

### `/code-review high` da correção do rótulo (agente novo)

2 achados, corrigidos. (1) O teste passava sem a correção (o `user.click` aperta e solta no mesmo instante, e o jsdom devolve o foco à caixa): agora o teste separa o apertar do soltar e confere o foco no meio; sem a correção, 3 testes falham. (2) O mesmo problema acontecia ao apertar o mouse em "Termos de Uso" e em "Política de Privacidade": o `preventDefault` do `mousedown` passou do rótulo para o parágrafo inteiro. Conferido no Playwright em 768 px: com o foco na caixa, o modal abre, a aba da política abre e o rótulo marca a caixa. Para o `KNOWN-ISSUES.md` (raro): um 502 ou 504 do proxy (API fora do ar) mostra o erro da verificação sem "Tentar novamente". As rodadas param aqui (regra do ciclo).

## Exclusões combinadas antes da revisão

- `POST /terms/accept` e prova de aceite com versão e IP: adiados (decisão de 2026-11-29).
- Link "Política de Privacidade" para uma rota que não existe: problema antigo da `develop`; precisa de texto jurídico.
- Publicar termos na API de produção: dado, não código; é do dev do back-end.
- Apagar ou mudar `tracker-collector.js`, e as linhas dele no `KNOWN-ISSUES.md`.
- Máscara do telefone (`register/_config` no `KNOWN-ISSUES.md`).
- Sessão pelo `/me` e menu do usuário (Parte 2).
- Botão "Aceitar" dentro do modal que marca a caixa: não pedido.

## Riscos

- O `shadcn add dialog` no estilo `radix-nova` podia trazer classes ou variáveis que o app não tem (como no PR 3b). Conferido: `globals.css` e `components.json` sem mudança, e no Playwright as bordas saem `rgb(205, 232, 229)`.
- O gatilho ficava dentro do `<label>` no plano; saiu na revisão (HTML inválido). Conferido no Jest e no Playwright: abrir o modal não marca a caixa, e "Li e aceito os" marca.
- A tela diz se o email tem conta, como a API já diz (`400` com `field: "email"`). Aceito pelo dono (2026-12-06): a OWASP admite isso quando há limite forte de pedidos, e o `POST /v1/accounts/register` tem `@RateLimited(useIp = true, emailSpel = "#accountRequest.email")` (`CreateAccountController.java`). Sem aviso privado. Efeito do proxy: a API vê o IP da Vercel, então o limite por IP vale para todos juntos (já anotado como adiado no plano).
- A tela depende do formato de erro da API (`errors[].field`). Se o formato mudar, o email repetido cai em "Dados inválidos. Verifique os campos.", sem quebrar. Nunca no `KNOWN-ISSUES.md` (repositório público).
- Uma confirmação que chegou ao servidor mas cuja resposta se perdeu (rede) faz o "Tentar novamente" receber `404` e mostrar "Link inválido ou expirado.", embora a conta esteja verificada. O botão "Ir para login" segue na tela, e o login funciona. Raro; aceito.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
