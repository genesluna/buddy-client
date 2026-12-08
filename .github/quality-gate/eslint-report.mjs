#!/usr/bin/env node
// Turns eslint rdjson into the smells report table and, with --github-annotations, `::error` lines.
// Exits 1 when there are findings.
// Usage: node eslint-report.mjs --in eslint-raw.rdjson --repo-root . --markdown-out report-sonar.md

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { fileLink } from './gh-link.mjs';

const toPosix = (p) => p.replace(/\\/g, '/');

export function parseArgs(argv) {
  const args = {
    in: '',
    repoRoot: process.cwd(),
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
  if (!args.in) throw new Error('Missing required --in <rdjson>');
  return args;
}

export function relativizeDiagnostics(rdjson, repoRoot) {
  const diagnostics = (rdjson.diagnostics ?? []).map((d) => {
    const p = d.location?.path;
    if (!p) return d;
    const rel = toPosix(path.relative(repoRoot, path.resolve(repoRoot, p)));
    return { ...d, location: { ...d.location, path: rel } };
  });
  return { ...rdjson, diagnostics };
}

export function renderMarkdown(diagnostics, { repo = '', sha = '' } = {}) {
  const lines = ['## 🧠 Code smells & cognitive complexity', ''];
  if (diagnostics.length === 0) {
    lines.push('✅ No code smells or complexity issues in the changed files.');
    return lines.join('\n');
  }

  lines.push(
    `❌ **${diagnostics.length}** issue(s) in the changed files. Click a location to jump to the line.`,
    '',
    '| Location | Rule | Issue |',
    '| --- | --- | --- |',
  );
  for (const d of diagnostics) {
    const file = d.location?.path ?? '';
    const line = d.location?.range?.start?.line ?? '';
    const rule = d.code?.value ?? '';
    const message = (d.message ?? '')
      .replace(/</g, '&lt;')
      .replace(/\|/g, '\\|')
      .replace(/\n/g, ' ');
    lines.push(`| ${fileLink(repo, sha, file, line)} | \`${rule}\` | ${message} |`);
  }
  return lines.join('\n');
}

const escapeData = (s) =>
  String(s ?? '')
    .replace(/%/g, '%25')
    .replace(/\r/g, '%0D')
    .replace(/\n/g, '%0A');
const escapeProp = (s) => escapeData(s).replace(/:/g, '%3A').replace(/,/g, '%2C');

// `::error` workflow commands annotate the diff inline without creating a separate check run.
export function toAnnotations(diagnostics) {
  return diagnostics.map((d) => {
    const file = escapeProp(d.location?.path ?? '');
    const line = d.location?.range?.start?.line ?? 1;
    const col = d.location?.range?.start?.column ?? 1;
    const rule = d.code?.value ?? '';
    const message = escapeData(`${d.message ?? ''}${rule ? ` (${rule})` : ''}`);
    return `::error file=${file},line=${line},col=${col},title=${escapeProp(rule)}::${message}`;
  });
}

const HEADING = '## 🧠 Code smells & cognitive complexity';

function toolErrorMarkdown(message) {
  return `${HEADING}\n\n> [!WARNING]\n> ${message}. This is a tool error, not a code finding. See the job logs.`;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(args.repoRoot);

  // eslint only runs when there are changed files and the rdjson formatter always emits a
  // document, so empty or invalid input means eslint itself failed. Never a silent pass.
  const raw = existsSync(args.in) ? readFileSync(args.in, 'utf8').trim() : '';
  if (!raw) {
    if (args.markdownOut)
      writeFileSync(args.markdownOut, toolErrorMarkdown('ESLint produced no output') + '\n');
    console.error('eslint-report: empty input, treating as a tool failure.');
    process.exit(1);
  }
  let rdjson;
  try {
    rdjson = JSON.parse(raw);
  } catch (error) {
    if (args.markdownOut)
      writeFileSync(
        args.markdownOut,
        toolErrorMarkdown('ESLint output was not valid rdjson') + '\n',
      );
    console.error(`eslint-report: invalid rdjson: ${error.message}`);
    process.exit(1);
  }

  const relativized = relativizeDiagnostics(rdjson, repoRoot);
  const count = relativized.diagnostics.length;

  if (args.markdownOut) {
    writeFileSync(
      args.markdownOut,
      renderMarkdown(relativized.diagnostics, { repo: args.repo, sha: args.sha }) + '\n',
    );
  }
  if (args.annotate) {
    for (const annotation of toAnnotations(relativized.diagnostics)) console.log(annotation);
  }

  console.error(`sonar-lint: ${count} issue(s) in changed files.`);
  process.exit(count > 0 ? 1 : 0);
}

if (process.argv[1]?.endsWith('eslint-report.mjs')) {
  main();
}
