// GitHub blob permalinks for the report tables; plain code text when repo or sha are unknown
// (local runs).

export function fileLink(repo, sha, file, line, label) {
  const text = label ?? `\`${file}\`:${line}`;
  if (!repo || !sha || !file) return text;
  return `[${text}](https://github.com/${repo}/blob/${sha}/${file}#L${line})`;
}

export function rangeLink(repo, sha, file, start, end, label) {
  const text = label ?? `\`${file}\`:${start}-${end}`;
  if (!repo || !sha || !file) return text;
  const fragment = end && end !== start ? `#L${start}-L${end}` : `#L${start}`;
  return `[${text}](https://github.com/${repo}/blob/${sha}/${file}${fragment})`;
}
