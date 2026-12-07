import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  parseArgs,
  relativizeDiagnostics,
  renderMarkdown,
  toAnnotations,
} from './eslint-report.mjs';

const REPO_ROOT = '/repo';
const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'eslint-report.mjs');

function runScript(inputContent) {
  const dir = mkdtempSync(path.join(tmpdir(), 'qg-eslint-'));
  const inFile = path.join(dir, 'raw.rdjson');
  const outFile = path.join(dir, 'report.md');
  writeFileSync(inFile, inputContent);
  let exitCode = 0;
  try {
    execFileSync(process.execPath, [SCRIPT, '--in', inFile, '--markdown-out', outFile], {
      stdio: 'pipe',
    });
  } catch (error) {
    exitCode = error.status ?? 1;
  }
  return { exitCode, markdown: readFileSync(outFile, 'utf8') };
}

describe('parseArgs', () => {
  it('parses flags', () => {
    const a = parseArgs(['--in', 'x.rdjson', '--repo-root', '.', '--markdown-out', 'out.md']);
    assert.equal(a.in, 'x.rdjson');
    assert.equal(a.markdownOut, 'out.md');
  });
  it('requires --in', () => {
    assert.throws(() => parseArgs(['--repo-root', '.']), /Missing required --in/);
  });
});

describe('relativizeDiagnostics', () => {
  it('converts absolute paths to repo-root-relative posix', () => {
    const rd = {
      diagnostics: [
        {
          message: 'x',
          code: { value: 'sonarjs/cognitive-complexity' },
          location: { path: '/repo/apps/api/src/a.ts', range: { start: { line: 10 } } },
        },
      ],
    };
    const out = relativizeDiagnostics(rd, REPO_ROOT);
    assert.equal(out.diagnostics[0].location.path, 'apps/api/src/a.ts');
    assert.equal(out.diagnostics[0].location.range.start.line, 10);
  });

  it('handles empty diagnostics', () => {
    assert.deepEqual(relativizeDiagnostics({ diagnostics: [] }, REPO_ROOT).diagnostics, []);
  });
});

describe('renderMarkdown', () => {
  it('renders a clean pass message when there are no findings', () => {
    const md = renderMarkdown([]);
    assert.match(md, /✅ No code smells/);
  });

  it('renders a plain table (no repo/sha) with location, rule and message', () => {
    const md = renderMarkdown([
      {
        message:
          'Refactor this function to reduce its Cognitive Complexity from 17 to the 15 allowed',
        code: { value: 'sonarjs/cognitive-complexity' },
        location: { path: 'apps/api/src/a.ts', range: { start: { line: 1393 } } },
      },
    ]);
    assert.match(md, /❌ \*\*1\*\* issue/);
    assert.match(
      md,
      /\| `apps\/api\/src\/a\.ts`:1393 \| `sonarjs\/cognitive-complexity` \| Refactor this function/,
    );
  });

  it('renders clickable permalinks when repo + sha are provided', () => {
    const md = renderMarkdown(
      [
        {
          message: 'x',
          code: { value: 'sonarjs/x' },
          location: { path: 'apps/api/src/a.ts', range: { start: { line: 12 } } },
        },
      ],
      { repo: 'genesluna/buddy-client', sha: 'deadbeef' },
    );
    assert.match(
      md,
      /\[`apps\/api\/src\/a\.ts`:12\]\(https:\/\/github\.com\/genesluna\/buddy-client\/blob\/deadbeef\/apps\/api\/src\/a\.ts#L12\)/,
    );
  });

  it('escapes < in messages so a finding cannot break the comment HTML', () => {
    const md = renderMarkdown([
      {
        message: 'bad </details> injection',
        code: { value: 'r' },
        location: { path: 'a.ts', range: { start: { line: 1 } } },
      },
    ]);
    assert.match(md, /&lt;\/details>/);
    assert.doesNotMatch(md, /<\/details>/);
  });

  it('escapes pipes and renders ALL findings (no truncation)', () => {
    const many = Array.from({ length: 35 }, (_, i) => ({
      message: `msg | with pipe ${i}`,
      code: { value: 'sonarjs/x' },
      location: { path: 'a.ts', range: { start: { line: i + 1 } } },
    }));
    const md = renderMarkdown(many);
    assert.doesNotMatch(md, /more\./);
    assert.equal((md.match(/msg \\\| with pipe/g) ?? []).length, 35);
  });
});

describe('toAnnotations', () => {
  it('emits one ::error annotation per diagnostic, with file/line/col/title', () => {
    const out = toAnnotations([
      {
        message: 'Refactor this',
        code: { value: 'sonarjs/cognitive-complexity' },
        location: { path: 'apps/api/src/a.ts', range: { start: { line: 12, column: 3 } } },
      },
    ]);
    assert.equal(out.length, 1);
    assert.equal(
      out[0],
      '::error file=apps/api/src/a.ts,line=12,col=3,title=sonarjs/cognitive-complexity::Refactor this (sonarjs/cognitive-complexity)',
    );
  });

  it('escapes %, CR and newline in the message', () => {
    const out = toAnnotations([
      {
        message: 'a\nb 50%',
        code: { value: 'r' },
        location: { path: 'x.ts', range: { start: { line: 1, column: 1 } } },
      },
    ]);
    assert.match(out[0], /a%0Ab 50%25/);
  });

  it('defaults line and col to 1 when absent', () => {
    const out = toAnnotations([{ message: 'm', code: { value: 'r' }, location: { path: 'x.ts' } }]);
    assert.match(out[0], /file=x\.ts,line=1,col=1/);
  });
});

describe('main() tool-error handling (integration)', () => {
  it('exits non-zero with a tool-error report on malformed rdjson', () => {
    const { exitCode, markdown } = runScript('not json at all {');
    assert.equal(exitCode, 1);
    assert.match(markdown, /tool error/i);
  });

  it('exits non-zero on empty input (eslint produced nothing)', () => {
    const { exitCode, markdown } = runScript('');
    assert.equal(exitCode, 1);
    assert.match(markdown, /tool error/i);
  });

  it('exits 0 with no findings on a valid empty rdjson document', () => {
    const { exitCode, markdown } = runScript('{"source":{"name":"eslint"},"diagnostics":[]}');
    assert.equal(exitCode, 0);
    assert.match(markdown, /✅ No code smells/);
  });
});
