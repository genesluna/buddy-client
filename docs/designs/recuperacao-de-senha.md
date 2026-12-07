# Checklist: esqueci a senha e redefinir senha (PR 7)

Branch `feature/esqueci-a-senha`, a partir da `develop` em `6f998fe`.

**Base da revisão:** commit `6f998fe`, árvore limpa antes da primeira edição.

Objetivo: telas "Esqueci a senha" (`/auth/forgot-password`) e "Redefinir senha" (`/auth/reset-password?token=`), mais os dois problemas do login listados no `KNOWN-ISSUES.md`. Design final em `docs/designs/recuperacao-de-senha.md`.

Decisões do dono (2026-12-06): `/egm:egm-lite`; o código vem da branch local `pr-142` (PR #142), adaptado ao app de hoje (Sonner, shadcn em `app/_components/ui`, cores `brand-*`); telas sem card, alinhadas como "Confirme seu email"; o token vem só da URL; a regra da nova senha é a mesma da API; sucesso vira toast e vai para o login; erro fica no formulário.

## Fatos conferidos antes

Back-end conferido na `origin/main` do `buddy-api` (`1e4f3c0`, v3.3.0):

- `POST /v1/accounts/password/forgot` com `{ email }` (`ForgotPasswordRequest`: `@NotBlank`, `@Email`). Responde `202` para qualquer email. `@RateLimited` por email e IP: `429` no excesso. Rota pública no `SecurityConfig`.
- `POST /v1/accounts/password/reset` com `{ token, newPassword }` (`ResetPasswordRequest`). Responde `200`. `@RateLimited` por IP: `429`. Rota pública.
- Senha fraca ou fora de 6 a 16: `400` (`MethodArgumentNotValidException`), antes do serviço; o token não é gasto.
- Token inválido, vencido ou já usado: `404` (`ResetPasswordServiceImpl.resetPassword` lança `NotFoundException` quando `consumeToken` devolve `null`).
- `PasswordPolicy.STRONG_PASSWORD_REGEX`: `^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{6,16}$`. Qualquer caractere que não seja letra ASCII nem dígito conta como símbolo. O regex do #142 (`[@$!%*?&]` e só esses caracteres no total) recusa senhas que a API aceita.
- O link do email é `https://buddyclient.vercel.app/auth/reset-password?token=` (`application-local.yml`, `forgot-password.url`).
- `AuthRequest` (login) aceita senha de 6 a 16. O cadastro (`AccountRequest`) também aceita 6 a 16, sem a regra forte: a regra forte só existe no reset.
- PRs abertos do back-end #427 e #429 (o dono diz que entram logo): o #427 mantém o reset limitado por IP, mesmo com sessão; o #429 troca `403` por `401` só em rota protegida. Nenhum dos dois muda as duas rotas deste PR nem o `401` do login.

Front, na `develop`:

- O login já tem um botão "Resetar a senha" que leva a `/auth/reset-password`, rota que não existe ([login-form.tsx](../../app/auth/login/_components/login-form.tsx)).
- `loginSchema` pede 8 caracteres no mínimo e não tem máximo; o `<form>` do login não tem `noValidate` (as duas linhas de `app/auth/login/_components` no [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md)).
- Padrão da tela sem card: [verification-pending-content.tsx](../../app/auth/verification-pending/_components/verification-pending-content.tsx) e [verification-pending/page.tsx](../../app/auth/verification-pending/page.tsx) (`HorizontalLayout`, `Suspense` com `LoadingFallback` por causa do `useSearchParams`, `items-center text-center lg:items-start lg:text-left`, ícone de 64 px, `h1` `text-brand-600`, erro da API em `<p role='alert'>` centralizado, botões `w-full lg:w-72`).
- Padrão de hook de mutation: [use-resend-verification.ts](../../app/auth/verification-pending/_hooks/use-resend-verification.ts).
- `public/scripts/tracker-collector.js` lê só `location.pathname`, `host` e `hostname`, nunca a parte `?...` da URL, então o token não chega ao rastreador. O `SpeedInsights` da Vercel recebe a URL, mas a Vercel já é o servidor que recebe esse pedido; o navegador manda só a origem no `Referer` para outros sites (política padrão `strict-origin-when-cross-origin`).

## Tarefas

1. Entidade `account`
- [x] [model.ts](../../app/_entities/account/model.ts): `ForgotPasswordRequest { email: string }` e `ResetPasswordRequest { token: string; newPassword: string }`.
- [x] [mutations.ts](../../app/_entities/account/mutations.ts): `requestPasswordReset(data)` faz `POST /accounts/password/forgot`; `resetPassword(data)` faz `POST /accounts/password/reset`. As duas pela instância `api` e resolvem `void`, como as outras.
- [x] [index.ts](../../app/_entities/account/index.ts): reexportar os dois tipos e as duas funções.
- [x] [mutations.test.ts](../../app/_entities/account/mutations.test.ts): caminho e corpo de cada chamada; o erro da API sobe para quem chamou.

2. `/auth/forgot-password` (rota nova)
- [x] `_config/forgot-password-schema.ts`: `email: z.string().email('Insira um email válido')`, como o `resendSchema`. Teste do schema.
- [x] `_hooks/use-forgot-password.ts`: `useMutation` com `requestPasswordReset`, no formato do `useResendVerification`. Teste do hook.
- [x] `_components/forgot-password-content.tsx` (cliente): título "Esqueceu a senha?", texto "Digite o email da sua conta. Enviamos um link para você criar uma nova senha.", campo "Seu email" (`Field` + `InputGroup`), botão "Enviar link", sem botão próprio de voltar (a seta do layout volta; decisão do dono na conferência). `<form noValidate>`. Digitar no campo apaga o erro da API.
- [x] Depois do `202`, a tela troca o formulário por uma confirmação neutra (sem toast, decisão do dono): título "Confira seu email", texto "Se este email tiver cadastro, enviamos um link para criar uma nova senha. Olhe também a caixa de spam." e botão "Ir para o login". O texto nunca diz se o email existe.
- [x] Durante o pedido, campo e botão "Enviar link" desligados e o botão com `isLoading` (padrão do login): um segundo envio contaria duas vezes no limite de tentativas.
- [x] Erros no formulário: `429` mostra "Muitas tentativas. Aguarde antes de tentar novamente." (o mesmo texto do login); qualquer outro erro mostra "Não foi possível enviar o link. Tente novamente.".
- [x] `page.tsx`: `HorizontalLayout` com o componente; `metadata` com título.
- [x] Teste do componente: envia o email certo; mostra a confirmação neutra no sucesso; mostra cada erro; digitar apaga o erro; botão desligado com email inválido; campo e botão desligados enquanto o pedido não volta.

3. `/auth/reset-password` (rota nova)
- [x] `_config/reset-password-schema.ts`: `newPassword` com 6 a 16 caracteres ("A senha deve ter de 6 a 16 caracteres") e o regex da `PasswordPolicy` ("Use letra maiúscula, letra minúscula, número e símbolo"); `confirmPassword` igual a `newPassword` ("As senhas devem ser iguais", no campo `confirmPassword`). Sem campo `token`. Testes: aceita senha com símbolo fora de `@$!%*?&` (por exemplo `Abc1#x` e `Abc1-x`); recusa sem maiúscula, sem minúscula, sem número, sem símbolo, com 5 e com 17 caracteres; recusa confirmação diferente.
- [x] `_hooks/use-reset-password.ts`: `useMutation` com `resetPassword`. Teste do hook.
- [x] `_components/reset-password-content.tsx` (cliente): lê `token` de `useSearchParams`.
  - Sem token (ausente, vazio ou só espaços depois do `trim()`; a API recusa token em branco com `400` pelo `@NotBlank`, e a tela diria que a senha está errada): título "Link inválido", texto "Este link não funciona. Peça um novo link para criar a sua senha." e botão "Pedir novo link" para `/auth/forgot-password`. Sem formulário.
  - O token enviado à API é o mesmo do `trim()`, sem os espaços das pontas.
  - Com token: título "Crie uma nova senha", texto com a regra ("A senha precisa ter de 6 a 16 caracteres, com letra maiúscula, letra minúscula, número e símbolo."), campos "Nova senha" e "Confirme a nova senha" (`type='password'`, `autoComplete='new-password'`), botão "Salvar nova senha", sem botão próprio de voltar (decisão do dono na conferência). `<form noValidate>`. Digitar apaga o erro da API.
  - Durante o pedido, campos e botão "Salvar nova senha" desligados e o botão com `isLoading`: o primeiro envio gasta o token, e um segundo envio voltaria `404` e mostraria "link vencido" para uma senha já trocada.
  - Sucesso (`200`): `toast.success('Senha alterada. Entre com a nova senha.', { id: 'reset-password' })` e `router.replace('/auth/login')`, para o Voltar não abrir de novo o link já gasto.
  - `404`: "Este link venceu ou já foi usado." e um link "Pedir novo link" para `/auth/forgot-password`, dentro do aviso de erro.
  - `400`: "A API recusou a senha. Confira as regras acima." (só acontece se a regra da tela e a da API se separarem).
  - `429`: "Muitas tentativas. Aguarde antes de tentar novamente.".
  - Outro erro: "Não foi possível salvar a nova senha. Tente novamente.".
- [x] `page.tsx`: `HorizontalLayout` + `Suspense` com um `LoadingFallback` no mesmo alinhamento, como em `verification-pending/page.tsx`; `metadata` com título.
- [x] Teste do componente: manda `{ token, newPassword }` com o token da URL e sem `confirmPassword`; sem token, com `?token=` e com token só de espaços mostra "Link inválido" e não mostra campos; campos e botão desligados enquanto o pedido não volta; sucesso chama o toast e `router.replace('/auth/login')`; `404` mostra a mensagem e o link para `/auth/forgot-password`; `400`, `429` e erro genérico mostram a mensagem certa; digitar apaga o erro.

4. Login
- [x] [login-form.tsx](../../app/auth/login/_components/login-form.tsx): o botão "Resetar a senha" vira "Esqueci a senha" e leva a `/auth/forgot-password`; `loginSchema.password` com 6 a 16 caracteres, com as mensagens do cadastro; `noValidate` no `<form>`.
- [x] [login-form.test.tsx](../../app/auth/login/_components/login-form.test.tsx): o botão "Esqueci a senha" leva a `/auth/forgot-password`; senha de 6 caracteres liga o botão "Entrar"; senha de 5 e de 17 mostram erro.

5. Documentação
- [x] READMEs novos (modelo do EGM, como os vizinhos): `app/auth/forgot-password/` e as subpastas `_components`, `_config`, `_hooks`; `app/auth/reset-password/` e as subpastas `_components`, `_config`, `_hooks`.
- [x] Atualizar [app/auth/README.md](../../app/auth/README.md) (fluxo e lista de rotas), [app/_entities/account/README.md](../../app/_entities/account/README.md) (tipos e funções novos) e o README de `app/auth/login/_components` (link e regra da senha).
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): apagar as duas linhas de `app/auth/login/_components` (e o título da seção, se ficar vazia).
- [x] [CLAUDE.md](../../CLAUDE.md) e [ARCHITECTURE.md](../../ARCHITECTURE.md): rotas novas na árvore e na lista do `account`, se elas listam as rotas de `auth`.
- [x] Copiar este checklist, no fim, para `docs/designs/recuperacao-de-senha.md`.

