import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildExcludeMatcher,
  computeDiffCoverage,
  EXIT_BELOW_NON_BLOCKING,
  exitCodeFor,
  globToRegExp,
  mergeCoverage,
  normalizeSourcePath,
  parseArgs,
  parseLcov,
  parseUnifiedDiff,
  renderMarkdown,
  runDiffCoverage,
  unquoteGitPath,
} from './diff-coverage.mjs';
import { loadConfig, toEnv } from './load-config.mjs';

const REPO_ROOT = '/repo';
const REPO_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

describe('parseArgs', () => {
  it('parses repeated --lcov and required flags', () => {
    const args = parseArgs([
      '--base',
      'origin/main',
      '--lcov',
      'apps/api/coverage/lcov.info',
      '--lcov',
      'apps/web/coverage/lcov.info',
      '--threshold',
      '80',
    ]);
    assert.equal(args.base, 'origin/main');
    assert.deepEqual(args.lcov, ['apps/api/coverage/lcov.info', 'apps/web/coverage/lcov.info']);
    assert.equal(args.threshold, 80);
  });

  it('throws when --base is missing', () => {
    assert.throws(() => parseArgs(['--lcov', 'a/coverage/lcov.info']), /Missing required --base/);
  });

  it('throws when no --lcov is given', () => {
    assert.throws(() => parseArgs(['--base', 'origin/main']), /Missing required --lcov/);
  });

  it('rejects an out-of-range threshold', () => {
    assert.throws(
      () => parseArgs(['--base', 'x', '--lcov', 'y/coverage/lcov.info', '--threshold', '200']),
      /between 0 and 100/,
    );
  });
});

describe('parseUnifiedDiff', () => {
  it('captures only added lines on the new-file side', () => {
    const diff = [
      'diff --git a/apps/api/src/a.ts b/apps/api/src/a.ts',
      'index 111..222 100644',
      '--- a/apps/api/src/a.ts',
      '+++ b/apps/api/src/a.ts',
      '@@ -10,0 +11,2 @@',
      '+const x = 1;',
      '+const y = 2;',
    ].join('\n');
    const added = parseUnifiedDiff(diff);
    assert.deepEqual([...added.get('apps/api/src/a.ts')], [11, 12]);
  });

  it('does not advance the new-line counter on deletions', () => {
    const diff = [
      '--- a/src/b.ts',
      '+++ b/src/b.ts',
      '@@ -5,2 +5,1 @@',
      '-old line one',
      '-old line two',
      '+new line',
    ].join('\n');
    const added = parseUnifiedDiff(diff);
    assert.deepEqual([...added.get('src/b.ts')], [5]);
  });

  it('handles multiple hunks in one file', () => {
    const diff = [
      '--- a/src/c.ts',
      '+++ b/src/c.ts',
      '@@ -1,0 +1,1 @@',
      '+first',
      '@@ -20,0 +21,2 @@',
      '+twenty-one',
      '+twenty-two',
    ].join('\n');
    const added = parseUnifiedDiff(diff);
    assert.deepEqual([...added.get('src/c.ts')], [1, 21, 22]);
  });

  it('ignores deleted files (+++ /dev/null)', () => {
    const diff = ['--- a/src/gone.ts', '+++ /dev/null', '@@ -1,2 +0,0 @@', '-a', '-b'].join('\n');
    const added = parseUnifiedDiff(diff);
    assert.equal(added.has('src/gone.ts'), false);
    assert.equal(added.size, 0);
  });

  it('follows renames to the new path', () => {
    const diff = [
      'diff --git a/src/old.ts b/src/new.ts',
      'similarity index 90%',
      'rename from src/old.ts',
      'rename to src/new.ts',
      '--- a/src/old.ts',
      '+++ b/src/new.ts',
      '@@ -3,0 +4,1 @@',
      '+added after rename',
    ].join('\n');
    const added = parseUnifiedDiff(diff);
    assert.deepEqual([...added.get('src/new.ts')], [4]);
    assert.equal(added.has('src/old.ts'), false);
  });

  it('returns an empty map for a binary-only diff', () => {
    const diff = [
      'diff --git a/logo.png b/logo.png',
      'Binary files a/logo.png and b/logo.png differ',
    ].join('\n');
    assert.equal(parseUnifiedDiff(diff).size, 0);
  });

  it('decodes a git-quoted, octal-escaped (accented) path so it is not dropped', () => {
    // git emits `+++ "b/src/caf\303\251.ts"` for café.ts under default quoting.
    const diff = [
      '--- "a/src/caf\\303\\251.ts"',
      '+++ "b/src/caf\\303\\251.ts"',
      '@@ -0,0 +1,1 @@',
      '+const x = 1;',
    ].join('\n');
    const added = parseUnifiedDiff(diff);
    assert.equal(added.has('src/café.ts'), true);
    assert.deepEqual([...added.get('src/café.ts')], [1]);
  });
});

