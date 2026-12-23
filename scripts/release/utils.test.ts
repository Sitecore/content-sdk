/* eslint-disable jsdoc/require-jsdoc */
import path from 'path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  branchPrefix,
  branchProduct,
  changedVersions,
  git,
  holdsVersions,
  isUnsetSha,
  npmInfo,
  releaseTag,
  repoPath,
  taggedOnThisBranch,
  tryGit,
  updateLockfile,
  versionsAt,
} from './utils';

const mocks = vi.hoisted(() => ({
  execFileSync: vi.fn(),
  getPackages: vi.fn(),
}));

vi.mock('child_process', () => ({ execFileSync: mocks.execFileSync }));
vi.mock('@manypkg/get-packages', () => ({ getPackages: mocks.getPackages }));

const NEXTJS = '@sitecore-content-sdk/nextjs';
const CORE = '@sitecore-content-sdk/core';
const released = [{ name: NEXTJS, version: '2.5.0' }];

const root = path.resolve('/repo');
const pkg = (name: string, dir: string, extra: Record<string, unknown> = {}) => ({
  dir: path.join(root, 'packages', dir),
  packageJson: { name, ...extra },
});

beforeEach(() => {
  vi.resetAllMocks();
});

describe('holdsVersions', () => {
  it('is true when the ref holds every released version or a newer one', () => {
    expect(holdsVersions(released, new Map([[NEXTJS, '2.5.0']]))).toBe(true);
    expect(holdsVersions(released, new Map([[NEXTJS, '2.6.0']]))).toBe(true);
    expect(holdsVersions(released, new Map([[NEXTJS, '2.4.0']]))).toBe(false);
    expect(holdsVersions(released, new Map())).toBe(false);
  });
});

describe('branchPrefix', () => {
  it('takes release/<name> from release branches and the whole name otherwise', () => {
    expect(branchPrefix('release/product/nextjs-20261013120000')).toBe('release/product');
    expect(branchPrefix('release/legacy/nextjs/v2')).toBe('release/legacy');
    expect(branchPrefix('release/1.x.x')).toBe('release/1.x.x');
    expect(branchPrefix('dev')).toBe('dev');
    expect(branchPrefix('feature/x')).toBe('feature/x');
  });
});

describe('isUnsetSha', () => {
  it("treats empty, missing and GitHub's all-zero before as unset", () => {
    expect(isUnsetSha(undefined)).toBe(true);
    expect(isUnsetSha('')).toBe(true);
    expect(isUnsetSha('0000000000000000000000000000000000000000')).toBe(true);
    expect(isUnsetSha('abcdef1234567890')).toBe(false);
  });
});

describe('repoPath', () => {
  it('is relative to the root, with forward slashes', () => {
    expect(repoPath(root, path.join(root, 'packages', 'nextjs', 'package.json'))).toBe(
      'packages/nextjs/package.json'
    );
  });
});

describe('releaseTag', () => {
  it('is the <pkg>@<version> tag changesets creates', () => {
    expect(releaseTag({ name: NEXTJS, version: '2.5.0' })).toBe(`${NEXTJS}@2.5.0`);
  });
});

describe('git / tryGit', () => {
  it('returns the trimmed output', () => {
    mocks.execFileSync.mockReturnValue('  abc123\n');
    expect(git('rev-parse', 'HEAD')).toBe('abc123');
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'git',
      ['rev-parse', 'HEAD'],
      expect.objectContaining({ encoding: 'utf8' })
    );
  });

  it('git throws when git fails; tryGit answers null', () => {
    mocks.execFileSync.mockImplementation(() => {
      throw new Error('fatal: bad revision');
    });
    expect(() => git('rev-parse', 'nope')).toThrow('fatal: bad revision');
    expect(tryGit('rev-parse', 'nope')).toBeNull();
  });
});

describe('updateLockfile', () => {
  it('rewrites yarn.lock without linking, with immutable installs off', () => {
    updateLockfile();
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'yarn',
      ['install', '--mode=update-lockfile'],
      expect.objectContaining({
        env: expect.objectContaining({ YARN_ENABLE_IMMUTABLE_INSTALLS: 'false' }),
      })
    );
  });
});

