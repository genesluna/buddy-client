# Checklist: correções da develop (PR 6)

Branch `fix/correcoes-develop`, a partir da `develop` em `925b049`.

**Base da revisão:** commit `925b049`, árvore limpa antes da primeira edição.

Objetivo: corrigir problemas que já estavam na `develop` (menu do celular, cabeçalho, rodapé, alinhamento e texto das telas de autenticação, máscara do telefone, idade, filtro, página de adoção e validador de arquitetura). Design final em `docs/designs/ajustes-de-navegacao-e-formularios.md`.

Decisões do dono (2026-12-05 e 2026-12-06): um PR só; links sociais e "Página do abrigo" ficam em `#` e continuam no `KNOWN-ISSUES.md`; pet com menos de 1 ano mostra meses; telefone com máscara, 10 ou 11 números, só os números vão para a API; alinhamento à esquerda como no login; copy nova de "Verifique seu email" (item 5). Decisões de 2026-12-06: a caixinha dos termos continua com a borda cinza no erro (como aprovado no PR 3c; a linha sai do `KNOWN-ISSUES.md`); 0 meses mostra "Menos de 1 mês de idade"; adoção sem nome mostra "Adote um pet"; abaixo de 1024 px as telas ficam como o login (título e textos no meio), e o login não muda.

## Fatos conferidos antes

- `text-content-20` e `text-surface` já não existem em `app/` (corrigidos antes). A galeria já tem `'use client'` ([pet-details-image-gallery.tsx:1](../../app/pet/details/_components/pet-details-image-gallery.tsx)). Os três saem do escopo.
- O enum `Species` do `buddy-api` (branch `develop`, igual à `main` neste ponto) tem `CAO("Cão")`, `GATO("Gato")`, `PASSARO("Pássaro")`, `REPTIL("Réptil")`, `PEIXE("Peixe")`. O filtro manda o texto (`species: String` em `PetSearchCriteriaRequest`). `GET /v1/pets?species=Pássaro` na API publicada responde 200.
- `AccountRequest.phoneNumber` do `buddy-api`: `@Pattern("^\d+$")` e `@Size(4, 20)`. Só dígitos.
- No login ([login/page.tsx](../../app/auth/login/page.tsx), [login-form.tsx](../../app/auth/login/_components/login-form.tsx)), o `main` do [horizontal-layout.tsx](../../app/_widgets/layouts/horizontal-layout.tsx) é `items-center` abaixo de `lg` e `lg:items-start` a partir de `lg`. Então "como no login" é: título e textos no meio abaixo de 1024 px, à esquerda a partir de 1024 px. O botão "Registrar novo abrigo" (filho direto do `form`, `xl:w-72`) fica à esquerda.
- A caixinha dos termos ficou **sem** borda vermelha por decisão aprovada no PR 3c (`.docs/pr-3c.md`, "Com erro, a borda continua cinza"), mas o `KNOWN-ISSUES.md` listava isso como defeito. O dono confirmou a borda cinza em 2026-12-06.
- `/auth/login` usa o `HorizontalLayout`, sem cabeçalho: o sublinhado do `login` no `MainNav` não aparece em nenhuma tela hoje.
- Não existem testes para `hamburger-nav.tsx`, `main-nav.tsx`, `page-header.tsx` nem para `app/pet/adoption/page.tsx`.

## Tarefas

1. Menu do celular
- [x] [hamburger-nav.tsx](../../app/_widgets/page-header/hamburger-nav.tsx): trocar `w-screen` por `inset-x-0` (o painel `absolute` mede a área sem a barra de rolagem). Envolver os `<li>` num `<ul>`. `aria-label='Fechar menu'` no botão de fechar. Tirar o `aria-label` "Menu item ..." dos links. `onClick` em cada `Link` fecha o menu (`setIsOpen(false)`), inclusive o da rota atual.
- [x] Novo `hamburger-nav.test.tsx`: abre e fecha pelos botões; clicar no link da rota atual fecha o menu; os links estão dentro de uma lista; o botão de fechar tem o nome "Fechar menu"; o nome de cada link é o texto visível.

