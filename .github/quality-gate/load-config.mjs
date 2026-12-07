#!/usr/bin/env node
// Reads quality-gate.properties and prints one QG_*=value line per setting.
// Usage: node load-config.mjs [--file quality-gate.properties] [--github-env]

import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const PREFIX = 'qualitygate.';

export const DEFAULTS = {
  'coverage.threshold': '60',
  'coverage.blocking': 'true',
  'coverage.sourceRoots': 'app',
  'coverage.exclusions': '',
  'smells.globs': '*.ts,*.tsx',
  'smells.cognitiveComplexity': '15',
  'duplication.paths': 'app',
  'sast.configs': 'p/typescript,p/javascript,p/security-audit',
  'sast.paths': 'app,scripts,.github/workflows',
  enforce: 'false',
};

export function parseProperties(text) {
  const entries = {};
  let buffer = null;

  const commit = () => {
    const eq = buffer.indexOf('=');
    if (eq !== -1) entries[buffer.slice(0, eq).trim()] = buffer.slice(eq + 1).trim();
    buffer = null;
  };

  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (buffer === null) {
      const trimmed = line.replace(/^\s+/, '');
      if (trimmed === '' || trimmed.startsWith('#')) continue;
      buffer = trimmed;
    } else {
      buffer += line.trim();
    }

    if (buffer.endsWith('\\')) {
      buffer = buffer.slice(0, -1);
      continue;
    }
    commit();
  }
  if (buffer !== null) commit();
  return entries;
}

export function loadConfig(filePath) {
  const config = { ...DEFAULTS };
  if (filePath && existsSync(filePath)) {
    const props = parseProperties(readFileSync(filePath, 'utf8'));
    for (const [key, value] of Object.entries(props)) {
      if (key.startsWith(PREFIX)) config[key.slice(PREFIX.length)] = value;
    }
  }
  return config;
}

const toSpaceList = (s) =>
  String(s ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean)
    .join(' ');

// A typo must not turn a blocking check into a warning, so only an explicit `false` relaxes it.
const blockingUnlessFalse = (s) =>
  String(s ?? '')
    .trim()
    .toLowerCase() === 'false'
    ? 'false'
    : 'true';

export function toEnv(config) {
  return {
    QG_COVERAGE_THRESHOLD: config['coverage.threshold'],
    QG_COVERAGE_BLOCKING: blockingUnlessFalse(config['coverage.blocking']),
    QG_COVERAGE_SOURCE_ROOTS: toSpaceList(config['coverage.sourceRoots']),
    QG_COVERAGE_EXCLUSIONS: toSpaceList(config['coverage.exclusions']),
    QG_SMELLS_GLOBS: toSpaceList(config['smells.globs']),
    QG_SMELLS_COMPLEXITY: config['smells.cognitiveComplexity'],
    QG_DUPLICATION_PATHS: toSpaceList(config['duplication.paths']),
    QG_SAST_CONFIGS: toSpaceList(config['sast.configs']),
    QG_SAST_PATHS: toSpaceList(config['sast.paths']),
    QG_ENFORCE: config['enforce'],
  };
}

function main() {
  const argv = process.argv.slice(2);
  const fileIdx = argv.indexOf('--file');
  const filePath = fileIdx !== -1 ? argv[fileIdx + 1] : 'quality-gate.properties';

  const env = toEnv(loadConfig(filePath));
  // A newline in a value would inject extra variables into $GITHUB_ENV.
  const lines = Object.entries(env).map(
    ([k, v]) => `${k}=${String(v ?? '').replace(/[\r\n]+/g, ' ')}`,
  );

  if (argv.includes('--github-env') && process.env.GITHUB_ENV) {
    appendFileSync(process.env.GITHUB_ENV, lines.join('\n') + '\n');
  }
  for (const line of lines) console.log(line);
}

if (process.argv[1]?.endsWith('load-config.mjs')) {
  main();
}
