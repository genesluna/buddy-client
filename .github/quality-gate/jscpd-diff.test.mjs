import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  codeLines,
  filterRelevantClones,
  normalizeClonePath,
  parseArgs,
  renderMarkdown,
} from './jscpd-diff.mjs';

const REPO_ROOT = '/repo';
const ROOTS = ['apps/api/src', 'apps/web/src'];

describe('parseArgs', () => {
  it('parses report, base and repeated roots', () => {
    const args = parseArgs([
      '--report',
      'out.json',
      '--base',
      'origin/main',
      '--root',
      'apps/api/src',
      '--root',
      'apps/web/src',
    ]);
    assert.equal(args.report, 'out.json');
    assert.equal(args.base, 'origin/main');
    assert.deepEqual(args.roots, ['apps/api/src', 'apps/web/src']);
  });

  it('throws without --report or --base', () => {
    assert.throws(() => parseArgs(['--base', 'x']), /Missing required --report/);
    assert.throws(() => parseArgs(['--report', 'x']), /Missing required --base/);
  });
});

describe('normalizeClonePath', () => {
  it('relativizes an absolute path', () => {
    const norm = normalizeClonePath('/repo/apps/api/src/a.ts', REPO_ROOT, ROOTS, () => true);
    assert.equal(norm, 'apps/api/src/a.ts');
  });

  it('resolves a scan-root-relative name to the root where it exists', () => {
    const exists = (p) => p === 'apps/api/src/features/a.handler.ts';
    const norm = normalizeClonePath('features/a.handler.ts', REPO_ROOT, ROOTS, exists);
    assert.equal(norm, 'apps/api/src/features/a.handler.ts');
  });

  it('picks the web root when the file lives there', () => {
    const exists = (p) => p === 'apps/web/src/pages/x.ts';
    const norm = normalizeClonePath('pages/x.ts', REPO_ROOT, ROOTS, exists);
    assert.equal(norm, 'apps/web/src/pages/x.ts');
  });
});

describe('filterRelevantClones', () => {
  const exists = () => true;
  const rangeSet = (start, end) => {
    const s = new Set();
    for (let i = start; i <= end; i++) s.add(i);
    return s;
  };
  const clones = [
    {
      lines: 43,
      tokens: 223,
      firstFile: { name: '/repo/apps/api/src/new-feature.ts', start: 10, end: 52 },
      secondFile: { name: '/repo/apps/api/src/old-service.ts', start: 100, end: 142 },
    },
    {
      lines: 12,
      tokens: 110,
      firstFile: { name: '/repo/apps/api/src/untouched-a.ts', start: 1, end: 12 },
      secondFile: { name: '/repo/apps/api/src/untouched-b.ts', start: 5, end: 16 },
    },
  ];

  it('flags a clone when a NEW changed file duplicates existing untouched code', () => {
    const added = new Map([['apps/api/src/new-feature.ts', rangeSet(10, 52)]]);
    const relevant = filterRelevantClones(clones, added, REPO_ROOT, ROOTS, exists);
    assert.equal(relevant.length, 1);
    assert.equal(relevant[0].changedSide, 'apps/api/src/new-feature.ts');
    assert.equal(relevant[0].second.file, 'apps/api/src/old-service.ts');
  });

  it('does NOT flag a clone between two untouched files', () => {
    const added = new Map([['apps/api/src/unrelated.ts', rangeSet(1, 5)]]);
    const relevant = filterRelevantClones(clones, added, REPO_ROOT, ROOTS, exists);
    assert.equal(relevant.length, 0);
  });

  it('does NOT flag a PRE-EXISTING clone when the PR edits an untouched part of the same file', () => {
    // PR touches old-service.ts at lines 5-9, but the clone lives at 100-142.
    const added = new Map([['apps/api/src/old-service.ts', rangeSet(5, 9)]]);
    const relevant = filterRelevantClones(clones, added, REPO_ROOT, ROOTS, exists);
    assert.equal(relevant.length, 0);
  });

  it('flags when the PR adds lines INSIDE the duplicated block', () => {
    const added = new Map([['apps/api/src/old-service.ts', rangeSet(110, 120)]]);
    const relevant = filterRelevantClones(clones, added, REPO_ROOT, ROOTS, exists);
    assert.equal(relevant.length, 1);
    assert.equal(relevant[0].changedSide, 'apps/api/src/old-service.ts');
  });
});