2. Cabeçalho
- [x] [page-header.tsx](../../app/_widgets/page-header/page-header.tsx): tirar `2xl:col-span-2 2xl:col-start-4` do `Link` e `2xl:mx-auto` do `Image`. O logo fica à esquerda em todas as larguras.
- [x] [main-nav.tsx](../../app/_widgets/page-header/main-nav.tsx): no ramo `login`, sublinhar quando `pathname === href`, com `border-current` (o fundo do botão é branco: `border-white` não apareceria).
- [x] Novo `main-nav.test.tsx`: o item da rota atual tem o sublinhado, inclusive `login`.

3. Rodapé
- [x] [page-footer.tsx](../../app/_widgets/page-footer/page-footer.tsx): `© {new Date().getFullYear()}. Todos os direitos reservados.`
- [x] [page-footer.test.tsx](../../app/_widgets/page-footer/page-footer.test.tsx): com `jest.useFakeTimers().setSystemTime(new Date(2031, 0, 1))`, espera "© 2031".

4. Alinhamento como no login (`items-center text-center` abaixo de `lg`, `lg:items-start lg:text-left` a partir de `lg`; botões à esquerda a partir de `lg`)
- [x] [register-form.tsx](../../app/auth/register/_components/register-form.tsx): o bloco dos botões deixa de ser `items-center justify-center` a partir de `lg` (botões de `lg:w-72` à esquerda). Título e subtítulo da [register/page.tsx](../../app/auth/register/page.tsx) já seguem o `main`; conferir.
- [x] [verify-email-content.tsx](../../app/auth/verify-email/_components/verify-email-content.tsx): os três estados (carregando, sucesso, erro) com ícone, título, texto e botão à esquerda a partir de `lg`. O mesmo no `LoadingFallback` de [verify-email/page.tsx](../../app/auth/verify-email/page.tsx).
- [x] [verification-pending-content.tsx](../../app/auth/verification-pending/_components/verification-pending-content.tsx): ícone, título, textos e os dois botões à esquerda a partir de `lg` (tirar `lg:self-center`). O mesmo no `LoadingFallback` de [verification-pending/page.tsx](../../app/auth/verification-pending/page.tsx).
- [x] As mensagens de erro da API (`<p role='alert'>`) continuam `text-center` em todas as larguras, como no login ([login-form.tsx:126](../../app/auth/login/_components/login-form.tsx)), que não muda (decisão do dono).

5. Copy nova de "Verifique seu email"
- [x] [verification-pending-content.tsx](../../app/auth/verification-pending/_components/verification-pending-content.tsx): título "Confirme seu email"; texto 1 "Enviamos um link para o seu email. Abra o link para ativar a sua conta."; texto 2 "Não chegou? Olhe a caixa de spam. Se não estiver lá, digite seu email abaixo e enviamos um novo link."; campo "Seu email" (já é); botões "Enviar novo link" (com `aria-label` igual ao texto, por causa do `Spinner`) e "Ir para o login".
- [x] [verification-pending/page.tsx](../../app/auth/verification-pending/page.tsx): o título do `LoadingFallback` vira "Confirme seu email".
- [x] [verification-pending-content.test.tsx](../../app/auth/verification-pending/_components/verification-pending-content.test.tsx): textos e nomes dos botões novos.

