#!/usr/bin/env node
// Turns Semgrep SARIF into the security report table and, with --github-annotations, `::error`
// lines. Exits 1 when there are findings.
// Usage: node semgrep-report.mjs --in semgrep.sarif --repo-root . --markdown-out report-semgrep.md

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { fileLink } from './gh-link.mjs';

const toPosix = (p) => p.replace(/\\/g, '/');

export function parseArgs(argv) {
  const args = {
    in: '',
    repoRoot: process.cwd(),
    srcPrefix: '/src',
    markdownOut: '',
    repo: '',
    sha: '',
    annotate: false,
  };
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case '--in':
        args.in = argv[++i];
        break;
      case '--repo-root':
        args.repoRoot = argv[++i];
        break;
      case '--src-prefix':
        args.srcPrefix = argv[++i];
        break;
      case '--markdown-out':
        args.markdownOut = argv[++i];
        break;
      case '--repo':
        args.repo = argv[++i];
        break;
      case '--sha':
        args.sha = argv[++i];
        break;
      case '--github-annotations':
        args.annotate = true;
        break;
      default:
        throw new Error(`Unknown argument: ${argv[i]}`);
    }
  }
  if (!args.in) throw new Error('Missing required --in <sarif>');
  return args;
}

export function normalizeUri(uri, repoRoot, srcPrefix = '/src') {
  const p = toPosix(uri ?? '').replace(/^file:\/\//, '');
  const prefix = toPosix(srcPrefix).replace(/\/$/, '');
  let rel;
  if (prefix && (p === prefix || p.startsWith(prefix + '/'))) {
    rel = p.slice(prefix.length + 1);
  } else if (path.isAbsolute(p)) {
    rel = toPosix(path.relative(repoRoot, p));
  } else {
    rel = p;
  }
  // A path outside the repo cannot map to the diff, so fall back to the basename.
  if (!rel || rel.startsWith('../')) return p.split('/').pop() ?? rel;
  return rel;
}

export function extractFindings(sarif, repoRoot, srcPrefix) {
  const findings = [];
  for (const run of sarif.runs ?? []) {
    for (const result of run.results ?? []) {
      const loc = result.locations?.[0]?.physicalLocation;
      findings.push({
        file: normalizeUri(loc?.artifactLocation?.uri, repoRoot, srcPrefix),
        line: loc?.region?.startLine ?? '',
        col: loc?.region?.startColumn ?? 1,
        rule: result.ruleId ?? '',
        level: result.level ?? 'error',
        message: (result.message?.text ?? '').split('\n')[0],
      });
    }
  }
  return findings;
}

/** A SARIF run whose invocation did not succeed measured nothing, even with zero results. */
export function failedInvocations(sarif) {
  const failures = [];
  for (const run of sarif.runs ?? []) {
    for (const invocation of run.invocations ?? []) {
      if (invocation.executionSuccessful === false) {
        const notes = (invocation.toolExecutionNotifications ?? [])
          .map((n) => n.message?.text)
          .filter(Boolean);
        failures.push(notes.join(' ') || 'executionSuccessful=false');
      }
    }
  }
  return failures;
}

const escapeData = (s) =>
  String(s ?? '')
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A');
const escapeProp = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

export function toAnnotations(findings) {
  return findings.map((f) => {
    const file = escapeProp(f.file ?? '');
    const line = f.line || 1;
    const col = f.col || 1;
    const message = escapeData(`${f.message ?? ''}${f.rule ? ` (${f.rule})` : ''}`);
    return `::error file=${file},line=${line},col=${col},title=${escapeProp(f.rule ?? '')}::${message}`;
  });
}

export function renderMarkdown(findings, { repo = '', sha = '' } = {}) {
  const lines = ['## 🔒 Security (Semgrep SAST)', ''];
  if (findings.length === 0) {
    lines.push('✅ No security findings in the changed code.');
    return lines.join('\n');
  }
  lines.push(
    `❌ **${findings.length}** finding(s). Click a location to jump to the line.`,
    '',
    '| Location | Rule | Finding |',
    '| --- | --- | --- |',
  );
  for (const f of findings) {
    const message = (f.message ?? '').replace(/</g, '&lt;').replace(/\|/g, '\\|');
    lines.push(`| ${fileLink(repo, sha, f.file, f.line)} | \`${f.rule}\` | ${message} |`);
  }
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(args.repoRoot);

  const heading = '## 🔒 Security (Semgrep SAST)';
  const toolError = (message) => {
    if (args.markdownOut) {
      writeFileSync(
        args.markdownOut,
        `${heading}\n\n> [!WARNING]\n> ${message}. This is a tool error, not a finding. See the job logs.\n`,
      );
    }
    console.error(`semgrep-report: ${message}`);
    process.exit(1);
  };

  // A clean scan still emits a SARIF document, so a missing or empty file means Semgrep failed.
  const raw = existsSync(args.in) ? readFileSync(args.in, 'utf8').trim() : '';
  if (!raw) toolError('Semgrep produced no SARIF output');

  let sarif;
  try {
    sarif = JSON.parse(raw);
  } catch (error) {
    toolError(`Semgrep SARIF was not valid JSON: ${error.message}`);
  }

  const failed = failedInvocations(sarif);
  if (failed.length > 0) toolError(`Semgrep reported a failed run: ${failed.join('; ')}`);

  const findings = extractFindings(sarif, repoRoot, args.srcPrefix);
  if (args.markdownOut) {
    writeFileSync(
      args.markdownOut,
      renderMarkdown(findings, { repo: args.repo, sha: args.sha }) + '\n',
    );
  }
  if (args.annotate) {
    for (const annotation of toAnnotations(findings)) console.log(annotation);
  }

  console.error(`semgrep: ${findings.length} finding(s).`);
  process.exit(findings.length > 0 ? 1 : 0);
}

if (process.argv[1]?.endsWith('semgrep-report.mjs')) {
  main();
}
