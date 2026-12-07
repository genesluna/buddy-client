#!/usr/bin/env node
// Diff-aware duplication: jscpd scans whole source roots (a clone's twin usually lives in unchanged
// code), and this keeps only the clones with a fragment on lines the PR added.
// Usage: node jscpd-diff.mjs --report jscpd-report.json --base origin/develop --root app
//          [--markdown-report report-jscpd.md] [--repo owner/name --sha <sha>]

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import { parseUnifiedDiff } from './diff-coverage.mjs';
import { rangeLink } from './gh-link.mjs';

const toPosix = (p) => p.replace(/\\/g, '/');

// 1-based lines with at least one non-comment, non-blank character. jscpd's tokenizer skips
// comments, so a clone's line span often covers comment blocks that matched zero tokens.
// When a line is ambiguous it counts as code rather than opening a phantom comment span.
export function codeLines(source) {
  const lines = String(source ?? '').split('\n');
  const result = new Set();
  let inBlock = false;
  let stringQuote = '';
  let escaped = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let hasCode = false;

    for (let c = 0; c < line.length; c++) {
      if (inBlock) {
        if (line.startsWith('*/', c)) {
          c += 1;
          inBlock = false;
        }
        continue;
      }

      if (stringQuote) {
        hasCode = true;

        if (escaped) {
          escaped = false;
          continue;
        }

        if (line[c] === '\\') {
          escaped = true;
          continue;
        }

        if (line[c] === stringQuote) {
          stringQuote = '';
        }
        continue;
      }

      if (line.startsWith('//', c)) break;
      if (line.startsWith('/*', c)) {
        inBlock = true;
        c += 1;
        continue;
      }
      if (line[c] === "'" || line[c] === '"' || line[c] === '`') {
        stringQuote = line[c];
        hasCode = true;
        escaped = false;
        continue;
      }
      if (!/\s/.test(line[c])) hasCode = true;
    }

    if (stringQuote !== '`') {
      stringQuote = '';
      escaped = false;
    }

    if (hasCode) result.add(i + 1);
  }
  return result;
}

// With `codeLineSet`, blank and comment-only added lines do not count: editing a comment cannot
// introduce token duplication.
export function rangeHasAddedLine(addedLines, start, end, codeLineSet) {
  if (!addedLines || !Number.isFinite(start) || !Number.isFinite(end)) return false;
  for (let line = start; line <= end; line++) {
    if (!addedLines.has(line)) continue;
    if (!codeLineSet || codeLineSet.has(line)) return true;
  }
  return false;
}

export function parseArgs(argv) {
  const args = {
    report: '',
    base: '',
    roots: [],
    repoRoot: process.cwd(),
    markdownReport: '',
    repo: '',
    sha: '',
  };
  for (let i = 0; i < argv.length; i++) {
    switch (argv[i]) {
      case '--report':
        args.report = argv[++i];
        break;
      case '--base':
        args.base = argv[++i];
        break;
      case '--root':
        args.roots.push(argv[++i]);
        break;
      case '--repo-root':
        args.repoRoot = argv[++i];
        break;
      case '--markdown-report':
        args.markdownReport = argv[++i];
        break;
      case '--repo':
        args.repo = argv[++i];
        break;
      case '--sha':
        args.sha = argv[++i];
        break;
      default:
        throw new Error(`Unknown argument: ${argv[i]}`);
    }
  }
  if (!args.report) throw new Error('Missing required --report <path>');
  if (!args.base) throw new Error('Missing required --base <ref>');
  return args;
}

export function normalizeClonePath(name, repoRoot, roots, fileExists) {
  const exists = fileExists ?? ((p) => existsSync(path.resolve(repoRoot, p)));
  if (path.isAbsolute(name)) {
    return toPosix(path.relative(repoRoot, name));
  }
  const posixName = toPosix(name);
  for (const root of roots) {
    const candidate = toPosix(path.relative(repoRoot, path.resolve(repoRoot, root, posixName)));
    if (exists(candidate)) return candidate;
  }
  const asRepoRel = toPosix(path.relative(repoRoot, path.resolve(repoRoot, posixName)));
  if (exists(asRepoRel)) return asRepoRel;
  return roots.length > 0
    ? toPosix(path.relative(repoRoot, path.resolve(repoRoot, roots[0], posixName)))
    : asRepoRel;
}