6. Máscara do telefone
- [x] [register-schema.ts](../../app/auth/register/_config/register-schema.ts): nova `formatPhoneNumber(value: string): string`. Se o valor, sem espaços nas pontas, começa com `+55` (preenchimento automático), tira o `55` do começo dos dígitos; nunca tira `55` sem o `+` (55 é DDD do RS). Tira tudo que não é dígito e corta em 11. Saída exata, sem separador no fim: 0 dígitos `''`; 1 a 2 `(8`, `(81`; 3 a 6 `(81) 9` até `(81) 9123`; 7 a 10 `(81) 9123-4` até `(81) 1234-5678`; 11 `(81) 91234-5678` (o hífen passa para depois do quinto dígito do número). `phoneNumber` no schema: tira o que não é dígito e exige 10 ou 11 dígitos, sem DDD começando com 0 ("Digite o telefone com DDD"); a saída do schema são só os dígitos. Fica no arquivo do schema, junto da regra que ela espelha.
- [x] [register-form.tsx](../../app/auth/register/_components/register-form.tsx): no `onChange` do telefone, `e.target.value = formatPhoneNumber(e.target.value)` antes do `phoneRegister.onChange(e)`. Placeholder "Telefone com DDD". `inputMode='numeric'` não entra (`type='tel'` já abre o teclado numérico).
- [x] [register-schema.test.ts](../../app/auth/register/_config/register-schema.test.ts): `formatPhoneNumber` com 0, 1, 2 (`(81`), 3, 6, 7, 10, 11 dígitos e com letras; `+55 81 91234-5678` dá `(81) 91234-5678`; `(55) 91234-5678` mais um dígito continua `(55) 91234-5678`. Schema aceita 10 e 11 dígitos com máscara e devolve só os dígitos; recusa 9 e 12 com "Digite o telefone com DDD". Reescrever os casos atuais de 4 e 20 dígitos e de `'1199-9999-999'` (linhas 47 a 77).
- [x] [register-form.test.tsx](../../app/auth/register/_components/register-form.test.tsx): digitar `81912345678` mostra `(81) 91234-5678`; 11 vezes `{backspace}` deixa o campo vazio; o envio manda `phoneNumber: '81912345678'`. Trocar o placeholder `'Telefone (apenas números)'` (linhas 38, 70, 158, 167) e a mensagem de 4 dígitos (linhas 66 a 77) pelos novos.

7. Idade
- [x] [model.ts](../../app/_entities/pet/model.ts): `Pet.birthDate: string | null` (no `buddy-api`, `birth_date` é `DATE` sem `NOT NULL` e `PetRequest.birthDate` não tem `@NotNull`; os 24 pets da API publicada têm data).
- [x] [utils.ts:calculateAgeFromBirthDate](../../app/_lib/utils.ts): ler `AAAA-MM-DD` (os 10 primeiros caracteres) como data local, `new Date(ano, mês - 1, dia)`. Mês completo: o dia de hoje tem de ser maior ou igual ao dia do nascimento (mesma regra do ano). Devolve `number | null` (`null` para data que falta, inválida ou impossível, como `'2020-02-31'`); hoje só `birthDateToHumanReadableAge` é usada pelas telas.
- [x] [utils.ts:birthDateToHumanReadableAge](../../app/_lib/utils.ts): com menos de 12 meses completos, mostra meses: "1 mês de idade", "N meses de idade", e "Menos de 1 mês de idade" com 0 meses. Com 1 ano, "1 ano de idade"; com 2 ou mais, "N anos de idade". O cálculo dos meses usa a mesma leitura local da data. `null`, vazio ou texto que não é data: devolve `''` (sem texto de idade). Data no futuro (o servidor confere `@PastOrPresent` com a data dele): "Menos de 1 mês de idade".
- [x] Novo `jest.global-setup.ts` com `process.env.TZ = 'America/Sao_Paulo'`, ligado em `globalSetup` no [jest.config.ts](../../jest.config.ts). Medido pelo revisor: trocar `process.env.TZ` dentro do teste não muda o fuso (o Jest dá uma cópia do `process.env`); no `globalSetup` muda. O CI roda em UTC, onde o erro antigo não aparece.
- [x] [utils.test.ts](../../app/_lib/utils.test.ts): relógio falso em 2026-12-05 12:00; `'2020-12-06'` dá 5 e `'2020-12-05'` dá 6; meses: 0, 1, 3, 11; anos: 1, 2; `null`, `''` e `'abc'` dão `''`; amanhã dá "Menos de 1 mês de idade"; 31/01 visto em 28/02 dá 0 meses; 29/02/2024 visto em 28/02/2025 dá 11 meses. Conferir que o teste do dia 06/12 falha com o `new Date(birthDate)` antigo.

