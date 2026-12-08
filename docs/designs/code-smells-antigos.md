# Checklist: code smells antigos que o quality gate aponta

Branch `fix/code-smells-antigos`, a partir da `develop` em `cd03126`.

**Base da revisão:** commit `cd03126`, árvore limpa antes da primeira edição.

**Objetivo:** a lane de smells do quality gate julga o arquivo alterado inteiro, então hoje qualquer PR que mexa num destes 5 arquivos reprova por um smell antigo. Só refatoração: o comportamento, a tela e os testes existentes não mudam.

## Tarefas

- [x] [app/_lib/error-reporting.ts:13-15](../../app/_lib/error-reporting.ts#L13-L15): tirar o `return;` do fim do `if (isDevelopment)` (`sonarjs/no-redundant-jump`). Depois dele só há comentário, então a função faz o mesmo. Os comentários que já existem ficam como estão (fora do escopo).
- [x] [app/_lib/safe-redirect.ts:1](../../app/_lib/safe-redirect.ts#L1): trocar `BASE` de `http://buddy.local` para `https://buddy.local` (`sonarjs/no-clear-text-protocols`). A base nunca é acessada pela rede: só serve para o `new URL` interpretar o caminho e para comparar a origem. `http` e `https` são os dois "special schemes" do WHATWG URL, então o tratamento de `\`, `//`, `..` e `%2F` não muda, e todas as entradas do `safe-redirect.test.ts` dão o mesmo resultado. **Diferença aceita:** a porta padrão que o parser descarta passa de `:80` para `:443`. Por isso `//buddy.local:80/x` passa a dar `/` (antes `/x`), e `//buddy.local:443/x` e `/\buddy.local:443/x` passam a dar `/x` (antes `/`). Os dois resultados são páginas do próprio site, sem impacto de segurança; o dono aceitou a diferença.
- [x] [app/_lib/safe-redirect.test.ts](../../app/_lib/safe-redirect.test.ts): três casos novos que fixam o resultado da base `https` para as entradas com a porta do próprio site (`//buddy.local:443/x` e `/\buddy.local:443/x` dão `/x`; `//buddy.local:80/x` dá `/`). As asserções que já existem não mudam.
- [x] [app/_lib/README.md:16](../../app/_lib/README.md#L16): trocar `'http://buddy.local'` por `'https://buddy.local'` na descrição do `safeRedirectPath`, para o contrato bater com o código.
- [x] [app/auth/register/_components/terms-dialog.tsx:29-58](../../app/auth/register/_components/terms-dialog.tsx#L29-L58): tirar o ternário aninhado do JSX (`sonarjs/no-nested-conditional`). Calcular o corpo do modal antes do `return`, com `if`/`else` na mesma ordem de hoje: termos carregados → texto; `isError && !isFetching && !isPaused` → erro com "Tentar novamente"; qualquer outro caso → spinner. O JSX de cada ramo fica igual (mesmos atributos, classes e textos).
- [x] [app/auth/register/_config/register-schema.ts:23-25](../../app/auth/register/_config/register-schema.ts#L23-L25): tirar o template literal aninhado do `formatPhoneNumber` (`sonarjs/no-nested-template-literals`), pondo o sufixo `-${lastPart}` (ou `''`) numa constante antes do `return`. A saída é a mesma para todo valor.
- [x] [app/pet/adoption/_components/adoption-gate.tsx:32-33](../../app/pet/adoption/_components/adoption-gate.tsx#L32-L33): trocar `notFound();` por `return notFound();` no `case 'not-found'` (`sonarjs/no-fallthrough`). O `notFound()` do Next lança e tem tipo `never`, então o `case` seguinte nunca rodava; o `return` só deixa isso explícito para o linter e para o TypeScript.
- [x] [docs/designs/sessao-e-pedido-de-adocao.md](./sessao-e-pedido-de-adocao.md): trocar `http://buddy.local` por `https://buddy.local` nas linhas 204 e 415, para o design aprovado bater com o código (aprovado pelo dono).
- [x] `docs/designs/code-smells-antigos.md`: cópia final deste checklist, com uma linha nova no índice de [docs/designs/README.md](./README.md).

## Verificação

- Testes que já cobrem cada arquivo, sem mudar nenhuma asserção: `error-reporting.test.ts`, `safe-redirect.test.ts`, `terms-dialog.test.tsx`, `register-form.test.tsx`, `register-schema.test.ts` e `adoption-gate.test.tsx`. Durante o trabalho: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_lib app/auth/register app/pet/adoption`.
- O linter isolado do gate sobre os 5 arquivos não acha nada: `.github/quality-gate/sonar-lint/node_modules/.bin/eslint --no-config-lookup --config .github/quality-gate/sonar-lint/eslint.config.mjs <arquivos>`.
- `pnpm lint`, `pnpm typecheck` e `pnpm validate:architecture`.
- Antes do PR: commit e `pnpm qg`, que já roda a suíte inteira (não rodar `pnpm test` à parte).

## Revisão da spec

- [1] [P2] `safe-redirect.ts`: a troca para `https` muda 3 entradas com porta (ver a tarefa). Corrigido no checklist: diferença registrada como aceita, e testes novos fixam o resultado.

**Spec Review Status:** achado resolvido com o dono; implementação liberada.

## Revisão do código

- [2] [P2] O design `sessao-e-pedido-de-adocao.md` ainda dizia `http://buddy.local`. Corrigido, com aprovação do dono.
- [3] [P2] Faltava este design em `docs/designs/` e a linha dele no índice. Corrigido.

O revisor conferiu que os 5 arquivos mantêm o comportamento (fora a diferença aceita do `safe-redirect.ts`) e que os testes cobrem as linhas alteradas.

## Fora do escopo (combinado antes da revisão)

- Qualquer mudança de comportamento ou de tela.
- A configuração do quality gate (regras, exclusões, limites).
- Os problemas já listados no `KNOWN-ISSUES.md` para `app/_lib`, `app/auth/register/_config`, `app/auth/register/_components` e `app/pet/adoption/_components`: nenhum deles muda com esta refatoração, e nenhuma linha sai de lá.
- Desligar regra com `eslint-disable`: os 5 casos têm correção simples no código.

---

### 🔍 Assumption Lifecycle Legend:

- `[⚠️ UNVERIFIED]`: Siloed external contract. Requires indisputable evidence to verify.
- `[⏳ ACK]`: Acknowledged assumption. Factual evidence unavailable; risk accepted and opaque-box empirical test strictly scheduled.
