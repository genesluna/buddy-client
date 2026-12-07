# Checklist: console limpo (PR 4c)

> Atualização do PR 8: o rastreador foi desligado em todo ambiente, e o `app/layout.tsx` não lê mais o `VERCEL_ENV`. O que este design diz sobre carregar o rastreador só em produção não vale mais; ver [cadastro-e-termos-de-uso.md](./cadastro-e-termos-de-uso.md).

Branch `fix/console-limpo`, a partir da `develop` em `1e2c3bd`.

**Base da revisão:** commit `1e2c3bd`, árvore limpa antes da primeira edição.

Objetivo: nenhum erro ou aviso no console do navegador nas telas do app, venha de onde vier (regra do dono). Design final em `docs/designs/console-sem-erros.md`.

## Medido antes (2026-12-05, `pnpm dev:local`, API local, Chromium)

- Home, detalhe e login, em 1908 e 375 px: o rastreador gera 2 erros (CORS do `POST https://tracker.propresto.app/log-visit` e `net::ERR_FAILED`) e 1 aviso (`[Tracker] Erro ao enviar log`) em toda página.
- Detalhe do pet: 3 erros por pet, porque todo abrigo da API local tem `shelterResponseCompact.avatar: null` (24 de 24 pets): `An empty string ("") was passed to the src attribute` e 2 vezes `Image is missing required "src" property`.
- Nenhum aviso de preload apareceu em 10 s de espera (home, detalhe e login, nas duas larguras). O HTML da home pré-carrega `logo_round.svg` (cabeçalho) e `logo_hor.svg` (rodapé).

## Tarefas

- [x] Medição antes do código (revisão do checklist, achados 1 e 2):
  - Build de produção numa cópia em `scratchpad` (`pnpm build && pnpm start`), home, detalhe e login em 375, 768, 1024 e 1908 px: procurar o aviso de preload dos logos. Se aparecer, a correção da causa medida entra neste checklist antes das revisões. O "Failed to load resource" de `/_vercel/speed-insights/script.js` no `pnpm start` local fica fora: esse caminho só existe na Vercel.
  - No `pnpm dev:local`, sem o `priority` do card, home em 375 e 1908 px: procurar o aviso de LCP do `next/image`. Se aparecer, `PetListCard` ganha a prop `priority` e `PetsList` passa `true` só para os cards da primeira linha da primeira página (`index < pageLimit / 2`, ajustado no `/code-review high`), com teste em `pets-list.test.tsx`.
