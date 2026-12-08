import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  extractFindings,
  normalizeUri,
  parseArgs,
  renderMarkdown,
  toAnnotations,
} from './semgrep-report.mjs';

const REPO_ROOT = '/repo';
const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'semgrep-report.mjs');

// content === null → omit the --in file entirely (missing-file case).
function runScript(content) {
  const dir = mkdtempSync(path.join(tmpdir(), 'qg-semgrep-'));
  const inFile = path.join(dir, 'semgrep.sarif');
  const outFile = path.join(dir, 'report.md');
  if (content !== null) writeFileSync(inFile, content);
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

const SARIF = {
  runs: [
    {
      results: [
        {
          ruleId: 'javascript.express.security.audit.xss',
          level: 'error',
          message: { text: 'Detected XSS sink.\nSecond line.' },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: '/src/apps/api/src/a.ts' },
                region: { startLine: 42 },
              },
            },
          ],
        },
        {
          ruleId: 'typescript.lang.security.audit.cookie',
          level: 'warning',
          message: { text: 'Insecure cookie.' },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: '/src/apps/web/src/b.ts' },
                region: { startLine: 7 },
              },
            },
          ],
        },
      ],
    },
  ],
};

describe('parseArgs', () => {
  it('parses flags and requires --in', () => {
    assert.equal(parseArgs(['--in', 's.sarif']).in, 's.sarif');
    assert.throws(() => parseArgs(['--repo-root', '.']), /Missing required --in/);
  });
});

describe('normalizeUri', () => {
  it('strips the /src container prefix', () => {
    assert.equal(normalizeUri('/src/apps/api/src/a.ts', REPO_ROOT, '/src'), 'apps/api/src/a.ts');
  });
  it('leaves an already-relative path', () => {
    assert.equal(normalizeUri('apps/api/src/a.ts', REPO_ROOT, '/src'), 'apps/api/src/a.ts');
  });
  it('relativizes an absolute path outside the prefix', () => {
    assert.equal(normalizeUri('/repo/apps/api/src/a.ts', REPO_ROOT, '/nope'), 'apps/api/src/a.ts');
  });
  it('strips a file:// scheme', () => {
    assert.equal(normalizeUri('file:///src/x.ts', REPO_ROOT, '/src'), 'x.ts');
  });
});

describe('extractFindings', () => {
  it('flattens results with normalized paths', () => {
    const f = extractFindings(SARIF, REPO_ROOT, '/src');
    assert.equal(f.length, 2);
    assert.equal(f[0].file, 'apps/api/src/a.ts');
    assert.equal(f[0].line, 42);
    assert.equal(f[0].rule, 'javascript.express.security.audit.xss');
    assert.equal(f[0].message, 'Detected XSS sink.');
  });
  it('returns [] for an empty sarif', () => {
    assert.deepEqual(extractFindings({ runs: [] }, REPO_ROOT, '/src'), []);
  });
});

describe('renderMarkdown', () => {
  it('renders a pass message with no findings', () => {
    assert.match(renderMarkdown([]), /✅ No security findings/);
  });
  it('renders a plain table and escapes pipes', () => {
    const md = renderMarkdown([
      { file: 'apps/api/src/a.ts', line: 42, rule: 'r', message: 'a | b' },
    ]);
    assert.match(md, /❌ \*\*1\*\* finding/);
    assert.match(md, /`apps\/api\/src\/a\.ts`:42/);
    assert.match(md, /a \\\| b/);
  });
  it('renders clickable permalinks with repo + sha', () => {
    const md = renderMarkdown([{ file: 'apps/api/src/a.ts', line: 42, rule: 'r', message: 'm' }], {
      repo: 'genesluna/buddy-client',
      sha: 'cafe',
    });
    assert.match(
      md,
      /\[`apps\/api\/src\/a\.ts`:42\]\(https:\/\/github\.com\/genesluna\/buddy-client\/blob\/cafe\/apps\/api\/src\/a\.ts#L42\)/,
    );
  });
  it('escapes < in messages so a finding cannot break the comment HTML', () => {
    const md = renderMarkdown([{ file: 'a.ts', line: 1, rule: 'r', message: 'x </details> y' }]);
    assert.match(md, /&lt;\/details>/);
    assert.doesNotMatch(md, /<\/details>/);
  });

  it('renders ALL findings (no truncation)', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({
      file: 'a.ts',
      line: i + 1,
      rule: 'r',
      message: 'm',
    }));
    const md = renderMarkdown(many);
    assert.doesNotMatch(md, /more\./);
    assert.equal((md.match(/`a\.ts`:/g) ?? []).length, 40);
  });
});

describe('toAnnotations', () => {
  it('emits one ::error annotation per finding with file/line/col/title', () => {
    const out = toAnnotations([
      { file: 'apps/api/src/a.ts', line: 42, col: 7, rule: 'js.xss', message: 'Detected XSS' },
    ]);
    assert.equal(out.length, 1);
    assert.equal(
      out[0],
      '::error file=apps/api/src/a.ts,line=42,col=7,title=js.xss::Detected XSS (js.xss)',
    );
  });

  it('defaults line and col to 1 when absent/empty', () => {
    const out = toAnnotations([{ file: 'x.ts', line: '', rule: 'r', message: 'm' }]);
    assert.match(out[0], /file=x\.ts,line=1,col=1/);
  });
});

describe('main() tool-error handling (integration)', () => {
  it('exits non-zero with a tool-error report when the SARIF file is missing', () => {
    const { exitCode, markdown } = runScript(null);
    assert.equal(exitCode, 1);
    assert.match(markdown, /tool error/i);
  });

  it('exits non-zero on an empty SARIF file', () => {
    const { exitCode, markdown } = runScript('');
    assert.equal(exitCode, 1);
    assert.match(markdown, /tool error/i);
  });

  it('exits non-zero on malformed SARIF', () => {
    const { exitCode, markdown } = runScript('not json {');
    assert.equal(exitCode, 1);
    assert.match(markdown, /tool error/i);
  });

  it('exits 0 with no findings on a valid empty SARIF document', () => {
    const { exitCode, markdown } = runScript('{"runs":[{"results":[]}]}');
    assert.equal(exitCode, 0);
    assert.match(markdown, /✅ No security findings/);
  });
});

describe('failed Semgrep runs', () => {
  it('fails as a tool error when the SARIF invocation did not succeed, even with no findings', () => {
    const sarif = JSON.stringify({
      runs: [
        {
          results: [],
          invocations: [
            {
              executionSuccessful: false,
              toolExecutionNotifications: [{ message: { text: 'rule download failed' } }],
            },
          ],
        },
      ],
    });
    const { exitCode, markdown } = runScript(sarif);
    assert.equal(exitCode, 1);
    assert.match(markdown, /tool error/);
    assert.match(markdown, /rule download failed/);
  });
});
