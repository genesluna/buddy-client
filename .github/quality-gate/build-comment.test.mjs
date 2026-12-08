import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildBanner,
  collectLaneResults,
  lanes,
  parseArgs,
  truncateForGitHub,
} from './build-comment.mjs';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'build-comment.mjs');
const LANE_KEYS = ['COVERAGE', 'SONAR', 'JSCPD', 'SEMGREP'];

describe('parseArgs --enforce (never fail open)', () => {
  it('enforces on true case-insensitively, tolerating whitespace', () => {
    for (const v of ['true', 'True', 'TRUE', ' true ']) {
      assert.equal(parseArgs(['--enforce', v]).enforce, true, `expected enforce for "${v}"`);
    }
  });
  it('warns (false) on false/empty/unrecognized values', () => {
    for (const v of ['false', 'False', '', 'warn']) {
      assert.equal(parseArgs(['--enforce', v]).enforce, false, `expected warn for "${v}"`);
    }
  });
});

function setResults(results) {
  for (const key of LANE_KEYS) delete process.env[`RESULT_${key}`];
  for (const [key, value] of Object.entries(results)) process.env[`RESULT_${key}`] = value;
}

function runMain(results, enforce) {
  const env = { ...process.env };
  for (const key of LANE_KEYS) delete env[`RESULT_${key}`];
  for (const [key, value] of Object.entries(results)) env[`RESULT_${key}`] = value;
  const out = path.join(mkdtempSync(path.join(tmpdir(), 'qg-bc-')), 'summary.md');
  try {
    execFileSync(process.execPath, [SCRIPT, '--enforce', String(enforce), '--out', out], {
      env,
      stdio: 'pipe',
    });
    return 0;
  } catch (error) {
    return error.status ?? 1;
  }
}

describe('truncateForGitHub', () => {
  it('returns the body unchanged when under the limit', () => {
    assert.equal(truncateForGitHub('a short comment', 60000), 'a short comment');
  });

  it('closes a <details> left open by the cut (balanced tags)', () => {
    const body = '<details>\n<summary>lane</summary>\n\n' + 'x'.repeat(500);
    const out = truncateForGitHub(body, 60);
    const opened = (out.match(/<details/g) ?? []).length;
    const closed = (out.match(/<\/details>/g) ?? []).length;
    assert.equal(opened, closed);
    assert.match(out, /truncated/);
  });

  it('prefers cutting at a </details> boundary when present', () => {
    const body =
      '<details>\n<summary>a</summary>\nbody-a\n</details>\n' +
      '<details>\n<summary>b</summary>\n' +
      'y'.repeat(500);
    const out = truncateForGitHub(body, 60);
    const opened = (out.match(/<details/g) ?? []).length;
    const closed = (out.match(/<\/details>/g) ?? []).length;
    assert.equal(opened, closed);
  });
});

describe('collectLaneResults', () => {
  afterEach(() => {
    for (const key of LANE_KEYS) delete process.env[`RESULT_${key}`];
  });

  it('flags blockingFailure when a blocking lane fails', () => {
    setResults({ COVERAGE: 'success', SONAR: 'failure', JSCPD: 'success', SEMGREP: 'success' });
    const { rows, blockingFailure } = collectLaneResults();
    assert.equal(blockingFailure, true);
    assert.equal(rows.length, 4);
  });

  it('no blockingFailure when every lane passes', () => {
    setResults({ COVERAGE: 'success', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' });
    assert.equal(collectLaneResults().blockingFailure, false);
  });

  it('treats a coverage warning as non-blocking but flags it', () => {
    setResults({ COVERAGE: 'warning', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' });
    const { blockingFailure, warning, rows } = collectLaneResults();
    assert.equal(blockingFailure, false);
    assert.equal(warning, true);
    assert.match(rows[0], /does not block/);
  });

  it('still blocks when the coverage lane failed (a test suite failed)', () => {
    setResults({ COVERAGE: 'failure', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' });
    assert.equal(collectLaneResults().blockingFailure, true);
  });

  it('blocks when a lane was skipped, cancelled or never reported, since it measured nothing', () => {
    for (const result of ['skipped', 'cancelled', undefined]) {
      setResults({ COVERAGE: 'success', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' });
      if (result) process.env.RESULT_SEMGREP = result;
      else delete process.env.RESULT_SEMGREP;
      assert.equal(collectLaneResults().blockingFailure, true, String(result));
    }
  });

  it('only accepts a warning from the coverage lane', () => {
    setResults({ COVERAGE: 'success', SONAR: 'warning', JSCPD: 'success', SEMGREP: 'success' });
    assert.equal(collectLaneResults().blockingFailure, true);
  });
});

describe('buildBanner', () => {
  it('reports pass when nothing blocking failed', () => {
    assert.match(buildBanner(false, true), /All blocking checks passed/);
  });
  it('reports CAUTION in enforce mode on failure', () => {
    assert.match(buildBanner(true, true), /CAUTION/);
  });
  it('reports WARNING (not blocking) in warn mode on failure', () => {
    assert.match(buildBanner(true, false), /WARNING/);
  });
  it('says a low patch coverage does not block when only a warning is present', () => {
    assert.match(buildBanner(false, true, true), /warning only and does not block/);
  });
  it('lets a blocking failure win over a coverage warning', () => {
    assert.match(buildBanner(true, true, true), /CAUTION/);
  });
});

describe('main exit code: the gate pass/fail contract (integration)', () => {
  it('exits 1 in ENFORCE mode when a blocking lane failed', () => {
    assert.equal(
      runMain(
        { COVERAGE: 'failure', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' },
        true,
      ),
      1,
    );
  });
  it('exits 0 in WARN mode even when a blocking lane failed', () => {
    assert.equal(
      runMain(
        { COVERAGE: 'failure', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' },
        false,
      ),
      0,
    );
  });
  it('exits 0 in ENFORCE mode when patch coverage only warns', () => {
    assert.equal(
      runMain(
        { COVERAGE: 'warning', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' },
        true,
      ),
      0,
    );
  });
  it('exits 1 in ENFORCE mode when a smells, duplication or security lane failed', () => {
    for (const lane of ['SONAR', 'JSCPD', 'SEMGREP']) {
      const results = {
        COVERAGE: 'warning',
        SONAR: 'success',
        JSCPD: 'success',
        SEMGREP: 'success',
      };
      results[lane] = 'failure';
      assert.equal(runMain(results, true), 1, `expected ${lane} failure to block`);
    }
  });
  it('exits 0 in ENFORCE mode when every lane passes', () => {
    assert.equal(
      runMain(
        { COVERAGE: 'success', SONAR: 'success', JSCPD: 'success', SEMGREP: 'success' },
        true,
      ),
      0,
    );
  });
});

describe('lanes', () => {
  it('derives the coverage label from the configured threshold and blocking mode', () => {
    const [coverage] = lanes({ QG_COVERAGE_THRESHOLD: '70', QG_COVERAGE_BLOCKING: 'false' });
    assert.match(coverage.label, /≥ 70%/);
    assert.match(coverage.label, /only warns/);
    assert.match(lanes({ QG_COVERAGE_BLOCKING: 'true' })[0].label, /fails/);
  });
});