8. Filtro
- [x] [filter-options.ts](../../app/pet/_config/filter-options.ts): `'Pássaro'` entre `'Gato'` e `'Réptil'` (ordem do enum da API).
- [x] Teste em [pet-list-filter.test.tsx](../../app/pet/_components/pet-list-filter.test.tsx) ou novo teste do config: a opção "Pássaro" existe.

9. Página de adoção
- [x] [adoption/page.tsx](../../app/pet/adoption/page.tsx): `searchParams` tipado como `string | string[] | undefined` em cada chave; usar o primeiro valor quando vier lista (como `pickPetFilters` em [utils.ts](../../app/_lib/utils.ts)); `name` com `trim()`. Sem `name` (ou vazio, ou só espaços), o título é "Adote um pet". `id` ausente vira `''` para o `petId: string` do formulário. Exportar `metadata` (`title: 'Buddy | Adoção'`, `description: 'Solicitação de adoção'`), no padrão de [details/page.tsx](../../app/pet/details/page.tsx).
- [x] Novo `app/pet/adoption/page.test.tsx`: sem `name`, o título não tem "undefined"; com `name` e `gender`, mantém "Adote o Rex" / "Adote a Mel"; `?name=Rex&name=Mel&gender=Macho` dá "Adote o Rex" (primeiro valor); `metadata.title` existe.

10. Pequenos
- [x] [checkbox.tsx](../../app/_components/ui/checkbox.tsx) não muda (borda cinza confirmada pelo dono). Só a linha do `Checkbox` sai do `KNOWN-ISSUES.md`.
- [x] [pet-list-card.tsx:26](../../app/pet/_components/pet-list-card.tsx): `href={`/pet/details?id=${pet.id}#`}`. Ajustar [pet-list-card.test.tsx](../../app/pet/_components/pet-list-card.test.tsx) se ele confere o `href`.
- [x] [validate-architecture.ts:validateImports](../../scripts/validate-architecture.ts): (a) camada privada (`_lib`, `_entities`, `_components`, `_hooks`, `_widgets`, `_types`, `_assets`) que importa uma rota (`feature:*`) vira erro `layer-import` (regra das camadas do `CLAUDE.md`; o ESLint não pega esse caso, ver notas do Codex); (b) arquivos `*.test.ts(x)` não passam por nenhuma regra de importação (`layer-import` e `cross-feature-import`), como o ESLint, que desliga todo o `boundaries/element-types` nos testes; as regras de nome e de lugar do teste continuam. Igual ao [eslint.config.mjs](../../eslint.config.mjs).
- [x] Prova do validador numa cópia em `scratchpad` (não na pasta principal): um arquivo em `_lib` que importa de `app/pet` reprova; um teste em `_lib` que importa de `_entities` passa; um teste numa feature que importa de outra feature passa; `pnpm validate:architecture` no repositório continua verde.

11. Documentação
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): apagar as linhas corrigidas: `page-header` (menu não fecha, `<li>` sem `<ul>`, botão sem nome, `aria-label` em inglês, `MainNav` sem sublinhado no `login`); `page-footer` ("© 2024"); `_lib` (idade em UTC, "0 ano"); `pet/_components` (link relativo, "0 ano"); `pet/_config` (sem "Pássaro"); `pet/adoption` ("Adote a undefined" e `metadata`; manter que a página não busca o pet e o nome vem da URL); `pet/details/_components` ("0 ano"); `scripts` (validador e ESLint); `_components/ui` (`Checkbox`: não é defeito, decisão do dono).
- [x] `README.md` das pastas tocadas, só onde o contrato muda: [page-header](../../app/_widgets/page-header/README.md), [page-footer](../../app/_widgets/page-footer/README.md), [_lib](../../app/_lib/README.md) (idade em meses, data local), [register/_config](../../app/auth/register/_config/README.md) (`formatPhoneNumber`, saída só com dígitos), [verification-pending/_components](../../app/auth/verification-pending/_components/README.md), [pet/_config](../../app/pet/_config/README.md), [pet/adoption](../../app/pet/adoption/README.md), [scripts](../../scripts/README.md), [verification-pending](../../app/auth/verification-pending/README.md) (título do `LoadingFallback`), [register/_components](../../app/auth/register/_components/README.md) (máscara no campo, envio só com dígitos, placeholder), [pet/details](../../app/pet/details/README.md) (link `/pet/details?id=<id>#`), [pet](../../app/pet/README.md) (lista de testes com `adoption/page.test.tsx`), [pet/_components](../../app/pet/_components/README.md) e [_entities/pet](../../app/_entities/pet/README.md) se citarem o link ou o tipo de `birthDate`.
- [x] Copiar o checklist final para `docs/designs/ajustes-de-navegacao-e-formularios.md`.

