# quality-gate

## Visão geral

Portão de qualidade do projeto, sem SonarQube e sem serviço externo. O script `scripts/qg.sh` orquestra quatro lanes (testes e cobertura do patch, code smells, duplicação e segurança) e usa os scripts de Node desta pasta para medir e montar os relatórios. O mesmo script roda na máquina (`pnpm qg`) e no CI, com a mesma configuração (`quality-gate.properties`, na raiz). O gate mede só o que a branch **commitou** desde o merge-base com `origin/develop`. A cobertura, a duplicação e a segurança julgam só o que o PR mudou. A lane de smells julga o **arquivo alterado inteiro**: um smell antigo num arquivo que o PR tocou reprova o gate, e quem mexe no arquivo corrige o smell.

| Lane | Ferramenta | Reprova quando | Bloqueia o merge? |
| --- | --- | --- | --- |
| Testes e cobertura do patch | Jest + `diff-coverage.mjs` | a suíte falha, ou passa sem gerar lcov | sim |
| | | cobertura das linhas adicionadas abaixo de 60% | não, só aviso |
| Code smells e complexidade | `eslint-plugin-sonarjs` isolado | complexidade cognitiva acima de 15 ou smell em arquivo alterado | sim |
| Duplicação | `jscpd` + `jscpd-diff.mjs` | clone que inclui linhas que o PR adicionou | sim |
| Security (SAST) | Semgrep CE via Docker | achado de severidade `ERROR` no código alterado | sim |

A cobertura do patch só avisa (`qualitygate.coverage.blocking=false`) porque teste escrito só para atingir um número não pega bug.

## Interface

- `pnpm qg`, `pnpm qg:coverage`, `pnpm qg:smells`, `pnpm qg:duplication`, `pnpm qg:security`: rodam `bash scripts/qg.sh <lane>` com `all`, `coverage`, `smells`, `duplication` ou `security`. Existe também a lane `static` (as três sem testes), usada pelo CI. Lane desconhecida sai com código 2. [../../package.json:qg] [../../scripts/qg.sh:LANE]
- Código de saída do `qg.sh`: `0` quando toda lane passou ou só avisou, `1` quando alguma falhou, `2` quando não deu para começar (árvore suja, merge-base não encontrado, config que não carrega, sem `pnpm`). [../../scripts/qg.sh:_die] [../../scripts/qg.sh:overall]
- Variáveis de ambiente do `qg.sh`:
  - `QG_TARGET`: base da comparação, padrão `origin/develop`. [../../scripts/qg.sh:QG_TARGET]
  - `QG_VERBOSE=1`: mostra a saída crua das ferramentas em vez do spinner. Acontece sozinho fora de um terminal. [../../scripts/qg.sh:QUIET]
  - `QG_COVERAGE_REUSE=1`: a lane de cobertura não roda o Jest e mede o `coverage/lcov.info` que já existe. `QG_SUITES_OUTCOME` diz se a suíte que gerou esse lcov passou. [../../scripts/qg.sh:run_coverage]
  - `QG_REPO` e `QG_HEAD_SHA`: quando os dois existem, as tabelas dos relatórios levam links para as linhas no GitHub. [../../scripts/qg.sh:GH_LINK_ARGS] [gh-link.mjs:fileLink]