6. Verificação
- [ ] `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/account app/auth`, `pnpm lint`, `pnpm typecheck`, `pnpm validate:architecture`.
- [ ] `pnpm build` numa cópia em `scratchpad` (nunca na pasta principal: o `pnpm dev:local` do dono divide a `.next`).
- [ ] Teste com a API local (depois das revisões, no Playwright): pedir o link para `test_user@example.com`, pegar o link no WireMock (`http://localhost:8089/__admin/requests`, trocar o host por `localhost:3000`), criar a senha nova, entrar com ela; abrir o mesmo link de novo e ver o `404`; abrir sem `token`; cada tela em 375, 768, 1024 e na largura real da janela; console sem erros.

## Fora do escopo

- Cadastro, modal de termos e verificação de email (PR 8). A regra forte de senha não entra no cadastro: a API não pede.
- Sessão pelo `/me`, interceptor do `401` no login, menu do usuário (Parte 2).
- Troca de senha com login (`PATCH /accounts/password`).
- Botão de mostrar a senha e medidor de força.
- Qualquer mudança no back-end.

## Revisão Goldfish do checklist (2026-12-06)

Dois achados `[P2]`, os dois corrigidos acima: token só de espaços tratado como ausente; formulários desligados durante o pedido.

## Revisão Goldfish do código (2026-12-06)