describe('unquoteGitPath', () => {
  it('passes through an unquoted path unchanged', () => {
    assert.equal(unquoteGitPath('b/src/a.ts'), 'b/src/a.ts');
  });
  it('decodes octal UTF-8 escapes (café)', () => {
    assert.equal(unquoteGitPath('"b/src/caf\\303\\251.ts"'), 'b/src/café.ts');
  });
  it('decodes escaped quotes and backslashes', () => {
    assert.equal(unquoteGitPath('"b/src/weird\\"name.ts"'), 'b/src/weird"name.ts');
  });
  it('consumes only the octal digits present (no over-advance)', () => {
    // \52 = octal 42 = "*"; the following "b" is not an octal digit.
    assert.equal(unquoteGitPath('"a\\52b.ts"'), 'a*b.ts');
  });
});

describe('normalizeSourcePath', () => {
  const onlyBackendExists = (p) => p.startsWith('apps/api/');

  it('resolves a workspace-relative SF against the lcov baseDir', () => {
    const norm = normalizeSourcePath('src/features/a.ts', 'apps/api', REPO_ROOT, onlyBackendExists);
    assert.equal(norm, 'apps/api/src/features/a.ts');
  });

  it('self-corrects to repo-root-relative when the baseDir guess does not exist', () => {
    const existsRepoRel = (p) => p === 'apps/api/src/x.ts';
    const norm = normalizeSourcePath('apps/api/src/x.ts', 'apps/api', REPO_ROOT, existsRepoRel);
    assert.equal(norm, 'apps/api/src/x.ts');
  });

  it('relativizes an absolute SF path', () => {
    const norm = normalizeSourcePath('/repo/apps/web/src/y.ts', 'apps/web', REPO_ROOT, () => true);
    assert.equal(norm, 'apps/web/src/y.ts');
  });
});

describe('parseLcov', () => {
  const alwaysExists = () => true;

  it('builds a line->hits map and normalizes paths', () => {
    const lcov = ['TN:', 'SF:src/a.ts', 'DA:1,3', 'DA:2,0', 'DA:5,1', 'end_of_record'].join('\n');
    const cov = parseLcov(lcov, 'apps/api', REPO_ROOT, alwaysExists);
    const file = cov.get('apps/api/src/a.ts');
    assert.equal(file.get(1), 3);
    assert.equal(file.get(2), 0);
    assert.equal(file.get(5), 1);
  });

  it('treats a non-finite (NaN) hit count as zero', () => {
    const lcov = ['SF:src/a.ts', 'DA:7,NaN', 'end_of_record'].join('\n');
    const cov = parseLcov(lcov, 'apps/api', REPO_ROOT, alwaysExists);
    assert.equal(cov.get('apps/api/src/a.ts').get(7), 0);
  });
});

describe('computeDiffCoverage', () => {
  it('counts covered vs uncovered executable added lines', () => {
    const added = new Map([['src/a.ts', new Set([1, 2, 3])]]);
    const coverage = new Map([
      [
        'src/a.ts',
        new Map([
          [1, 5],
          [2, 0],
          [3, 2],
        ]),
      ],
    ]);
    const result = computeDiffCoverage(added, coverage);
    assert.equal(result.covered, 2);
    assert.equal(result.total, 3);
    assert.ok(Math.abs(result.pct - 66.6667) < 0.01);
    assert.deepEqual(result.perFile[0].missing, [2]);
  });

  it('excludes non-executable added lines (no DA record) from the denominator', () => {
    const added = new Map([['src/a.ts', new Set([1, 2, 3, 4])]]);
    const coverage = new Map([
      [
        'src/a.ts',
        new Map([
          [1, 1],
          [3, 1],
        ]),
      ],
    ]);
    const result = computeDiffCoverage(added, coverage);
    assert.equal(result.total, 2);
    assert.equal(result.covered, 2);
    assert.equal(result.pct, 100);
  });

  it('reports changed files with no coverage data separately', () => {
    const added = new Map([
      ['src/a.ts', new Set([1])],
      ['src/untested.ts', new Set([10, 11])],
    ]);
    const coverage = new Map([['src/a.ts', new Map([[1, 1]])]]);
    const result = computeDiffCoverage(added, coverage);
    assert.deepEqual(result.filesWithoutData, ['src/untested.ts']);
    assert.equal(result.pct, 100);
  });

  it('returns 100% (pass, no divide-by-zero) when no executable lines changed', () => {
    const added = new Map([['README.md', new Set([1, 2])]]);
    const coverage = new Map();
    const result = computeDiffCoverage(added, coverage);
    assert.equal(result.total, 0);
    assert.equal(result.pct, 100);
  });
});