- [x] [app/layout.tsx](../../app/layout.tsx): renderizar o `<Script id="tracker-collector">` só quando `process.env.VERCEL_ENV === 'production'`. `layout.tsx` é Server Component, então a variável sem `NEXT_PUBLIC_` é lida no servidor e não vai para o bundle. Local e preview ficam sem o script e sem os 3 avisos dele.
- [x] [app/_widgets/page-footer/page-footer.tsx](../../app/_widgets/page-footer/page-footer.tsx): tirar o `priority` do logo do rodapé (fica abaixo da dobra). Resolve a linha do rodapé no `KNOWN-ISSUES.md`.
- [x] [app/pet/_components/pet-list-card.tsx](../../app/pet/_components/pet-list-card.tsx): tirar o `priority` da foto do card. Resolve a linha do card no `KNOWN-ISSUES.md`. Ver o risco do aviso de LCP abaixo.
- [x] [app/_widgets/page-header/page-header.tsx](../../app/_widgets/page-header/page-header.tsx): sem mudança, porque o aviso de preload não apareceu na medição. Só muda se a varredura final no Playwright (todas as telas, 4 larguras) mostrar o aviso; aí corrigir a causa medida e registrar aqui.
- [x] [app/_entities/shelter/model.ts](../../app/_entities/shelter/model.ts): `avatar: string | null`, que é o que a API manda. Assim o TypeScript obriga o card a tratar o vazio.
- [x] [app/pet/details/_components/pet-details-shelter-card.tsx](../../app/pet/details/_components/pet-details-shelter-card.tsx): sem `avatar` (`null` ou `''`), não renderizar o `Image`. No lugar, um círculo discreto (80 px abaixo de 1280 px e 64 px a partir de 1280 px, sem a margem negativa da foto; tamanhos definidos na conferência das telas), fundo e ícone do Phosphor com os tokens de `styles/globals.css`, decorativo (`aria-hidden`), porque o nome do abrigo já está ao lado. Com `avatar`, fica como hoje.
- [x] [app/pet/details/_components/pet-details.tsx](../../app/pet/details/_components/pet-details.tsx): no ramo `isError && data === undefined`, tirar o `console.error`, o `return null` e o `// TODO`. Mostrar o mesmo bloco da lista em [pets-list.tsx](../../app/pet/_components/pets-list.tsx) (😿, "Algo não saiu como esperado." e `Button variant='outline'` "Tentar novamente" que chama `refetch()`). O 404 (`data === null`) e o skeleton ficam como estão.
- [x] Testes:
  - [pet-details.test.tsx](../../app/pet/details/_components/pet-details.test.tsx): API com `500` mostra a mensagem e o botão, e o componente não chama `console.error` com `'Pet data Error:'`; clicar em "Tentar novamente" com a API voltando `200` mostra o pet.
  - Novo `pet-details-shelter-card.test.tsx`: `avatar: null` e `avatar: ''` não renderizam `img` e mostram o nome do abrigo; com `avatar`, renderiza o `img` com o `src`.
  - Novo `page-footer.test.tsx`: o logo do rodapé tem `loading="lazy"` (o jsdom não grava o `fetchpriority`; ver abaixo).
  - [pets-list.test.tsx](../../app/pet/_components/pets-list.test.tsx): a foto do card tem `loading="lazy"`.
  - Rodar `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` só nas pastas tocadas, mais `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture` e `pnpm build` (numa cópia em `scratchpad`, porque o `pnpm dev:local` do dono usa a `.next`).
- [x] Rastreador, prova sem deploy: na cópia em `scratchpad`, `pnpm build` sem `VERCEL_ENV` não tem `tracker-collector` no HTML de `/`; com `VERCEL_ENV=production pnpm build`, tem.
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): apagar as 3 linhas resolvidas (`priority` do rodapé, `priority` dos cards, `console.error` do detalhe).
- [x] READMEs: [app/README.md](../../app/README.md) (rastreador só em produção, linhas 9 e 36), [app/pet/details/_components/README.md](../../app/pet/details/_components/README.md) (erro com mensagem e "Tentar novamente"; abrigo sem foto com placeholder; testes), [app/_entities/shelter/README.md](../../app/_entities/shelter/README.md) (`avatar` pode ser `null`), e os de `app/_widgets/page-footer` e `app/pet/_components` se citarem o `priority`.
- [x] Outros docs que dizem que toda página carrega o rastreador (revisão do checklist, achado 3): [README.md](../../README.md) (linha 139) e [public/scripts/README.md](../../public/scripts/README.md) (linhas 5 e 12). `VERCEL_ENV` em "Environment Variables" do [CLAUDE.md](../../CLAUDE.md) e em "Variáveis de Ambiente" do [README.md](../../README.md): a Vercel define a variável; não pôr no `.env.local`.
- [x] Varredura final no Playwright (depois das revisões), no `pnpm dev:local` e no `pnpm start` da cópia: home, detalhe, about, contato, login, cadastro, verificação e a página 404, em 375, 768, 1024 e 1908 px, com o menu do celular aberto. Console sem erro nem aviso, fora o "Failed to load resource: 404" da página 404 e o do Speed Insights no `pnpm start` local.

## Resultado da medição antes do código