Quatro achados, todos corrigidos: o design ainda não estava em `docs/designs/` (copiado agora); o exemplo de formulário do `ARCHITECTURE.md` mostrava o login antigo (8 caracteres, sem `noValidate`); o aviso de "As senhas devem ser iguais" ficava velho quando a pessoa mudava "Nova senha" depois da confirmação (agora sair de "Nova senha" confere a confirmação de novo, se ela já foi tocada, com 2 testes); nome copiado `UseForgotPasswordOptions` no hook do reset.

## `/code-review high` e `/security-review` (2026-12-06)

- `/security-review`: nenhuma falha. O token só vai no corpo do `POST` para a mesma origem; o rastreador lê só `location.pathname`, `host` e `hostname`, nunca a parte `?...`.
- `/code-review high`, corrigido: depois do `200`, campos e botão voltavam a ligar até o App Router trocar de página, e um segundo envio mostraria "link vencido" para uma senha já trocada (agora ficam desligados com `isSuccess`, com teste).
- `/code-review high`, corrigido (já existia, mas atinge quase todo mundo que abre o link do email numa aba nova): o `BackButton` do `HorizontalLayout` chamava `router.back()` numa aba sem página anterior e não fazia nada. Agora vai para `/` quando `window.history.length` é 1 ([back-button.tsx](../../app/_components/ui/back-button.tsx), teste novo `back-button.test.tsx`). Vale também para `/auth/verify-email`.
- `/code-review high`, raro, no `KNOWN-ISSUES.md`: resposta que não chega depois de a API gravar a senha mostra o erro genérico.
- `/code-review high`, contestado: depois de um `404`, a pessoa ainda pode enviar de novo; a API responde `404` e a tela mostra a mesma mensagem certa.

