#!/usr/bin/env node
// Builds the Quality Gate PR comment from RESULT_<LANE> env vars and reports/report-<lane>.md,
// and decides the exit code: with --enforce true it exits 1 when a blocking lane failed.
//
// Lane results: success | warning | failure | skipped | cancelled. Only an explicit `success`
// passes a blocking lane, plus `warning` from the coverage lane (patch coverage below the threshold
// with coverage.blocking=false). Anything else, including skipped, cancelled or a missing result,
// means the lane did not measure and blocks.
//
// Usage: node build-comment.mjs --enforce <true|false> --out reports/summary.md

import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export function lanes(env = process.env) {
  const threshold = env.QG_COVERAGE_THRESHOLD || '60';
  const coverageNote =
    env.QG_COVERAGE_BLOCKING === 'false' ? ', below it only warns' : ', below it fails';
  return [
    {
      key: 'coverage',
      label: `Tests and patch coverage (changed lines ≥ ${threshold}%${coverageNote})`,
      blocking: true,
    },
    { key: 'sonar', label: 'Code smells & cognitive complexity', blocking: true },
    { key: 'jscpd', label: 'Duplication (diff-aware)', blocking: true },
    { key: 'semgrep', label: 'Security (Semgrep SAST)', blocking: true },
  ];
}

export function parseArgs(argv) {
  const args = { enforce: false, out: '' };
  for (let i = 0; i < argv.length; i++) {
    // `True`, `TRUE` or ` true ` from the config or the repo variable must still enforce.
    if (argv[i] === '--enforce') args.enforce = String(argv[++i]).trim().toLowerCase() === 'true';
    else if (argv[i] === '--out') args.out = argv[++i];
    else throw new Error(`Unknown argument: ${argv[i]}`);
  }
  return args;
}

function icon(result, blocking) {
  if (result === 'success') return '✅ pass';
  if (result === 'warning') return '⚠️ warning (does not block)';
  if (result === 'failure') return blocking ? '❌ fail' : '⚠️ findings';
  if (result === 'skipped') return '⏭️ skipped';
  return `⚠️ ${result ?? 'unknown'}`;
}

function readReport(key) {
  const path = `reports/report-${key}.md`;
  if (!existsSync(path)) return '';
  return readFileSync(path, 'utf8').trim();
}

// GitHub rejects comments over 65536 characters. Cut at a clean boundary and close any
// <details> left open so the markdown stays valid.
export function truncateForGitHub(body, max = 60000) {
  if (body.length <= max) return body;
  const detailsEnd = body.lastIndexOf('</details>', max);
  let cut = detailsEnd !== -1 ? detailsEnd + '</details>'.length : body.lastIndexOf('\n', max);
  if (cut <= 0) cut = max;
  let out = body.slice(0, cut);
  const opened = (out.match(/<details/g) ?? []).length;
  const closed = (out.match(/<\/details>/g) ?? []).length;
  out += '</details>'.repeat(Math.max(0, opened - closed));
  return (
    out +
    "\n\n> [!NOTE]\n> Comment truncated to fit GitHub's size limit. See the lane job logs for the complete list."
  );
}

export function collectLaneResults(env = process.env) {
  const rows = [];
  const details = [];
  let blockingFailure = false;
  let warning = false;

  for (const lane of lanes(env)) {
    const result = env[`RESULT_${lane.key.toUpperCase()}`] ?? 'unknown';
    const passed = result === 'success' || (lane.key === 'coverage' && result === 'warning');
    if (lane.blocking && !passed) blockingFailure = true;
    if (result === 'warning') warning = true;
    rows.push(`| ${lane.label} | ${icon(result, lane.blocking)} |`);

    const report = readReport(lane.key);
    if (report) {
      const open = result === 'failure' || result === 'warning' ? ' open' : '';
      details.push(`<details${open}>\n<summary>${lane.label}</summary>\n\n${report}\n\n</details>`);
    }
  }

  return { rows, details, blockingFailure, warning };
}

export function buildBanner(blockingFailure, enforce, warning = false) {
  if (blockingFailure && enforce) {
    return '> [!CAUTION]\n> Quality gate failed: one or more blocking checks did not pass.';
  }
  if (blockingFailure) {
    return '> [!WARNING]\n> Blocking checks have findings. The gate is in warn mode, so this does **not** block the merge.';
  }
  if (warning) {
    return '> [!NOTE]\n> All blocking checks passed. Patch coverage is below the threshold, which is a warning only and does not block the merge.';
  }
  return '> [!NOTE]\n> All blocking checks passed.';
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const mode = args.enforce ? '**enforcing**' : '**warn mode** (not blocking merges)';
  const { rows, details, blockingFailure, warning } = collectLaneResults();
  const banner = buildBanner(blockingFailure, args.enforce, warning);

  const body = [
    '## 🛡️ Quality Gate',
    '',
    `Mode: ${mode}`,
    '',
    banner,
    '',
    '| Check | Result |',
    '| --- | --- |',
    ...rows,
    '',
    ...details,
    '',
    '<sub>Configured in `quality-gate.properties` and `.github/quality-gate/`. Run it locally with `pnpm qg`.</sub>',
  ].join('\n');

  const out = truncateForGitHub(body);

  if (args.out) writeFileSync(args.out, out + '\n');
  else process.stdout.write(out + '\n');

  process.exit(args.enforce && blockingFailure ? 1 : 0);
}

if (process.argv[1]?.endsWith('build-comment.mjs')) {
  main();
}