- Build de produção (`pnpm start`), home, detalhe, login e about nas 4 larguras: nenhum aviso de preload. Só sobram os erros do rastreador e o 404 do Speed Insights (fora da Vercel). O cabeçalho fica sem mudança.
- `pnpm dev:local` sem o `priority` do card: o aviso de LCP apareceu nas 4 larguras (foto do primeiro card; em 1024 e 1908, também a de outro card da primeira página). Por isso, `PetListCard` ganhou a prop `priority`, e `PetsList` passa `true` só na primeira página (depois, só na primeira linha dela: ver `/code-review high`).
- Prova do rastreador: build sem `VERCEL_ENV` não tem `tracker-collector` em `/` nem em `/about`. Build e servidor com `VERCEL_ENV=production` têm nos dois. As páginas estáticas (`/about`) leem a variável no build, e as dinâmicas (`/`) no servidor, a cada pedido. A Vercel define a variável nos dois momentos.
- Conferência depois do código (`pnpm dev:local`; home, detalhe, login, about e contato; 4 larguras): 18 de 20 páginas limpas. Em 375 px, login e about deram 1 vez o aviso `logo_round.svg was preloaded using link preload but not used within a few seconds`. Foi a primeira visita a essas páginas depois das edições, com o `next dev` compilando. Não voltou em 18 visitas seguidas (8 em contexto novo, com recarga e aba nova, e 10 na mesma ordem da conferência), nem no build de produção. Sem mudança no logo; a varredura final confere de novo.
- No jsdom, o `next/image` com `priority` não grava o atributo `fetchpriority`. Os testes conferem o `loading="lazy"`, que some com `priority`.

## Revisão do código (Goldfish)

- Rodada 1: 3 achados P2, todos de docs, corrigidos: exemplo de `pet-list-card.tsx` no `ARCHITECTURE.md` com a prop `priority`; `public/README.md` com o rastreador só em produção; este design copiado para `docs/designs/console-sem-erros.md`. O código bateu com todas as tarefas, e cada teste novo falha se a correção for desfeita.

## `/code-review high`

- Rodada 1, 6 achados. Corrigidos: `priority` só na primeira linha da primeira página (`index < pageLimit / 2`), porque no celular 3 das 4 fotos pré-carregadas ficavam fora da tela (medido de novo em 375, 768, 1024, 1280, 1536 e 1908 px: sem aviso de LCP); `VERCEL_ENV` comentado no `.env.example` (regra do `CLAUDE.md`); `jest.restoreAllMocks()` no `afterEach` de `pet-details.test.tsx`. Para o `KNOWN-ISSUES.md` (raro: erro da API com leitor de tela): a mensagem de erro do detalhe sem `role='alert'`. Descartados: avatar de abrigo fora do Cloudinary ou só com espaços (a API manda URL do Cloudinary ou `null`; foto quebrada é o PR 5); preview promovido a produção sem build novo deixaria as páginas estáticas sem o rastreador (o deploy de produção é o push na `main`, que faz build com `VERCEL_ENV=production`).

## Codex (rodada única)

- 3 achados e 1 sugestão. Corrigido: o exemplo de `Shelter` no `ARCHITECTURE.md` com `avatar: string | null`. Para o `KNOWN-ISSUES.md` (raro): a pré-carga não acompanha uma mudança de largura da janela depois de montar. Descartados, com medição: (1) "no celular, a foto da segunda linha recebe `priority`": em 375x812, a foto do segundo card vai de 630 a 830 px, então aparece na tela e a pré-carga está certa; (2) o aviso de preload do logo com o `next dev` compilando: forçado de novo (`touch` nos arquivos da rota, contexto novo do navegador, 375 px, 7 s de espera) em login e about, sem aviso; segue na varredura final; (3) "o navegador escreve `Failed to load resource: 500`": testado no Playwright (API com 500, depois 200 no clique): a tela mostra "Tentar novamente", o clique traz o pet de volta e o console fica limpo depois. Os 4 avisos de 500 (pedido mais 3 tentativas do TanStack Query) são do próprio navegador, como o "404" que o dono deixou de fora.

## `/code-review high` das correções do Codex