describe('computeDiffCoverage: filesAbsent vs non-executable', () => {
  it('separates files absent from coverage from present-but-non-executable', () => {
    const added = new Map([
      ['src/absent.ts', new Set([1])],
      ['src/nonexec.ts', new Set([5])],
    ]);
    // nonexec.ts is in the lcov but has no DA record for the added line.
    const coverage = new Map([['src/nonexec.ts', new Map()]]);
    const result = computeDiffCoverage(added, coverage);
    assert.deepEqual(result.filesAbsent, ['src/absent.ts']);
    assert.ok(result.filesWithoutData.includes('src/nonexec.ts'));
    assert.ok(!result.filesAbsent.includes('src/nonexec.ts'));
  });
});

describe('runDiffCoverage with source roots (scope + uncovered-source gating)', () => {
  const lcov = (sf) => ({ text: `SF:${sf}\nDA:1,1\nend_of_record`, baseDir: 'apps/api' });
  const diffFor = (file) => `--- a/${file}\n+++ b/${file}\n@@ -0,0 +1,1 @@\n+const x = 1;\n`;
  const ROOTS = ['apps/api/src', 'apps/web/src'];

  it('ignores changed files outside the source roots (e.g. .github tooling)', () => {
    const result = runDiffCoverage({
      diffText: diffFor('.github/quality-gate/diff-coverage.mjs'),
      lcovs: [lcov('src/a.ts')],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
      sourceRoots: ROOTS,
    });
    assert.deepEqual(result.outOfScopeFiles, ['.github/quality-gate/diff-coverage.mjs']);
    assert.equal(result.total, 0);
    assert.equal(result.passed, true);
  });

  it('reports an absent in-scope source file as advisory but no longer blocks', () => {
    const result = runDiffCoverage({
      diffText: diffFor('apps/api/src/new-feature.ts'),
      lcovs: [lcov('src/other.ts')],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
      sourceRoots: ROOTS,
    });
    // Still surfaced for visibility…
    assert.deepEqual(result.uncoveredSource, ['apps/api/src/new-feature.ts']);
    // …but the percentage is the only gate now (runners emit untested files at 0%).
    assert.equal(result.passed, true);
  });

  it('excludes type-only files (.types.ts / .d.ts) from the absent-source advisory', () => {
    const result = runDiffCoverage({
      diffText: diffFor('apps/api/src/foo.types.ts') + diffFor('apps/api/src/bar.d.ts'),
      lcovs: [lcov('src/other.ts')],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
      sourceRoots: ROOTS,
    });
    assert.deepEqual(result.uncoveredSource, []);
    assert.equal(result.passed, true);
  });

  it('stays lenient (no uncovered-source gating) when no source roots are given', () => {
    const result = runDiffCoverage({
      diffText: diffFor('apps/api/src/new-feature.ts'),
      lcovs: [lcov('src/other.ts')],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
    });
    assert.deepEqual(result.uncoveredSource, []);
    assert.equal(result.passed, true);
  });
});

describe('mergeCoverage', () => {
  it('merges multiple workspace reports into one map', () => {
    const a = new Map([['apps/api/src/a.ts', new Map([[1, 1]])]]);
    const b = new Map([['apps/web/src/b.ts', new Map([[2, 1]])]]);
    const merged = mergeCoverage([a, b]);
    assert.equal(merged.size, 2);
    assert.equal(merged.get('apps/api/src/a.ts').get(1), 1);
    assert.equal(merged.get('apps/web/src/b.ts').get(2), 1);
  });
});