describe('codeLines', () => {
  const nums = (src) => [...codeLines(src)].sort((a, b) => a - b);

  it('skips blank and whitespace-only lines', () => {
    assert.deepEqual(nums('const a = 1;\n\n   \nconst b = 2;'), [1, 4]);
  });

  it('skips // line comments but keeps code preceding them', () => {
    assert.deepEqual(nums('// just a note\nconst a = 1; // trailing'), [2]);
  });

  it('skips a multi-line /* */ block and resumes after it closes', () => {
    assert.deepEqual(nums('/**\n * @swagger\n * enum: [a, b]\n */\nconst a = 1;'), [5]);
  });

  it('keeps code that follows a block comment closing on the same line', () => {
    assert.deepEqual(nums('/* note */ const a = 1;'), [1]);
  });

  it('keeps a line with // inside a string literal', () => {
    assert.deepEqual(nums("const url = 'https://example.com';"), [1]);
  });

  it('does not open a phantom block comment for /* inside a string literal', () => {
    assert.deepEqual(
      nums(
        ['const a = 1;', "const s = '/* not a comment';", 'const b = 2;', 'const c = 3;'].join(
          '\n',
        ),
      ),
      [1, 2, 3, 4],
    );
  });

  it('does not open a phantom block comment for /* inside a template literal', () => {
    assert.deepEqual(
      nums(['const a = `first line', '/* still text', 'last line`;', 'const b = 2;'].join('\n')),
      [1, 2, 3, 4],
    );
  });
});

describe('filterRelevantClones comment-only edits', () => {
  const exists = () => true;
  // A clone whose span is mostly a swagger JSDoc block: only lines 1 and 10-12
  // carry tokens.
  const SOURCE = [
    'export class C extends Base {', // 1
    '  /**', // 2
    '   * @swagger', // 3
    '   *   patch:', // 4
    '   *     parameters:', // 5
    '   *       enum: [read, create]', // 6
    '   *     responses:', // 7
    '   *       200: ok', // 8
    '   */', // 9
    '  async handle(req, res) {', // 10
    '    return this.ok(res);', // 11
    '  }', // 12
  ].join('\n');

  const clone = {
    lines: 12,
    tokens: 104,
    firstFile: { name: '/repo/apps/api/src/edited.ts', start: 1, end: 12 },
    secondFile: { name: '/repo/apps/api/src/untouched.ts', start: 1, end: 12 },
  };
  const readFile = (file) => {
    if (file === 'apps/api/src/edited.ts') return SOURCE;
    throw new Error(`ENOENT: ${file}`);
  };
  const filter = (added) =>
    filterRelevantClones([clone], added, REPO_ROOT, ROOTS, exists, readFile);

  it('does NOT flag a pre-existing clone when the only added line is a comment', () => {
    const added = new Map([['apps/api/src/edited.ts', new Set([6])]]);
    assert.equal(filter(added).length, 0);
  });

  it('does NOT flag when the only added lines are blank', () => {
    const added = new Map([['apps/api/src/edited.ts', new Set([13])]]);
    assert.equal(filter(added).length, 0);
  });

  it('still flags when an added line carries real code', () => {
    const added = new Map([['apps/api/src/edited.ts', new Set([6, 11])]]);
    const relevant = filter(added);
    assert.equal(relevant.length, 1);
    assert.equal(relevant[0].changedSide, 'apps/api/src/edited.ts');
  });

  it('falls back to the line span when the file cannot be read', () => {
    const added = new Map([['apps/api/src/untouched.ts', new Set([4])]]);
    const relevant = filter(added);
    assert.equal(relevant.length, 1);
    assert.equal(relevant[0].changedSide, 'apps/api/src/untouched.ts');
  });
});

describe('renderMarkdown', () => {
  it('renders a pass summary with advisory %', () => {
    const md = renderMarkdown([], 2.18);
    assert.match(md, /✅ No duplication introduced/);
    assert.match(md, /2\.18%/);
  });

  it('lists relevant clones on failure', () => {
    const md = renderMarkdown(
      [
        {
          lines: 43,
          first: { file: 'apps/api/src/new-feature.ts', start: 10, end: 52 },
          second: { file: 'apps/api/src/old-service.ts', start: 100, end: 142 },
          changedSide: 'apps/api/src/new-feature.ts',
        },
      ],
      3.1,
    );
    assert.match(md, /❌ 1 clone\(s\) involve files changed/);
    assert.match(md, /new-feature\.ts`:10-52/);
    assert.match(md, /old-service\.ts`:100-142/);
  });

  it('renders clickable range permalinks with repo + sha', () => {
    const md = renderMarkdown(
      [
        {
          lines: 43,
          first: { file: 'apps/api/src/a.ts', start: 10, end: 52 },
          second: { file: 'apps/api/src/b.ts', start: 100, end: 142 },
          changedSide: 'apps/api/src/a.ts',
        },
      ],
      3.1,
      { repo: 'genesluna/buddy-client', sha: 'feed' },
    );
    assert.match(
      md,
      /\[`apps\/api\/src\/a\.ts`:10-52\]\(https:\/\/github\.com\/genesluna\/buddy-client\/blob\/feed\/apps\/api\/src\/a\.ts#L10-L52\)/,
    );
  });
});
