/* eslint-disable jsdoc/require-jsdoc */
import { describe, it, expect } from 'vitest';
import { selectChangesets, splitChangeset, type ChangesetLike } from './split-changesets';

const cs = (id: string, releases: { name: string; type: string }[]): ChangesetLike => ({
  id,
  summary: `summary for ${id}`,
  releases,
});

describe('splitChangeset', () => {
  it('produces one single-package changeset per release, preserving summary and bump type', () => {
    const source = cs('multi', [
      { name: '@x/a', type: 'minor' },
      { name: '@x/b', type: 'patch' },
    ]);

    expect(splitChangeset(source)).toEqual([
      { summary: 'summary for multi', releases: [{ name: '@x/a', type: 'minor' }] },
      { summary: 'summary for multi', releases: [{ name: '@x/b', type: 'patch' }] },
    ]);
  });

  it('keeps a single-package changeset as one file', () => {
    const source = cs('one', [{ name: '@x/a', type: 'major' }]);
    expect(splitChangeset(source)).toEqual([
      { summary: 'summary for one', releases: [{ name: '@x/a', type: 'major' }] },
    ]);
  });
});

describe('selectChangesets', () => {
  const changesets = [cs('a', []), cs('b', []), cs('c', [])];

  it('keeps every changeset when no files are given', () => {
    expect(selectChangesets(changesets, [])).toEqual(changesets);
  });

  it("keeps the given files' changesets, matched by file name", () => {
    expect(selectChangesets(changesets, ['.changeset/a.md', '.changeset/c.md'])).toEqual([
      changesets[0],
      changesets[2],
    ]);
  });

  it('ignores files that are no pending changeset (config, README, deleted)', () => {
    expect(
      selectChangesets(changesets, [
        '.changeset/config.json',
        '.changeset/README.md',
        '.changeset/gone.md',
      ])
    ).toEqual([]);
  });
});