describe('runDiffCoverage (end-to-end, in-memory)', () => {
  it('gates across two workspaces from raw diff + lcov text', () => {
    const diffText = [
      '--- a/apps/api/src/a.ts',
      '+++ b/apps/api/src/a.ts',
      '@@ -0,0 +1,2 @@',
      '+const a = 1;',
      '+const b = 2;',
      '--- a/apps/web/src/b.ts',
      '+++ b/apps/web/src/b.ts',
      '@@ -0,0 +1,2 @@',
      '+const c = 3;',
      '+const d = 4;',
    ].join('\n');
    const apiLcov = ['SF:src/a.ts', 'DA:1,1', 'DA:2,1', 'end_of_record'].join('\n');
    const webLcov = ['SF:src/b.ts', 'DA:1,1', 'DA:2,0', 'end_of_record'].join('\n');

    const result = runDiffCoverage({
      diffText,
      lcovs: [
        { text: apiLcov, baseDir: 'apps/api' },
        { text: webLcov, baseDir: 'apps/web' },
      ],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
    });

    assert.equal(result.total, 4);
    assert.equal(result.covered, 3);
    assert.equal(result.pct, 75);
    assert.equal(result.passed, false);
  });

  it('passes when patch coverage meets the threshold', () => {
    const diffText = [
      '--- a/apps/api/src/a.ts',
      '+++ b/apps/api/src/a.ts',
      '@@ -0,0 +1,1 @@',
      '+const a = 1;',
    ].join('\n');
    const result = runDiffCoverage({
      diffText,
      lcovs: [{ text: ['SF:src/a.ts', 'DA:1,1', 'end_of_record'].join('\n'), baseDir: 'apps/api' }],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
    });
    assert.equal(result.pct, 100);
    assert.equal(result.passed, true);
  });
});

describe('globToRegExp / buildExcludeMatcher', () => {
  it('matches ** across directory segments', () => {
    assert.match('apps/api/src/a/b/c.test.ts', globToRegExp('apps/api/src/**/*.test.ts'));
    assert.doesNotMatch('apps/api/src/a/b/c.ts', globToRegExp('apps/api/src/**/*.test.ts'));
  });

  it('treats leading **/ as optional', () => {
    assert.match('apps/api/src/modules/index.ts', globToRegExp('**/index.ts'));
    assert.match('index.ts', globToRegExp('**/index.ts'));
  });

  it('limits a single * to one path segment', () => {
    assert.match('apps/api/src/modules/x/dto/y.ts', globToRegExp('apps/api/src/modules/*/dto/**'));
    assert.doesNotMatch(
      'apps/api/src/modules/x/y/dto/z.ts',
      globToRegExp('apps/api/src/modules/*/dto/**'),
    );
  });
});

describe('the exclusions configured in quality-gate.properties', () => {
  const props = loadConfig(path.join(REPO_DIR, 'quality-gate.properties'));
  const isExcluded = buildExcludeMatcher(toEnv(props).QG_COVERAGE_EXCLUSIONS.split(' '));

  it('skip what jest.config.ts leaves out of the coverage', () => {
    for (const file of [
      'app/_entities/pet/queries.test.ts',
      'app/auth/login/_components/login-form.test.tsx',
      'app/_types/global.d.ts',
      'app/_components/ui/index.ts',
      'app/layout.tsx',
      'app/pet/details/page.tsx',
    ]) {
      assert.equal(isExcluded(file), true, `expected ${file} to be excluded`);
    }
  });

  it('keep real source files in the gate', () => {
    for (const file of [
      'app/_entities/pet/queries.ts',
      'app/auth/login/_components/login-form.tsx',
      'app/auth/login/_hooks/use-login.ts',
      'app/_components/ui/back-button.tsx',
      'app/pet/details/layout.tsx',
    ]) {
      assert.equal(isExcluded(file), false, `expected ${file} to be measured`);
    }
  });
});