describe('npmInfo', () => {
  const npmError = (output: { stdout?: string; stderr?: string }) =>
    Object.assign(new Error('npm view failed'), output);

  it("reads the package's versions and latest dist-tag, bypassing npm's cache", () => {
    mocks.execFileSync.mockReturnValue(
      JSON.stringify({ versions: ['2.4.0', '2.5.0'], 'dist-tags': { latest: '2.5.0' } })
    );
    expect(npmInfo(NEXTJS)).toEqual({ versions: ['2.4.0', '2.5.0'], latest: '2.5.0' });
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'npm',
      ['view', NEXTJS, 'versions', 'dist-tags', '--json', '--prefer-online'],
      expect.anything()
    );
  });

  it('wraps the single version npm prints as a string for a one-version package', () => {
    mocks.execFileSync.mockReturnValue(
      JSON.stringify({ versions: '1.0.0', 'dist-tags': { latest: '1.0.0' } })
    );
    expect(npmInfo(NEXTJS)).toEqual({ versions: ['1.0.0'], latest: '1.0.0' });
  });

  it('is null for a package never published (E404)', () => {
    mocks.execFileSync.mockImplementation(() => {
      throw npmError({ stderr: 'npm error code E404\nnpm error 404 Not Found' });
    });
    expect(npmInfo('@sitecore-content-sdk/nope')).toBeNull();
  });

  it('rethrows any other npm failure', () => {
    mocks.execFileSync.mockImplementation(() => {
      throw npmError({ stderr: 'npm error code ETIMEDOUT' });
    });
    expect(() => npmInfo(NEXTJS)).toThrow('npm view failed');
  });
});

// Stubs `git show <ref>:<path>`: `manifests[ref][path]` is the version there; a missing one fails,
// as git does for a file not at that commit.
function stubShow(manifests: Record<string, Record<string, string>>) {
  mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
    if (cmd !== 'git' || args[0] !== 'show') return '';
    const [ref, file] = args[1].split(':');
    const version = manifests[ref]?.[file];
    if (!version) throw new Error(`fatal: path '${file}' does not exist in '${ref}'`);
    return JSON.stringify({ version });
  });
}

describe('versionsAt', () => {
  beforeEach(() => {
    mocks.getPackages.mockResolvedValue({
      rootDir: root,
      packages: [
        pkg(CORE, 'core'),
        pkg(NEXTJS, 'nextjs'),
        pkg('@sitecore-content-sdk/internal', 'internal', { private: true }),
      ],
    });
  });

  it("reads each publishable package's version at the ref", async () => {
    stubShow({
      main: {
        'packages/core/package.json': '2.1.4',
        'packages/nextjs/package.json': '2.5.0',
        'packages/internal/package.json': '0.0.1',
      },
    });
    expect(await versionsAt('main')).toEqual(
      new Map([
        [CORE, '2.1.4'],
        [NEXTJS, '2.5.0'],
      ])
    );
  });

  it('leaves out a package missing at the ref', async () => {
    stubShow({ main: { 'packages/nextjs/package.json': '2.5.0' } });
    expect(await versionsAt('main')).toEqual(new Map([[NEXTJS, '2.5.0']]));
  });
});

describe('changedVersions', () => {
  it('lists the packages whose version changed, and the new ones', async () => {
    mocks.getPackages.mockResolvedValue({
      rootDir: root,
      packages: [
        pkg(CORE, 'core'),
        pkg(NEXTJS, 'nextjs'),
        pkg('@sitecore-content-sdk/angular', 'angular'),
      ],
    });
    stubShow({
      base: {
        'packages/core/package.json': '2.1.4',
        'packages/nextjs/package.json': '2.4.0',
      },
      release: {
        'packages/core/package.json': '2.1.4',
        'packages/nextjs/package.json': '2.5.0',
        'packages/angular/package.json': '1.0.0',
      },
    });
    expect(await changedVersions('base', 'release')).toEqual([
      { name: NEXTJS, version: '2.5.0' },
      { name: '@sitecore-content-sdk/angular', version: '1.0.0' },
    ]);
  });
});

describe('taggedOnThisBranch', () => {
  it("is whether the version's release tag is an ancestor of the commit", () => {
    mocks.execFileSync.mockReturnValue('');
    expect(taggedOnThisBranch(released[0], 'abc123')).toBe(true);
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'git',
      ['merge-base', '--is-ancestor', `refs/tags/${NEXTJS}@2.5.0`, 'abc123'],
      expect.anything()
    );

    mocks.execFileSync.mockImplementation(() => {
      throw new Error('exit 1');
    });
    expect(taggedOnThisBranch(released[0], 'abc123')).toBe(false);
  });
});

describe('branchProduct', () => {
  it("is a product release branch's product, without the UTC timestamp", () => {
    expect(branchProduct('release/product/nextjs-20261222120000')).toBe('nextjs');
    expect(branchProduct('release/product/angular-20261009093000')).toBe('angular');
  });

  it('keeps a suffix without the timestamp whole (hand-made branch)', () => {
    expect(branchProduct('release/product/nextjs')).toBe('nextjs');
    expect(branchProduct('release/product/nextjs-v2')).toBe('nextjs-v2');
  });
});