- Saídas: um relatório em markdown por lane em `reports/report-coverage.md`, `report-sonar.md`, `report-jscpd.md` e `report-semgrep.md`. No GitHub Actions, também `result_<lane>=success|warning|failure` no `$GITHUB_OUTPUT` e anotações `::error` dos smells e da segurança. [../../scripts/qg.sh:_lane_report] [eslint-report.mjs:toAnnotations] [semgrep-report.mjs:toAnnotations]
- `quality-gate.properties`: as chaves `qualitygate.*` abaixo. Chave ausente usa o padrão de `DEFAULTS`. Listas são separadas por vírgula, e `\` no fim da linha continua o valor. [load-config.mjs:DEFAULTS] [load-config.mjs:parseProperties]
  - `coverage.threshold`: % mínima das linhas adicionadas que os testes executam.
  - `coverage.blocking`: só o valor `false` faz a cobertura baixa virar aviso; qualquer outro valor bloqueia. [load-config.mjs:blockingUnlessFalse]
  - `coverage.sourceRoots` e `coverage.exclusions`: o que entra na conta da cobertura.
  - `smells.globs` e `smells.cognitiveComplexity`: arquivos alterados que passam pelo linter e o limite de complexidade por função.
  - `duplication.paths`: pastas varridas pelo jscpd, uma varredura por pasta.
  - `sast.configs` e `sast.paths`: pacotes de regras e pastas do Semgrep.
  - `enforce`: `true` faz o job do gate falhar quando uma lane bloqueante falha.
- `node load-config.mjs [--file <arquivo>] [--github-env]`: imprime uma linha `QG_*=valor` por chave; com `--github-env`, grava também no `$GITHUB_ENV`. [load-config.mjs:toEnv]
- `node build-comment.mjs --enforce <true|false> --out <arquivo>`: lê `RESULT_COVERAGE`, `RESULT_SONAR`, `RESULT_JSCPD`, `RESULT_SEMGREP` e os relatórios, escreve o comentário do PR e sai com `1` quando `--enforce true` e uma lane bloqueante não passou. [build-comment.mjs:collectLaneResults] [build-comment.mjs:main]
- `.github/workflows/quality-gate.yml` (`workflow_call`): recebe `coverage_result` e `coverage_report` do job `test` do `ci.yml`, roda `qg.sh static`, publica o comentário fixo no PR e falha no último passo quando o gate reprova. O check se chama `gate / quality-gate` e é obrigatório nos rulesets da `develop` e da `main`: sem ele verde, o PR não entra. Renomear o job `gate` do `ci.yml` ou o job `quality-gate` deste workflow muda o nome do check, e o ruleset passa a esperar um check que nunca chega.

## Invariantes

- O gate nunca commita, faz stash ou mexe no índice, e recusa uma árvore com mudanças, inclusive arquivos novos fora do git. Por isso só se roda depois do commit. [../../scripts/qg.sh:git status --porcelain]
- O veredito só aceita `success` de cada lane, mais `warning` da lane de cobertura. Lane pulada, cancelada, sem resultado ou que não conseguiu medir conta como falha, nunca como "nada mudou". [build-comment.mjs:collectLaneResults] [../../scripts/qg.sh:_lane_broke]
- A suíte do Jest roda uma vez só no CI, no passo `pnpm test:coverage` do job `test`. O passo seguinte chama `qg.sh coverage` com `QG_COVERAGE_REUSE=1`. Quem mudar o nome desse script ou o caminho do lcov (`coverage/lcov.info`, do `coverageDirectory` do `jest.config.ts`) muda os dois lados. [../../scripts/qg.sh:run_coverage] [../workflows/ci.yml:suites]
- As exclusões de `coverage.exclusions` repetem as do `collectCoverageFrom` do `jest.config.ts`. Um arquivo que o Jest deixa de fora nunca entra no lcov e apareceria como "sem dados de cobertura". Os dois mudam juntos. [../../quality-gate.properties:coverage.exclusions] [../../jest.config.ts:collectCoverageFrom]
- A lane de cobertura roda o Jest com `NEXT_PUBLIC_API_URL=https://api.example.com`, o valor do CI, porque o Jest não lê o `.env.local`. [../../scripts/qg.sh:run_coverage]
- A duplicação reprova só clones com algum trecho em linhas que o PR adicionou (linhas com token; branco e comentário não contam). Editar um arquivo que já tinha clone não reprova. A porcentagem do repositório inteiro é só informação. [jscpd-diff.mjs:filterRelevantClones] [jscpd-diff.mjs:codeLines]
- A lane de smells passa pelo linter cada arquivo alterado inteiro (menos os testes) e reprova com qualquer achado, mesmo numa linha que o PR não tocou. As outras lanes olham só as linhas novas: a cobertura e a duplicação pelo diff, e o Semgrep pelo `--baseline-commit`. [../../scripts/qg.sh:run_smells] [eslint-report.mjs:main] [../../scripts/qg.sh:run_security]
- O jscpd e o Semgrep varrem um caminho inexistente sem reclamar e dão relatório limpo. Por isso o `qg.sh` separa os caminhos que não existem e os lista numa nota no relatório. [../../scripts/qg.sh:_split_existing]
- O linter de smells e o jscpd deixam de fora os testes e `app/_components/ui/**`, onde ficam os componentes gerados pelo shadcn. Os componentes próprios dessa pasta também ficam de fora. [sonar-lint/eslint.config.mjs:ignores] [.jscpd.json:ignore]
- O linter isolado carrega só o `sonarjs`. Um `eslint-disable` que cita regra de outro plugin do lint principal (`@typescript-eslint`, `react-hooks`, `@next/next`, `boundaries`, `jsx-a11y`, `import`, `react`) cai numa regra que nunca dispara. Um plugin novo no lint principal com `eslint-disable` no código precisa entrar nessa lista, senão a lane falha com "rule not found". [sonar-lint/eslint.config.mjs:foreignPlugins]
- As versões das ferramentas são fixas: o linter e o jscpd pelo `sonar-lint/package-lock.json`, e o Semgrep por `SEMGREP_IMAGE`. Os pacotes de regras do Semgrep (`sast.configs`) não são fixos: vêm do registro do Semgrep a cada execução. Por isso o mesmo commit dá o mesmo veredito na máquina e no CI no mesmo dia, mas a lane de segurança pode achar algo novo depois que o registro muda. [../../scripts/qg.sh:SEMGREP_IMAGE] [sonar-lint/package-lock.json]
- O `qg.sh` grava em `sonar-lint/node_modules/.qg-lock-sha256` o hash do lockfile que instalou, e reinstala com `npm ci` quando o lockfile muda. Sem isso, depois de uma atualização do Dependabot a máquina continuaria rodando as versões antigas, e o veredito seria diferente do CI. [../../scripts/qg.sh:_ensure_gate_tools]
- O Dependabot atualiza o linter e o jscpd (o `package.json` desta pasta, toda semana, com 7 dias de espera, inclusive versões major). A imagem do Semgrep em `SEMGREP_IMAGE` ele não vê: ela sobe à mão. [../dependabot.yml]
- O `package.json` do linter força versões corrigidas de `cross-spawn` e `minimatch` (`overrides`). O `eslint` 10 pede `minimatch` 10, e as falhas de segurança do `minimatch` só foram corrigidas na linha 11. Tirar um override só quando o pacote que o pede já trouxer uma versão corrigida, conferindo com `npm audit` na pasta `sonar-lint`. [sonar-lint/package.json:overrides]
- O comentário do PR é cortado antes do limite de 65.536 caracteres do GitHub, sem deixar `<details>` aberto. [build-comment.mjs:truncateForGitHub]
- A variável de repositório `QUALITY_GATE_ENFORCE`, quando existe, vale mais que `qualitygate.enforce`, para desligar o bloqueio sem commit. [../workflows/quality-gate.yml:ENFORCE_VAR]
- O ESLint do projeto não olha esta pasta: são scripts de Node que escrevem no console. [../../eslint.config.mjs:ignores]

