import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';

import { DEFAULTS, loadConfig, parseProperties, toEnv } from './load-config.mjs';

function writeProps(content) {
  const dir = mkdtempSync(path.join(tmpdir(), 'qg-cfg-'));
  const file = path.join(dir, 'quality-gate.properties');
  writeFileSync(file, content);
  return file;
}

describe('parseProperties', () => {
  it('parses key=value and ignores comments and blank lines', () => {
    const p = parseProperties(
      '# comment\n\nqualitygate.enforce=true\n  # indented comment\nqualitygate.x=1',
    );
    assert.equal(p['qualitygate.enforce'], 'true');
    assert.equal(p['qualitygate.x'], '1');
    assert.equal(Object.keys(p).length, 2);
  });

  it('joins `\\`-continued multi-line list values, trimming indentation', () => {
    const p = parseProperties('qualitygate.coverage.exclusions=a,\\\n  b,\\\n  c');
    assert.equal(p['qualitygate.coverage.exclusions'], 'a,b,c');
  });

  it('keeps a continued value that reaches end of file without a final line', () => {
    const p = parseProperties('qualitygate.coverage.exclusions=a,\\\n  b,\\');
    assert.equal(p['qualitygate.coverage.exclusions'], 'a,b,');
  });

  it('trims surrounding whitespace from key and value', () => {
    const p = parseProperties('  qualitygate.coverage.threshold = 75 ');
    assert.equal(p['qualitygate.coverage.threshold'], '75');
  });
});

describe('loadConfig', () => {
  it('returns the built-in defaults when no file exists', () => {
    assert.deepEqual(loadConfig('/no/such/quality-gate.properties'), DEFAULTS);
  });

  it('overlays file values over defaults and ignores non-qualitygate keys', () => {
    const cfg = loadConfig(writeProps('qualitygate.coverage.threshold=90\nsonar.other=ignored\n'));
    assert.equal(cfg['coverage.threshold'], '90');
    assert.equal(cfg['smells.cognitiveComplexity'], '15');
    assert.equal(cfg['sonar.other'], undefined);
  });
});

describe('toEnv', () => {
  it('emits QG_* names and converts comma lists to space-separated', () => {
    const env = toEnv(loadConfig(writeProps('qualitygate.sast.configs=p/a, p/b ,p/c')));
    assert.equal(env.QG_SAST_CONFIGS, 'p/a p/b p/c');
    assert.equal(env.QG_COVERAGE_THRESHOLD, '60');
    assert.equal(env.QG_SMELLS_COMPLEXITY, '15');
  });

  it('passes scalar values (threshold, enforce) through untouched', () => {
    const env = toEnv({ ...DEFAULTS, 'coverage.threshold': '70', enforce: 'true' });
    assert.equal(env.QG_COVERAGE_THRESHOLD, '70');
    assert.equal(env.QG_ENFORCE, 'true');
  });

  it('makes patch coverage blocking unless the file says exactly false', () => {
    assert.equal(toEnv(DEFAULTS).QG_COVERAGE_BLOCKING, 'true');
    assert.equal(
      toEnv({ ...DEFAULTS, 'coverage.blocking': ' FALSE ' }).QG_COVERAGE_BLOCKING,
      'false',
    );
    assert.equal(toEnv({ ...DEFAULTS, 'coverage.blocking': 'flase' }).QG_COVERAGE_BLOCKING, 'true');
  });
});