12. Verificação
- [x] `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` só nas pastas tocadas, `pnpm lint`, `pnpm typecheck`, `pnpm validate:architecture`; `pnpm build` numa cópia em `scratchpad` (o dono usa o `pnpm dev:local` na pasta principal).

## Testes empíricos adiados (Playwright, depois das revisões)

- Menu do celular aberto em 375 px: `document.documentElement.scrollWidth === clientWidth` e o painel não passa da borda direita.
- Logo à esquerda em 1908 px; nada muda em 375, 768 e 1024.
- Login, cadastro, "Erro na verificação", "Email verificado!" e "Confirme seu email" em 375, 768, 1024 e 1908 px, com erro de campo e erro da API, comparados com o login.
- Máscara no telefone: digitar, apagar e colar `+55 81 91234-5678`.
- Idade em meses no card e no detalhe (pet com `birthDate` recente na API local).
- "Pássaro" no filtro aberto.
- Console limpo em todas as telas acima.
- Cadastro: marcar a caixinha dos termos e clicar logo em "Criar conta". No Jest, o botão só liga depois que a caixinha perde o foco (`mode: 'onBlur'`), e um clique no botão desligado se perde. Conferir se, no navegador, o primeiro clique envia (o `mousedown` tira o foco da caixinha antes do `click`). Se não enviar, é problema antigo da `develop`: triagem pela regra do dono.

## Notas da execução

- O `pnpm typecheck`, o `pnpm lint`, o `pnpm validate:architecture`, a suíte inteira do Jest (38 suítes, 309 testes depois das correções do `/code-review high`; rodada inteira porque o fuso do `globalSetup` vale para todas) e o `pnpm build` numa cópia em `scratchpad` passaram.
- O teste da idade de 06/12 falha com o `new Date(birthDate)` antigo (conferido trocando a função de volta).
- Prova do validador na cópia: `_lib/bad-import.ts` importando de `app/pet` reprova com `layer-import`; testes em `_lib` importando `_entities` e uma rota, e um teste em `pet` importando `about`, só recebem o aviso `test-colocation`.
- `CLAUDE.md` (seção Testing) ganhou uma linha sobre o `jest.global-setup.ts`.
- **Diff review (Goldfish, 2026-12-06):** nenhum defeito no código; 3 achados de documentação corrigidos (exemplos do `ARCHITECTURE.md` com `birthDate`, filtro, link do card e schema do telefone; Verificação dos READMEs de `page-header` e `page-footer`).
- **`/code-review high` (2026-12-06):** 4 achados. Corrigidos: DDD começando com 0 recusado no schema (`/^[1-9]\d{9,10}$/`, hábito comum de digitar o 0 do interurbano); `aria-label='Enviar novo link'` de volta no botão (sem ele, o nome lido durante o envio vira "Carregando Enviar novo link"). Raros, no `KNOWN-ISSUES.md`: `+` digitado à mão na máscara; ícone de calendário sozinho com `birthDate` nulo; mensagem do validador que chama arquivo da raiz de rota.
- **Drift (2026-12-06, `.egm/drift-6/`):** nenhum desvio de comportamento; só documentação incompleta, corrigida no mesmo PR (design, `README.md` da raiz, `scripts`, `_components/ui`, `_lib`, `register/_components`, `verification-pending/_components`, `verify-email/_components`, `pet`, `pet/_components`, `pet/adoption`, `pet/details`). Os JSDoc falsos de `error-reporting.ts` (falavam de um serviço de erros que não existe) foram apagados. A rota que importa um arquivo da raiz de `app/` reprova no validador: raro, no `KNOWN-ISSUES.md`.
- **`/code-review high` depois da conferência das telas (2026-12-06, pedido do dono):** sobre a lista do filtro e o `error-reporting.ts`. Corrigido: os comentários do `reportError` que ainda falavam do serviço de erros que não existe. Raros, no `KNOWN-ISSUES.md`: duas opções azuis com mouse parado e teclado ao mesmo tempo; telefone de 13 dígitos colado sem `+`; menu do celular sem Esc nem toque fora (já era assim na `develop`). A revisão virou ciclo (achados só sobre as correções anteriores): as rodadas pararam.
- **Codex (2026-12-06, rodada única):** 2 achados, os dois raros, no `KNOWN-ISSUES.md`: telefone colado com ramal vira outro número; o ESLint não classifica as rotas como `features` (medido: nenhuma grafia de `_lib` importando `app/about/page` dá erro no ESLint), e o validador não resolve `../../app/...`. A premissa do item 10(a) ("camada privada importando rota é erro no ESLint") estava errada: o validador agora segue a regra documentada no `CLAUDE.md`, e o `scripts/README.md` diz que o ESLint não pega esse caso.