describe('runDiffCoverage with exclusions', () => {
  it('drops excluded files from the gate and records them', () => {
    const diffText = [
      '--- a/apps/api/src/a.handler.ts',
      '+++ b/apps/api/src/a.handler.ts',
      '@@ -0,0 +1,1 @@',
      '+const a = 1;',
      '--- a/apps/api/src/shared/infrastructure/database/seeders/x.seeder.ts',
      '+++ b/apps/api/src/shared/infrastructure/database/seeders/x.seeder.ts',
      '@@ -0,0 +1,2 @@',
      '+const seed = 1;',
      '+const more = 2;',
    ].join('\n');
    const lcov = [
      'SF:src/a.handler.ts',
      'DA:1,1',
      'end_of_record',
      'SF:src/shared/infrastructure/database/seeders/x.seeder.ts',
      'DA:1,0',
      'DA:2,0',
      'end_of_record',
    ].join('\n');

    const result = runDiffCoverage({
      diffText,
      lcovs: [{ text: lcov, baseDir: 'apps/api' }],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
      exclude: ['apps/api/src/shared/infrastructure/database/**'],
    });

    assert.deepEqual(result.excludedFiles, [
      'apps/api/src/shared/infrastructure/database/seeders/x.seeder.ts',
    ]);
    assert.equal(result.total, 1);
    assert.equal(result.covered, 1);
    assert.equal(result.pct, 100);
    assert.equal(result.passed, true);
  });
});

describe('renderMarkdown', () => {
  it('renders a pass summary', () => {
    const md = renderMarkdown({
      passed: true,
      pct: 92.5,
      threshold: 80,
      covered: 37,
      total: 40,
      perFile: [],
      filesWithoutData: [],
    });
    assert.match(md, /✅ \*\*92\.50%\*\*/);
  });

  it('lists files below threshold and warns about uncovered source files', () => {
    const md = renderMarkdown({
      passed: false,
      pct: 50,
      threshold: 80,
      covered: 1,
      total: 2,
      perFile: [{ file: 'apps/api/src/a.ts', covered: 1, total: 2, missing: [4] }],
      filesWithoutData: ['apps/web/src/untested.ts', 'apps/api/src/x.test.ts'],
    });
    assert.match(md, /Files below threshold/);
    assert.match(md, /apps\/api\/src\/a\.ts/);
    assert.match(md, /apps\/web\/src\/untested\.ts/);
    assert.doesNotMatch(md, /x\.test\.ts/);
  });
});

describe('non-blocking patch coverage (qualitygate.coverage.blocking=false)', () => {
  const below = {
    passed: false,
    pct: 50,
    threshold: 80,
    covered: 1,
    total: 2,
    perFile: [],
    filesWithoutData: [],
  };

  it('parses --non-blocking', () => {
    const args = parseArgs(['--base', 'x', '--lcov', 'a/coverage/lcov.info', '--non-blocking']);
    assert.equal(args.nonBlocking, true);
  });

  it('exits with the dedicated warning code, never 0 nor the crash codes, when below threshold', () => {
    const code = exitCodeFor({ ...below, blocking: false });
    assert.equal(code, EXIT_BELOW_NON_BLOCKING);
    assert.notEqual(code, 0);
    assert.notEqual(code, 1);
    assert.notEqual(code, 2);
  });

  it('still exits 1 below threshold when coverage is blocking', () => {
    assert.equal(exitCodeFor({ ...below, blocking: true }), 1);
  });

  it('exits 0 at the threshold regardless of blocking', () => {
    assert.equal(exitCodeFor({ ...below, passed: true, pct: 80, blocking: false }), 0);
  });

  it('says in the report that a low patch coverage is only a warning', () => {
    const md = renderMarkdown({ ...below, blocking: false });
    assert.match(md, /⚠️ \*\*50\.00%\*\*/);
    assert.match(md, /warning only/);
    assert.doesNotMatch(md, /❌/);
  });

  it('carries the blocking flag from runDiffCoverage into the result', () => {
    const diffText = [
      '--- a/apps/api/src/a.ts',
      '+++ b/apps/api/src/a.ts',
      '@@ -0,0 +1,1 @@',
      '+x;',
    ].join('\n');
    const result = runDiffCoverage({
      diffText,
      lcovs: [{ text: 'SF:src/a.ts\nDA:1,0\nend_of_record', baseDir: 'apps/api' }],
      threshold: 80,
      repoRoot: REPO_ROOT,
      fileExists: () => true,
      blocking: false,
    });
    assert.equal(result.passed, false);
    assert.equal(exitCodeFor(result), EXIT_BELOW_NON_BLOCKING);
  });
});
