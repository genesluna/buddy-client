# Checklist: foto quebrada (PR 5)

Branch `fix/foto-quebrada`, a partir da `develop` em `d1d504c`.

**Base da revisão:** commit `d1d504c`, árvore limpa antes da primeira edição.

Objetivo: nenhuma foto de pet ou de abrigo quebra a tela ou põe erro no console quando falta, quando o link não é do Cloudinary ou quando o arquivo não carrega. Design final em `docs/designs/foto-padrao-dos-pets.md`.

Decisões do dono (2026-12-05): a imagem padrão do pet é [app/_assets/noimg.webp](../../app/_assets/noimg.webp); o abrigo continua com o círculo e o ícone `HouseLine` do PR 4c; os hosts aceitos não mudam (nada de `hostname: '**'`), e o `next.config.mjs` passa a ler a lista de [app/_lib/image-hosts.json](../../app/_lib/image-hosts.json) (decisão de 2026-12-05, ver "Lista única de hosts"); fica na API v1.

## Fatos conferidos antes

- `next/image` com um host fora de `images.remotePatterns` ([next.config.mjs](../../next.config.mjs)) lança erro no `next dev` e, no build, gera um `/_next/image` que responde 400. Por isso a regra de "link válido" usa a mesma lista do `next.config.mjs`, em [app/_lib/image-hosts.json](../../app/_lib/image-hosts.json): hoje só `https://res.cloudinary.com`.
- O `next/image` 15.5.29 repete o `src` depois da hidratação quando há `onError` ([node_modules/next/dist/client/image-component.js:141-147](../../node_modules/next/dist/client/image-component.js)). Um erro de carga antes da hidratação não se perde.
- A API (`buddy-api`, branch `develop`) manda `avatar` como `String` sem `@NotBlank` e `PetImageResponse(String imageUrl)`. Os dois podem vir `null`.
- Os três lugares que mostram foto: [pet-list-card.tsx](../../app/pet/_components/pet-list-card.tsx), [pet-details-image-gallery.tsx](../../app/pet/details/_components/pet-details-image-gallery.tsx) e [pet-details-shelter-card.tsx](../../app/pet/details/_components/pet-details-shelter-card.tsx). Nenhum outro arquivo usa `avatar` ou `imageUrl` fora dos testes.

## Tarefas