## Codex (2026-12-06, rodada única)

- `[high]` do back-end, não do front: na `main` do `buddy-api`, `RateLimitAspect` cobra também o balde de email quando a rota não tem `emailSpel`, com o valor vazio. Então todo `POST /accounts/password/reset` (e a confirmação de email) divide um balde só, e o tráfego de uma pessoa pode dar `429` a outra. O PR #427 do `buddy-api` corrige (`emailAllowed` vira verdadeiro com email vazio). O dono disse que o #427 entra logo; o front não muda.
- `[medium]` corrigido: o regex da tela contava unidades UTF-16, e o do Java conta pontos de código. `Aa1😀x` passava na tela e a API recusava com `400`. Agora o regex tem a flag `u` (testes com emoji).
- `[medium]` raro, no `KNOWN-ISSUES.md`: sem internet, o envio fica na fila do TanStack Query e segue depois que a pessoa sai da tela.
- `[medium]` repetido: resposta perdida depois de a API gravar a senha. Já estava no `KNOWN-ISSUES.md` pelo `/code-review high`.

## `/code-review high` da correção do Codex (2026-12-06)

Os achados foram só sobre a correção da rodada anterior: pela regra do dono, a revisão virou ciclo e as rodadas pararam.

- Confirmado com Java e Node: com a flag `u`, o regex da tela e o da API dão o mesmo resultado para emoji, letras acentuadas, dígitos de outros alfabetos e quebras de linha.
- Corrigido o texto do `KNOWN-ISSUES.md`: os callbacks do hook rodam depois que a tela sai também com internet (a pessoa sai enquanto o envio não volta); sem internet, só se a conexão voltar em até 5 minutos.
- Raro, no `KNOWN-ISSUES.md`: email que passa dos limites do `@Email` do back-end recebe a mensagem genérica.
- Raro, aceito: `Aa1😀x` mostra a mensagem dos tipos de caractere, e não a do tamanho (a API também recusa); U+0085 passa na tela e a API recusa (não dá para digitar esse caractere).
- Fora do escopo: a sessão guardada no navegador não é limpa depois da troca de senha (a sessão sai do `localStorage` no PR 9).
- Contestado: o `BackButton` voltar para o webmail na mesma aba é o comportamento esperado de "voltar".