- As correções passaram; os 4 achados são sobre o resto do PR, então as rodadas param aqui (regra do ciclo). Para o `KNOWN-ISSUES.md` (raro): pet sem foto própria (`Pet.avatar` nulo) daria erro no console; hoje os 24 pets têm foto, e a imagem padrão é do PR 5. Descartados: mandar o erro do detalhe para o `reportError` (em desenvolvimento ele escreve no console, e em produção não manda nada); uma foto a mais pré-carregada em celulares baixos, como 360x640 (custo pequeno; acertar pede ler as colunas da grade no JavaScript); o preview fica sem o bloqueio "403" do rastreador (consequência da decisão do dono de ligar o rastreador só em produção).

## Conferência das telas com o dono (Playwright)

- Aprovadas, uma por vez: detalhe com abrigo sem foto (1908, 1024, 768 e 375 px), erro no detalhe (1908 e 375 px) e home (1908 e 375 px, com o menu do celular).
- Mudanças pedidas pelo dono: o círculo do abrigo caiu de 112 px para 64 px (ícone de 28 px), por estar desproporcional; abaixo de 1280 px, onde o card ocupa a largura toda, ele ficou com 80 px (ícone de 32 px). O link "Página do abrigo" passou de 20 px para 44 px de altura no toque (`py-3` com `-mt-1 -mb-3`); medido em 375, 1024 e 1908 px, o texto e a altura do card ficaram iguais.

## Varredura final

- Build de produção (`pnpm start`), 10 telas (home, detalhe, adoção, about, contato, login, cadastro, verificação com link inválido, verificação pendente e 404) em 375, 768, 1024 e 1908 px, com o menu do celular aberto: sem erro nem aviso do app. Sobram só avisos do navegador para pedidos que falham de verdade: o 404 da página que não existe e o 400 do link de verificação inválido (mesmo tipo do 500 aceito pelo dono), além do Speed Insights local.
- `pnpm dev:local`: as mesmas 40 páginas. Duas diferenças, as duas fora do código: (1) a 404 do servidor do dono ainda carregava o rastreador, mas um `next dev` novo com o mesmo código (porta 3002) não carrega: o servidor da porta 3000 guardou uma versão velha da 404 e precisa ser reiniciado; (2) o aviso de preload do logo apareceu 1 vez (login, 1024 px). Ele foi para o `KNOWN-ISSUES.md` (raro, só no `next dev`, nunca no build de produção).

## Drift do EGM

- `/egm:egm-drift-report` (relatório em `.egm/drift-4c/2026-12-05_DRIFT_REPORT.md`): 5 achados, todos de texto velho, corrigidos. Neste design: o tamanho do círculo do abrigo, o teste do rodapé sem `fetchpriority` e a pré-carga só na primeira linha. No README de `app/pet/details/_components`: o skeleton do abrigo reserva 112 px, maior que o círculo sem foto. No README de `public/scripts`: a verificação pedia `pnpm dev`, que não carrega mais o script.

## Riscos e testes adiados

- `[⏳ ACK]` `VERCEL_ENV` na Vercel. A documentação da Vercel diz que a variável existe no build e no runtime, com `production`, `preview` ou `development`. Teste: no preview do PR, o HTML não tem `tracker-collector`. Depois do próximo deploy na `main`, o HTML de produção tem.
- O erro de CORS do rastreador continua em produção até o dev do back-end liberar o endereço de produção em `tracker.propresto.app`. Decisão do dono (2026-12-05): não pedir agora, porque o bloqueio "403" do script ainda não foi combinado.

## Fora do escopo (combinado com o dono)

- O aviso "Failed to load resource: 404" das páginas 404 (vem do navegador). Pelo mesmo motivo, o "Failed to load resource: 500" que o navegador escreve quando a API falha de verdade. Exceção aceita pelo dono em 2026-12-05.
- Os erros do próprio `tracker-collector.js` (bloqueador de anúncio, `localStorage`, cópias do bloqueio): o script é do dev do back-end.
- Imagem padrão para foto de pet quebrada e o `alt` em inglês (PR 5).
- O link "Página do abrigo" em `#` (PR 6).

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
