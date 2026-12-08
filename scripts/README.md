# scripts

## Visão geral

Ferramentas de linha de comando do projeto. `validate-architecture.ts` confere nomes de arquivos e pastas e as regras de importação entre camadas dentro de `app/`. Roda com `pnpm validate:architecture` (via `tsx`) e no workflow `.github/workflows/architecture-review.yml` em todo PR para `develop` e `main`.

`qg.sh` é o quality gate: roda as lanes de testes e cobertura do patch, code smells, duplicação e segurança sobre o que a branch commitou desde o merge-base com `origin/develop`. O contrato completo dele (lanes, configuração, invariantes, CI) está em [.github/quality-gate/README.md](../.github/quality-gate/README.md).

## Interface

- Quality gate: `pnpm qg` e `pnpm qg:<lane>`, que executam `bash scripts/qg.sh <lane>`. Interface completa em [.github/quality-gate/README.md](../.github/quality-gate/README.md#interface). [../package.json:qg] [qg.sh:LANE]
- Comando: `pnpm validate:architecture`, que executa `tsx scripts/validate-architecture.ts`. [package.json:validate:architecture]
- Varre `path.join(process.cwd(), 'app')` de forma recursiva. Precisa rodar a partir da raiz do repositório. [validate-architecture.ts:APP_DIR]
- Regras de erro emitidas: `directory-exists`, `folder-naming`, `file-naming`, `hook-naming`, `layer-import`, `cross-feature-import`. [validate-architecture.ts:validateArchitecture] [validate-architecture.ts:validateFolderName] [validate-architecture.ts:validateFileName] [validate-architecture.ts:validateImports]
- Regras de aviso (não reprovam): `test-colocation` (arquivo `.test.ts(x)` sem fonte ao lado) e `file-read` (arquivo ilegível). [validate-architecture.ts:validateTestFile] [validate-architecture.ts:validateImports]
- Código de saída: `0` sem erros, `1` com pelo menos um erro. [validate-architecture.ts:process.exit]

## Invariantes

- Os invariantes do `qg.sh` estão em [.github/quality-gate/README.md](../.github/quality-gate/README.md#invariantes). Os abaixo são do `validate-architecture.ts`.
- A tabela de importações permitidas é `ALLOWED_IMPORTS`. Arquivos de rota (primeiro segmento fora de `PRIVATE_LAYERS`, então uma pasta nova com `_` que não está na lista também conta como rota e escapa das duas regras de importação) e arquivos soltos na raiz de `app/` podem importar de qualquer camada; uma rota não pode importar de outra rota. Uma camada privada pode importar dela mesma (por exemplo `_entities/pet` de `_entities/shelter`). Um arquivo solto na raiz de `app/` (como `layout.tsx`) é tratado como rota quando é importado. [validate-architecture.ts:ALLOWED_IMPORTS] [validate-architecture.ts:getLayerFromPath]
- Uma camada privada que importa uma rota (por exemplo `_lib` importando de `app/pet`) reprova com `layer-import`. O ESLint não aponta esse caso hoje (ver `KNOWN-ISSUES.md`). [validate-architecture.ts:validateImports]
- Arquivos `*.test.ts(x)` não passam pelas regras de importação (`layer-import` e `cross-feature-import`), porque o `eslint.config.mjs` desliga o `boundaries/element-types` nos testes. As regras de nome e o aviso `test-colocation` continuam. As duas verificações precisam mudar juntas. [validate-architecture.ts:validateImports] [../eslint.config.mjs:boundaries/element-types]
- Pastas como `app/<rota>/_hooks` contam como camada `feature`, então as regras de `ALLOWED_IMPORTS` não valem dentro de uma rota. A regra `hook-naming` vale. [validate-architecture.ts:getLayerFromPath]
- Só arquivos `.ts` e `.tsx` são validados. Extensões em `IGNORED_EXTENSIONS` (inclusive `.md`, `.css`, `.json` e imagens) são puladas, então os `README.md` dentro de `app/` não quebram a validação. [validate-architecture.ts:IGNORED_EXTENSIONS] [validate-architecture.ts:validateFileName]
- Importações são achadas por regex e só as que começam com `@/app/` ou `./`/`../` entram na checagem. Outros aliases (por exemplo `@/styles`) e pacotes do `node_modules` não são conferidos. [validate-architecture.ts:extractImports]
- Pastas precisam ser kebab-case (ou `_kebab-case` se privadas). São aceitas também rotas dinâmicas, catch-all, grupos de rota e as pastas `__fixtures__`, `__mocks__` e `__snapshots__`. [validate-architecture.ts:FOLDER_PATTERNS]
- Um `.ts` ou `.tsx` passa na regra `file-naming` se casa com uma entrada de `FILE_PATTERNS` ou é kebab-case simples (`nome.ts`, `nome.tsx`). Um ponto a mais no nome reprova: `foo.d.ts` (só `global.d.ts` é aceito), `foo.spec.ts`, `foo.stories.tsx`. [validate-architecture.ts:FILE_PATTERNS] [validate-architecture.ts:validateFileName]
- Em `_hooks`, todo `.ts` que não é teste nem `index.ts` precisa começar com `use-`. [validate-architecture.ts:validateFileName]
- Nada fora de `app/` é validado (por exemplo `public/scripts` e o próprio `scripts/`). [validate-architecture.ts:APP_DIR]

## Efeitos colaterais

- `qg.sh` grava em `reports/`, apaga e recria `coverage/`, baixa ferramentas e roda o Semgrep no Docker. Detalhes em [.github/quality-gate/README.md](../.github/quality-gate/README.md#efeitos-colaterais). [qg.sh:SCRATCH] [qg.sh:run_security]
- Lê arquivos e pastas de `app/` com `fs.readdirSync` e `fs.readFileSync`. Não grava nada. [validate-architecture.ts:traverseDirectory] [validate-architecture.ts:validateImports]
- Escreve o relatório no console (`printResults`) e encerra o processo com `process.exit`, no fim do módulo. [validate-architecture.ts:printResults] [validate-architecture.ts:process.exit]

## Verificação

- `pnpm validate:architecture` (o próprio script) e `pnpm lint`.
- `qg.sh`: `pnpm test:qg` e `pnpm qg`.
- O `validate-architecture.ts` não tem testes. Quando houver: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test scripts`.
