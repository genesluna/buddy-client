import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { fileLink, rangeLink } from './gh-link.mjs';

const REPO = 'genesluna/buddy-client';
const SHA = 'abc123';

describe('fileLink', () => {
  it('builds a clickable single-line permalink', () => {
    assert.equal(
      fileLink(REPO, SHA, 'apps/api/src/a.ts', 42),
      '[`apps/api/src/a.ts`:42](https://github.com/genesluna/buddy-client/blob/abc123/apps/api/src/a.ts#L42)',
    );
  });

  it('falls back to plain text without repo/sha', () => {
    assert.equal(fileLink('', '', 'apps/api/src/a.ts', 42), '`apps/api/src/a.ts`:42');
  });
});

describe('rangeLink', () => {
  it('builds a line-range permalink', () => {
    assert.equal(
      rangeLink(REPO, SHA, 'apps/api/src/a.ts', 10, 22),
      '[`apps/api/src/a.ts`:10-22](https://github.com/genesluna/buddy-client/blob/abc123/apps/api/src/a.ts#L10-L22)',
    );
  });

  it('collapses a single-line range to one anchor', () => {
    assert.match(rangeLink(REPO, SHA, 'a.ts', 5, 5), /#L5\)$/);
  });

  it('falls back to plain text without repo/sha', () => {
    assert.equal(rangeLink('', '', 'a.ts', 5, 9), '`a.ts`:5-9');
  });
});