// A clone is relevant only when one of its fragments overlaps code lines the PR added. Editing an
// unrelated part of a file, or a comment inside a clone's span, must not resurrect a clone that
// already exists on the base.
export function filterRelevantClones(
  duplicates,
  addedByFile,
  repoRoot,
  roots,
  fileExists,
  readFile,
) {
  const read = readFile ?? ((file) => readFileSync(path.resolve(repoRoot, file), 'utf8'));
  const cache = new Map();

  // `undefined` means unreadable: fall back to the plain line-span check rather
  // than dropping a finding because of an I/O error.
  const codeLinesFor = (file) => {
    if (!cache.has(file)) {
      let set;
      try {
        set = codeLines(read(file));
      } catch {
        set = undefined;
      }
      cache.set(file, set);
    }
    return cache.get(file);
  };

  // Cheap span test first; only candidates pay for reading the file.
  const isRelevantSide = (file, fragment) => {
    const added = addedByFile.get(file);
    if (!rangeHasAddedLine(added, fragment?.start, fragment?.end)) return false;
    return rangeHasAddedLine(added, fragment?.start, fragment?.end, codeLinesFor(file));
  };

  const relevant = [];
  for (const clone of duplicates) {
    const first = normalizeClonePath(clone.firstFile?.name ?? '', repoRoot, roots, fileExists);
    const second = normalizeClonePath(clone.secondFile?.name ?? '', repoRoot, roots, fileExists);
    const firstHit = isRelevantSide(first, clone.firstFile);
    const secondHit = isRelevantSide(second, clone.secondFile);
    if (firstHit || secondHit) {
      relevant.push({
        lines: clone.lines,
        tokens: clone.tokens,
        first: { file: first, start: clone.firstFile?.start, end: clone.firstFile?.end },
        second: { file: second, start: clone.secondFile?.start, end: clone.secondFile?.end },
        changedSide: firstHit ? first : second,
      });
    }
  }
  relevant.sort((a, b) => b.lines - a.lines);
  return relevant;
}

export function renderMarkdown(relevant, globalPct, { repo = '', sha = '' } = {}) {
  const passed = relevant.length === 0;
  const icon = passed ? '✅' : '❌';
  const pct = typeof globalPct === 'number' ? globalPct.toFixed(2) : 'n/a';
  const lines = [
    '## 🧬 Duplication (diff-aware)',
    '',
    `${icon} ${
      passed
        ? 'No duplication introduced by this PR.'
        : `${relevant.length} clone(s) involve files changed in this PR. Click a location to jump to the lines.`
    }`,
    '',
    `<sub>Whole-repo duplication: ${pct}% (advisory).</sub>`,
  ];

  if (!passed) {
    lines.push('', '| Changed file | Duplicates | Lines |', '| --- | --- | --- |');
    for (const c of relevant) {
      const a = rangeLink(repo, sha, c.first.file, c.first.start, c.first.end);
      const b = rangeLink(repo, sha, c.second.file, c.second.start, c.second.end);
      lines.push(`| ${a} | ${b} | ${c.lines} |`);
    }
  }
  return lines.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const repoRoot = path.resolve(args.repoRoot);

  const reportPath = path.resolve(repoRoot, args.report);
  if (!existsSync(reportPath)) {
    console.error(`jscpd report not found: ${args.report}`);
    process.exit(2);
  }
  let report;
  try {
    report = JSON.parse(readFileSync(reportPath, 'utf8'));
  } catch (error) {
    console.error(`jscpd report is not valid JSON: ${error.message}`);
    process.exit(2);
  }
  const duplicates = report.duplicates ?? [];
  const globalPct = report.statistics?.total?.percentage;

  let addedByFile;
  try {
    const diffText = execFileSync(
      'git',
      [
        '-c',
        'core.quotePath=false',
        'diff',
        '--unified=0',
        '--no-color',
        '--diff-filter=d',
        `${args.base}...HEAD`,
      ],
      { cwd: repoRoot, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 },
    );
    addedByFile = parseUnifiedDiff(diffText);
  } catch (error) {
    console.error(`Failed to compute git diff against ${args.base}: ${error.message}`);
    process.exit(2);
  }

  const relevant = filterRelevantClones(duplicates, addedByFile, repoRoot, args.roots);
  const markdown = renderMarkdown(relevant, globalPct, { repo: args.repo, sha: args.sha });
  console.log(markdown);
  if (args.markdownReport) {
    writeFileSync(path.resolve(repoRoot, args.markdownReport), markdown + '\n');
  }

  process.exit(relevant.length === 0 ? 0 : 1);
}

if (process.argv[1]?.endsWith('jscpd-diff.mjs')) {
  main();
}