## Conferência das telas (2026-12-06)

- Tela 1 (login): aprovada.
- Tela 2 ("Esqueceu a senha?"): o dono tirou o botão "Voltar para o login", porque a seta do canto superior esquerdo já volta. Pelo mesmo motivo, o botão saiu também do formulário de nova senha. O "Ir para o login" da confirmação fica: é o próximo passo, não um "voltar".
- Tela 4: o dono pediu para tirar o ícone grande acima do título, porque o design original não usa ícones ali, e pediu o mesmo nas telas antigas. Saíram os ícones das telas novas (chave, cadeado, envelope da confirmação, aviso de "Link inválido") e de "Confirme seu email" ([verification-pending-content.tsx](../../app/auth/verification-pending/_components/verification-pending-content.tsx) e o `LoadingFallback` da página), "Email verificado!" e "Erro na verificação" ([verify-email-content.tsx](../../app/auth/verify-email/_components/verify-email-content.tsx)). A rodinha de carregamento de "Verificando seu email..." ficou. A regra entrou no `DESIGN-SYSTEM.md`. O `error.tsx` de `/auth` (tela de erro inesperado) não mudou.
- Tela 4 (erro de link vencido): o dono pediu que o erro da API não fique no meio no computador. Decisão dele: o erro segue o texto (no meio abaixo de 1024 px, à esquerda a partir de 1024 px) em todas as telas de autenticação: login, cadastro, "Confirme seu email" e as 2 telas novas. Troca a decisão do PR 6 de manter o erro no meio. A regra entrou no `DESIGN-SYSTEM.md`.
- Tela 2: o dono pediu mais espaço entre o campo e o botão. As duas telas novas usam 32 px em todas as larguras (`gap-8`, com `-mb-4` no campo com erro), por escolha do dono; o login segue com 16 px no celular. Na conferência de "Confirme seu email", o dono pediu os mesmos 32 px lá.

## Drift do EGM (2026-12-06)

Relatório em `.egm/drift-7/`. Só texto desatualizado nos documentos (design, README da raiz e 5 READMEs de pasta); tudo corrigido no mesmo PR. Nenhum problema de código.

## Riscos e testes adiados

- `[⏳ ACK]` Formato exato do `404` e do `429` no back-end publicado: conferido no código da `main`, não na API publicada. A tela decide só pelo código HTTP. Teste no Playwright com a API local (item 6).
- `[⏳ ACK]` O texto da tela pode passar de 467 px em 375 px: conferir no Playwright.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