## Efeitos colaterais

- Grava em `reports/` (ignorado pelo git) e cria lá uma pasta de trabalho por execução, apagada no fim. [../../scripts/qg.sh:SCRATCH]
- A lane de cobertura apaga `coverage/` antes de rodar o Jest, menos com `QG_COVERAGE_REUSE=1`. [../../scripts/qg.sh:run_coverage]
- Rede: as lanes de smells e de duplicação instalam o linter e o jscpd em `sonar-lint/node_modules` com `npm ci` quando eles não rodam ou quando o lockfile mudou; a de segurança baixa a imagem do Semgrep e, a cada execução, os pacotes de regras do registro do Semgrep. [../../scripts/qg.sh:_ensure_gate_tools] [../../scripts/qg.sh:run_security]
- A lane de segurança roda um container Docker com o repositório montado, com o usuário de quem chamou. Numa worktree do git, monta também o diretório git principal, no mesmo caminho, para o `--baseline-commit` achar o histórico. O Semgrep roda com `--metrics=off`. [../../scripts/qg.sh:run_security]
- No CI, o job do gate publica e atualiza um comentário fixo no PR (cabeçalho `quality-gate`) e escreve o resumo da execução. O job `test` salva o cache do npm do gate só nos pushes, para o cache de PR não expulsar o da branch principal. [../workflows/quality-gate.yml] [../workflows/ci.yml]

## Verificação

- Testes do gate: `pnpm test:qg` (roda no CI, no job `test`).
- O gate inteiro: `pnpm qg`, com as mudanças commitadas, `origin/develop` atualizada e o Docker ligado. Ele já roda a suíte inteira do Jest: não rode `pnpm test` antes nem depois.
- Workflows: `uvx zizmor .github/`, `uvx zizmor --persona pedantic .github/` e `actionlint`.