- [x] [app/_lib/utils.ts](../../app/_lib/utils.ts): nova `isValidImageUrl(url: string | null | undefined): url is string`. Verdadeiro só quando `new URL(url)` dá (o `new URL` já ignora espaços nas pontas) `protocol === 'https:'` e o `hostname` está em `image-hosts.json`. Falso para `null`, `undefined`, `''`, só espaços, texto que não é URL, `http:`, outro host, `//res.cloudinary.com/...` e texto que o `encodeURIComponent` recusa (ajustado no Codex: o loader do `next/image` usa essa função). Vem do `isValidImageUrl` do [genesluna/buddy-client#142](https://github.com/genesluna/buddy-client/pull/142) (`app/_lib/utils.ts` do PR), apertado para o host da lista. Caminho local (`/foo.png`) fica de fora: nenhum dado da API manda caminho local.
- [x] [app/_entities/pet/model.ts](../../app/_entities/pet/model.ts): `avatar: string | null` e `PetImage.imageUrl: string | null`, que é o que a API pode mandar. Assim o TypeScript obriga os componentes a tratar o vazio.
- [x] [app/pet/_components/pet-list-card.tsx](../../app/pet/_components/pet-list-card.tsx): `'use client'` e um estado `failedSrc` (a URL que falhou, não um booleano: uma nova consulta pode trazer outro `avatar` para o mesmo card, que tem `key={pet.id}`). `src` é `pet.avatar` quando `isValidImageUrl(pet.avatar) && pet.avatar !== failedSrc`; senão, `noImg`. `onError` grava a URL. `alt` passa de `'pet photo'` para `` `Foto de ${pet.name}` ``. A `noImg` vai com `unoptimized` (ajustado no Codex). O resto (classes, `sizes`, `priority`) não muda.
- [x] [app/pet/details/_components/pet-details-image-gallery.tsx](../../app/pet/details/_components/pet-details-image-gallery.tsx):
  - `'use client'` no topo.
  - Lista das 4 miniaturas: `pet.avatar` e as 3 primeiras `pet.images[i].imageUrl` (as que faltam contam como vazias, como hoje).
  - Estado `failed` (um `Set` de URLs que deram `onError`). Uma URL é "boa" quando `isValidImageUrl(url) && !failed.has(url)`. A mesma URL pode aparecer no `avatar` e numa `images[i]`: um erro tira as duas. As `key` das miniaturas são a posição (0 a 3), nunca a URL (URL repetida daria aviso de `key` duplicada no console).
  - Um só `handleError` estável (`useCallback`) que lê a URL de um atributo `data-url` do `img`. Um `onError` novo a cada render faz o `next/image` reatribuir o `src` de toda foto a cada clique (`image-component.js:141-168`).
  - Foto grande: a URL escolhida, se ela ainda está entre as miniaturas e é boa (ajustado no Codex); senão, a primeira miniatura boa; sem nenhuma, `noImg`, com `unoptimized` (ajustado no `/code-review high` e no Codex: antes ficava `noImg` com outras fotos boas). `onError` marca a URL. A miniatura da foto grande tem `aria-pressed`. `alt` passa a `` `Foto de ${pet.name}` ``.
  - Miniatura com URL boa: um `<button type='button'>` com `aria-label` `` `Mostrar foto ${n} de ${pet.name}` `` (n de 1 a 4), que leva as classes de tamanho, canto e hover de hoje, mais `cursor-pointer` (o preflight do Tailwind 4 dá `cursor: default` ao botão) e um anel de foco com token do `globals.css`; dentro, o `Image` com `alt=''`, `size-full object-cover` e o mesmo canto (senão o tamanho de 150x150 manda no layout), `data-url` e o `handleError`. O clique põe a URL na foto grande. Assim a troca funciona com Tab e Enter/Espaço, e a função `handleImgChange`, que lia o `alt`, sai.
  - Miniatura sem URL boa: só o `Image` de `noImg`, com `alt=''`, `unoptimized`, `priority={!mainUrl}` (ver "Resultado dos testes empíricos"), as mesmas classes de tamanho e canto, sem botão (fora do Tab, como hoje fora do clique).
  - O layout (tamanhos por largura, `2xl` em coluna) fica igual: conferir com fotos de antes e depois.
- [x] [app/pet/details/_components/pet-details-shelter-card.tsx](../../app/pet/details/_components/pet-details-shelter-card.tsx): estado `failedSrc`, como no card. Mostra o `Image` só quando `isValidImageUrl(avatar) && avatar !== failedSrc`; `onError` grava a URL. Senão, o círculo com `HouseLine` que já existe. Antes, `''` e `null` já caíam no círculo; agora também link fora do Cloudinary e foto que não carrega.
- [x] Testes (os novos falham se a correção for desfeita). No Jest, o `next/jest` troca todo `.webp` por `{ src: '/img.jpg' }`: a foto padrão aparece como `src` que contém `img.jpg` e não contém a URL de fora. Os testes conferem assim, nunca pelo texto `noimg`.
  - [app/_lib/utils.test.ts](../../app/_lib/utils.test.ts): `isValidImageUrl` com os casos verdadeiros e falsos da primeira tarefa.
  - [app/pet/_components/pets-list.test.tsx](../../app/pet/_components/pets-list.test.tsx) (ou um novo `pet-list-card.test.tsx`): `avatar: null` e host fora do Cloudinary mostram a foto padrão; `fireEvent.error` na foto troca para a foto padrão; depois do erro, `rerender` com outro `avatar` válido mostra o novo; o `alt` é `Foto de <nome>`.
  - Novo `app/pet/details/_components/pet-details-image-gallery.test.tsx`: miniaturas boas são botões com nome `Mostrar foto N de <nome>`; clicar e apertar Enter numa miniatura troca a foto grande; miniatura vazia não é botão; `fireEvent.error` na foto grande mostra `noimg`; `fireEvent.error` numa miniatura tira o botão dela; `avatar` igual a `images[0]`: um erro tira os dois botões; `avatar: null` não quebra.
  - [app/pet/details/_components/pet-details-shelter-card.test.tsx](../../app/pet/details/_components/pet-details-shelter-card.test.tsx): host fora do Cloudinary não renderiza `img` (fica o círculo); `fireEvent.error` na foto tira o `img`; depois do erro, `rerender` com outro avatar válido mostra a foto.
  - Rodar `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` só em `app/_lib` e `app/pet`, mais `pnpm typecheck`, `pnpm lint`, `pnpm validate:architecture` e `pnpm build` (numa cópia em `scratchpad`, porque o `pnpm dev:local` do dono usa a `.next`).
- [x] [KNOWN-ISSUES.md](../../KNOWN-ISSUES.md): apagar as 4 linhas resolvidas: `Pet.avatar` tipado como `string`, `alt` `'pet photo'`, galeria com `useState` sem `'use client'` e miniaturas sem teclado.
- [x] READMEs: [app/_lib/README.md](../../app/_lib/README.md) (nova `isValidImageUrl` e a lista única de hosts); [app/_entities/pet/README.md](../../app/_entities/pet/README.md) (`avatar` e `imageUrl` podem ser `null`); [app/pet/_components/README.md](../../app/pet/_components/README.md) (foto padrão do card); [app/pet/details/_components/README.md](../../app/pet/details/_components/README.md) (`PetDetailsImgageGallery`, `PetDetailsShelterCard` e as invariantes da galeria: miniaturas como botões, troca pelo clique e não mais pelo `alt`, foto padrão na galeria, abrigo com link ruim ou foto que não carrega). [ARCHITECTURE.md](../../ARCHITECTURE.md) mostra `pet-list-card.tsx` e o `Pet` como exemplo: atualizados com o código novo.
- [x] Design final: copiar este checklist para `docs/designs/foto-padrao-dos-pets.md` no fim (links ajustados para `../../`).

## Resultado do código

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_lib app/pet`: 11 suítes, 84 testes (89 depois dos testes pedidos pelo Codex), todos passam. `pnpm typecheck`, `pnpm lint` e `pnpm validate:architecture` sem erro. `pnpm build` passa na cópia em `scratchpad`.

## Revisão do código (Goldfish)

- Rodada 1: 2 achados P3, corrigidos: `onError` estável (`useCallback`) também no card do pet e no card do abrigo (um `onError` novo a cada render fazia o `next/image` reatribuir o `src` de cada foto da lista a cada rolagem); o `alt` em inglês do abrigo não estava no `KNOWN-ISSUES.md`, e agora está.

## `/code-review high`

- Rodada 1, nenhum defeito grave, 5 pontos pequenos. Corrigidos: foto grande vai para a primeira foto boa quando o avatar falta ou falha; `aria-pressed` na miniatura da foto grande; `.trim()` tirado (o `new URL` já ignora espaços nas pontas, e o Next também); linha em branco e invariantes de estado interno tirados dos READMEs. Para o `KNOWN-ISSUES.md` (raro: pet sem avatar): números das miniaturas pela posição. Descartados: `onError` atrasado da URL antiga marcando a nova (trocar o `src` cancela o pedido antigo); `alt` em inglês do abrigo (já no `KNOWN-ISSUES.md`).

## Codex (rodada única)

- 4 achados. Corrigidos: URL com caractere UTF-16 quebrado (passa no `new URL`, mas o loader do `next/image` usa `encodeURIComponent`, que lança erro antes do `onError`: derrubaria a lista inteira) agora é recusada pela `isValidImageUrl`; a foto escolhida sai da foto grande quando uma nova busca tira essa foto do pet; a `noimg.webp` vai sem o otimizador (`unoptimized`), porque se `/_next/image` falhar (por exemplo, cota da Vercel) a foto padrão falharia junto, para todos os visitantes. Testes novos: host de fora na galeria, foto escolhida que some, foto padrão fora do `/_next/image`, caractere quebrado. Para o `KNOWN-ISSUES.md` (raro: só pelo teclado): miniatura focada que falha joga o foco no `body`.

## `/code-review high` das correções do Codex

- Nenhum defeito no código. Corrigido: este design, que ainda dizia que a foto escolhida ficava na foto grande quando o `pet` mudava. Para o `KNOWN-ISSUES.md` (raros): URL repetida marca duas miniaturas como escolhidas; uma queda curta da internet deixa a foto padrão até recarregar a página (antes do PR, ficava o ícone de imagem quebrada); a foto padrão é anunciada como "Foto de <nome>". Descartado: uma falha só no tamanho grande tira a foto de toda a galeria (é a regra do design: um erro tira a URL de todos os lugares). As rodadas param aqui (os achados eram só sobre as correções da rodada anterior).

## Drift do EGM (`.egm/drift-5/`)

- Nenhum defeito no código. Corrigidos só textos: número de testes, linhas citadas, tarefas que não falavam do `encodeURIComponent`, do `unoptimized` e do `priority` das miniaturas vazias, o teste do abrigo, o link do #142, a `image-hosts.json` na interface de `app/_lib`, âncora do `PetImage`, `alt` e `unoptimized` da foto grande no README da galeria, a foto do abrigo e a foto padrão no `README.md`, e "até recarregar a página" no `KNOWN-ISSUES.md` (a falha some também ao sair da tela e voltar).

## Testes empíricos marcados (depois das revisões, no Playwright, `pnpm dev:local` e API local)

- Com `page.route('**/backend/pets**')` mudando a resposta: pet com `avatar: null`; pet com `avatar` de outro host (`https://example.com/a.jpg`); pet com `avatar` do Cloudinary que dá 404; pet com `images` vazias e com `imageUrl: null`; abrigo com avatar de outro host e com 404. Em cada caso: home e detalhe sem erro de `next/image` no console e com a `noimg.webp` (pet) ou o círculo (abrigo) no lugar. O aviso `Failed to load resource: 404` do arquivo que não existe é a exceção que o dono já aceitou no PR 4c.
- Galeria pelo teclado: Tab chega às miniaturas boas, com anel de foco visível; Enter e Espaço trocam a foto grande; miniatura vazia não recebe foco.
- Fotos de antes (da `develop`) e depois do card, do detalhe e do abrigo em 375, 768, 1024 e 1908 px, com os pets reais: o layout não muda.

## Revisão do checklist (Goldfish)

- Rodada 1: "LGTM" sem citar tarefas, porque o texto do checklist não foi no pedido. Descartada.
- Rodada 2: 3 achados P2 e 2 P3, todos aplicados acima (como testar a foto padrão no Jest, URL que falhou em vez de booleano, URL repetida e `key` por posição, `onError` estável, `cursor-pointer` e tamanho da foto dentro do botão).

## Lista única de hosts (decisão do dono, 2026-12-05, na conferência das telas)

O dono avisou que o Cloudinary é só uma configuração de desenvolvimento: as fotos vão para outro lugar no futuro. Com o host escrito em dois lugares, quem trocar só um faria todas as fotos virarem a foto padrão sem erro (ou o `next/image` quebrar). O dono escolheu uma lista só.

- [x] Novo [app/_lib/image-hosts.json](../../app/_lib/image-hosts.json) com `["res.cloudinary.com"]`.
- [x] [next.config.mjs](../../next.config.mjs) importa a lista (`with { type: 'json' }`) e monta o `images.remotePatterns` com `protocol: 'https'` para cada host. Os hosts aceitos não mudam.
- [x] [app/_lib/utils.ts](../../app/_lib/utils.ts): `isValidImageUrl` usa `imageHosts.includes(parsed.hostname)`; sai o comentário que pedia para manter os dois iguais.
- [x] No README de `app/_lib`: cada item da lista é um nome de host exato, em minúsculas, sem `*` (a `isValidImageUrl` compara o texto exato, e o `new URL` passa o host para minúsculas); depois de mudar a lista, reiniciar o `pnpm dev` (o `next dev` não relê o `next.config.mjs` quando só o JSON muda). Achados do `/code-review high` desta mudança.
- [x] Docs: [app/_lib/README.md](../../app/_lib/README.md), [README.md](../../README.md) (seção do `next/image`), árvore de pastas do [CLAUDE.md](../../CLAUDE.md) e do [ARCHITECTURE.md](../../ARCHITECTURE.md).

## Resultado dos testes empíricos (Playwright, `pnpm dev:local`, API local)

- Fotos de antes (da `develop`) e depois, home e detalhe em 375, 768, 1024 e 1908 px: as 8 iguais byte a byte, console limpo.
- Home com `avatar` nulo, de outro host e do Cloudinary com 404: os 3 cards mostram a `noimg.webp` direto de `/_next/static` (sem o otimizador), sem erro do `next/image`.
- Detalhe com `avatar` nulo, fotos de outro host, com 404 e nula, e abrigo de outro host: foto grande com a `noimg.webp`, nenhuma miniatura como botão, abrigo com o círculo. Detalhe com `avatar` 404 e abrigo 404: a foto grande vai para a primeira foto boa, que fica com `aria-pressed='true'`; abrigo com o círculo. Detalhe com `images` vazio: só a miniatura do avatar é botão.
- Console: só os `Failed to load resource: 404` das fotos que não existem (exceção aceita pelo dono no PR 4c). Apareceu também um aviso de LCP do `next dev` com a foto grande na `noimg.webp`: o `next dev` guarda o `priority` de cada imagem pelo `src`, e as miniaturas vazias (mesmo `src`, sem `priority`) apagavam o da foto grande. Corrigido: as miniaturas vazias têm `priority` só quando a foto grande também é a foto padrão. Medido de novo: sem o aviso.
- Depois de reiniciar o `pnpm dev:local` (com a `.next` limpa), a primeira visita à home com 3 fotos quebradas deu 1 vez o aviso de LCP do `next dev` na foto de um card da segunda linha, com o servidor ainda compilando. Não voltou em 6 visitas seguidas, como o aviso de preload do PR 4c.
- Teclado: Tab chega às miniaturas, Enter e Espaço trocam a foto grande, anel de foco igual ao do `Button` (`ring-3` com `ring/50`).

## Exclusões combinadas antes da revisão

- O `Set` de URLs que falharam não volta a zero quando o `pet` da galeria muda sem desmontar. Nenhuma tela leva de um detalhe para outro (revisão do checklist, achado 2).

- Outras linhas do `KNOWN-ISSUES.md` (link relativo do card e outras) e o `alt` em inglês do abrigo (`'shelter avatar'`, linha nova no `KNOWN-ISSUES.md` neste PR) ficam para o PR 6 ou depois.
- O nome do componente com erro de digitação (`PetDetailsImgageGallery`) não muda neste PR.
- Mudança no back-end: nenhuma.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