## Conferência das telas (Playwright, 2026-12-06)

- O dono aprovou as 6 telas: cabeçalho e menu do celular; cadastro (máscara, primeiro clique em "Criar conta" logo depois da caixinha envia, porque o `mousedown` tira o foco antes do `click`); "Erro na verificação" e "Email verificado!"; "Confirme seu email"; adoção sem nome; filtro e idade em meses.
- No celular, o dono testou subir a mensagem das telas de verificação e pediu para voltar ao meio da altura, como antes. Nada mudou nesse ponto.
- **Lista do filtro (pedido do dono na conferência):** a opção sob o mouse ou o teclado fica com fundo `brand-600` e texto e ✓ brancos (contraste 4,0 para 1), sem verde. Antes era `brand-400` com texto escuro (decisão do PR 3c, revista pelo dono). [select.tsx:SelectItem] tem `hover:` além de `data-highlighted:`: na janela do Playwright no WSL, o Radix não marcava `data-highlighted` com o mouse real do dono (só com as setas), e o `:hover` do CSS funciona com qualquer ponteiro. `DESIGN-SYSTEM.md` atualizado.

## Riscos aceitos

- O ano do rodapé é lido quando a página é gerada. Nas páginas estáticas, ele só muda no próximo build depois de 1º de janeiro. Os deploys são frequentes; um componente de cliente só para isso não compensa.
- A máscara reescreve o valor no `onChange`: editar no meio do número pode mandar o cursor para o fim. Quem digita do começo ao fim não vê isso.
- **Spec review (Goldfish, 2026-12-06):** 11 achados, todos aceitos e já neste checklist (fuso no `globalSetup`, `+55` só com o `+`, saídas exatas da máscara, `birthDate` nulo ou no futuro, testes antigos a reescrever, listas no `searchParams`, READMEs, erro da API como no login, validador igual ao ESLint também nos testes entre features, motivo do arquivo do schema, ano do rodapé com relógio falso).
- O título da adoção continua vindo da URL sem conferir o pet (fora do escopo; segue no `KNOWN-ISSUES.md`). O React escapa o texto.

## Fora do escopo

Rastreador (`public/scripts`); formulários de contato e de adoção que não enviam; senha mínima e `noValidate` do login (PR 7); mensagens de erro do cadastro e da verificação (PR 8); sessão e `localStorage` (Parte 2); links sociais e "Página do abrigo" (ficam em `#`); os outros itens raros do `KNOWN-ISSUES.md`.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
