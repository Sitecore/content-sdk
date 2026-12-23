/* eslint-disable jsdoc/require-jsdoc */
import path from 'path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  createLegacyBranchesOnMajor,
  devBranchSync,
  latestBranchSync,
  latestPackagesSync,
  publishedPackageDirs,
  refreshLegacyLockfiles,
  releasedPackages,
  runSteps,
  setupPostReleaseSync,
} from './common';
import { RELEASE_LATEST } from '../../constants';

const mocks = vi.hoisted(() => ({
  execFileSync: vi.fn(),
  getPackages: vi.fn(),
  createLegacyBranches: vi.fn(),
  refreshLegacyLockfiles: vi.fn(),
}));

vi.mock('child_process', () => ({ execFileSync: mocks.execFileSync }));
vi.mock('@manypkg/get-packages', () => ({ getPackages: mocks.getPackages }));
vi.mock('./create-legacy-branches', () => ({
  createLegacyBranches: mocks.createLegacyBranches,
  refreshLegacyLockfiles: mocks.refreshLegacyLockfiles,
}));

const NEXTJS = '@sitecore-content-sdk/nextjs';
const CORE = '@sitecore-content-sdk/core';
const SHA = 'abcdef1234567890';
const BRANCH = 'release/product/nextjs-20261009120000';
const released = [{ name: NEXTJS, version: '2.5.0' }];
const ctx = { branch: BRANCH, releaseSha: SHA, published: released };

const root = path.resolve('/repo');
const pkg = (name: string, ...dir: string[]) => ({
  dir: path.join(root, ...dir),
  packageJson: { name },
});
const packages = [
  pkg(CORE, 'packages', 'core'),
  pkg(NEXTJS, 'packages', 'nextjs'),
  pkg('@sitecore-content-sdk/nextjs-templates', 'templates', 'nextjs'),
];

// git calls in order, as argument arrays
const gitCalls = () =>
  mocks.execFileSync.mock.calls.filter(([cmd]) => cmd === 'git').map(([, args]) => args);
// the same without the package.json reads (`git show`) of the version checks
const gitCommands = () => gitCalls().filter(([cmd]) => cmd !== 'show');

// Stubs git. Package versions (`git show <ref>:<path>`): `latestVersion` on release/latest,
// `devVersion` elsewhere (origin/dev). `pick` is the cherry-pick outcome, `parents` the release
// commit's parent count, `staged` the output of `git diff --cached --name-only`.
function stubGit({
  devVersion = '2.4.0',
  latestVersion = '2.4.0',
  pick = 'clean' as 'clean' | 'conflict',
  parents = 1,
  staged = 'packages/nextjs/package.json',
  fetchFails = false,
} = {}) {
  mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
    if (cmd !== 'git') return '';
    if (args[0] === 'fetch' && fetchFails) throw new Error("couldn't find remote ref");
    if (args[0] === 'show') {
      const version = args[1].startsWith(`origin/${RELEASE_LATEST}:`) ? latestVersion : devVersion;
      return JSON.stringify({ version });
    }
    if (args[0] === 'rev-list') return [SHA, ...Array(parents).fill('p')].join(' ');
    if (args[0] === 'cherry-pick' && pick === 'conflict') throw new Error('conflict');
    if (args[0] === 'diff') return staged;
    return '';
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  mocks.getPackages.mockResolvedValue({ packages, rootDir: root });
  stubGit();
});

describe('releasedPackages', () => {
  it("keeps the release's packages that are on npm", () => {
    const lookup = (name: string) =>
      name === NEXTJS ? { versions: ['2.4.0', '2.5.0'] } : { versions: ['2.1.4'] };
    const changed = [...released, { name: CORE, version: '2.1.5' }];
    expect(releasedPackages(changed, lookup)).toEqual(released);
  });

  it("counts changesets/action's reported packages even while npm metadata still lags", () => {
    const staleNpm = () => ({ versions: ['2.4.0'] }); // published moments ago, not visible yet
    expect(releasedPackages(released, staleNpm, released)).toEqual(released);
  });

  it('adds earlier-attempt packages found on npm to the reported ones, without duplicates', () => {
    const lookup = (name: string) =>
      name === CORE ? { versions: ['2.1.5'] } : { versions: ['2.4.0', '2.5.0'] };
    const changed = [...released, { name: CORE, version: '2.1.5' }];
    expect(releasedPackages(changed, lookup, released)).toEqual([
      ...released,
      { name: CORE, version: '2.1.5' },
    ]);
  });
});

describe('publishedPackageDirs', () => {
  it('maps published packages to repo-relative, forward-slash directories', () => {
    const published = [
      { name: '@sitecore-content-sdk/nextjs', version: '2.5.0' },
      { name: '@sitecore-content-sdk/nextjs-templates', version: '2.5.0' },
    ];
    expect(publishedPackageDirs(packages, root, published)).toEqual([
      'packages/nextjs',
      'templates/nextjs',
    ]);
  });

  it('throws on a published package that is not in the workspace', () => {
    expect(() =>
      publishedPackageDirs(packages, root, [
        { name: '@sitecore-content-sdk/nope', version: '1.0.0' },
      ])
    ).toThrow(/@sitecore-content-sdk\/nope is not in the workspace/);
  });
});

describe('latestBranchSync', () => {
  it('re-creates release/latest at the release commit', async () => {
    await latestBranchSync({ ...ctx, branch: 'dev' });
    expect(gitCommands()).toEqual([
      ['fetch', 'origin', RELEASE_LATEST],
      ['push', '-f', 'origin', `${SHA}:refs/heads/${RELEASE_LATEST}`],
    ]);
  });

  it('leaves release/latest alone once it holds these versions or newer (re-run)', async () => {
    stubGit({ latestVersion: '2.6.0' });
    await latestBranchSync({ ...ctx, branch: 'dev' });
    expect(gitCommands()).toEqual([['fetch', 'origin', RELEASE_LATEST]]);
  });

  it('creates release/latest at the release commit when it does not exist yet', async () => {
    stubGit({ fetchFails: true });
    await latestBranchSync({ ...ctx, branch: 'dev' });
    expect(gitCommands()).toEqual([
      ['fetch', 'origin', RELEASE_LATEST],
      ['push', '-f', 'origin', `${SHA}:refs/heads/${RELEASE_LATEST}`],
    ]);
  });
});

describe('latestPackagesSync', () => {
  it('overlays the published package directories onto release/latest and commits', async () => {
    await latestPackagesSync(ctx);

    expect(gitCommands()).toEqual([
      ['fetch', 'origin', RELEASE_LATEST],
      ['checkout', '-q', '-B', RELEASE_LATEST, `origin/${RELEASE_LATEST}`],
      ['restore', `--source=${SHA}`, '--staged', '--worktree', '--', 'packages/nextjs'],
      ['add', '--', 'yarn.lock', 'packages/nextjs'],
      ['diff', '--cached', '--name-only'],
      ['commit', '-q', '-m', `[ci] Latest release from ${BRANCH}: ${NEXTJS}@2.5.0`],
      ['push', 'origin', `HEAD:refs/heads/${RELEASE_LATEST}`],
      ['checkout', '-q', '-f', '--detach', SHA],
    ]);
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'yarn',
      ['install', '--mode=update-lockfile'],
      expect.objectContaining({
        env: expect.objectContaining({ YARN_ENABLE_IMMUTABLE_INSTALLS: 'false' }),
      })
    );
  });

  it('leaves release/latest alone once it holds these versions or newer (re-run)', async () => {
    stubGit({ latestVersion: '2.5.0' });
    await latestPackagesSync(ctx);
    expect(gitCommands()).toEqual([['fetch', 'origin', RELEASE_LATEST]]);
  });

  it('skips the commit when the overlay changes nothing', async () => {
    stubGit({ staged: '' });

    await latestPackagesSync(ctx);

    expect(gitCommands().map((args) => args[0])).not.toContain('commit');
    expect(gitCommands()).not.toContainEqual([
      'push',
      'origin',
      `HEAD:refs/heads/${RELEASE_LATEST}`,
    ]);
  });

  it('fails with a bootstrap hint when release/latest does not exist', async () => {
    stubGit({ fetchFails: true });

    await expect(latestPackagesSync(ctx)).rejects.toThrow(/release\/latest does not exist yet/);
    expect(gitCommands()).toEqual([['fetch', 'origin', RELEASE_LATEST]]);
  });

  it('fails before touching release/latest when a published package is not in the workspace', async () => {
    const nope = [{ name: '@sitecore-content-sdk/nope', version: '1.0.0' }];
    await expect(latestPackagesSync({ ...ctx, published: nope })).rejects.toThrow(
      /not in the workspace/
    );
    expect(gitCommands()).toEqual([['fetch', 'origin', RELEASE_LATEST]]);
  });

  it('returns to the release commit when the sync fails midway', async () => {
    const git = mocks.execFileSync.getMockImplementation()!;
    mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'yarn') throw new Error('install failed');
      return git(cmd, args);
    });

    await expect(latestPackagesSync(ctx)).rejects.toThrow('install failed');
    expect(gitCommands().at(-1)).toEqual(['checkout', '-q', '-f', '--detach', SHA]);
    expect(gitCommands().map((args) => args[0])).not.toContain('commit');
  });
});

describe('devBranchSync', () => {
  it('cherry-picks the release onto dev and pushes', async () => {
    expect(await devBranchSync(ctx)).toBe('picked');
    expect(gitCalls()).toContainEqual(['cherry-pick', SHA]);
    expect(gitCalls()).toContainEqual(['push', 'origin', 'HEAD:dev']);
  });

  it('uses the first parent as mainline for a merge-commit release', async () => {
    stubGit({ parents: 2 });
    await devBranchSync(ctx);
    expect(gitCalls()).toContainEqual(['cherry-pick', '-m', '1', SHA]);
  });

  it('does nothing when dev already has the versions (re-run)', async () => {
    stubGit({ devVersion: '2.5.0' });
    expect(await devBranchSync(ctx)).toBe('already-on-dev');
    expect(gitCalls().map(([cmd]) => cmd)).not.toContain('cherry-pick');
  });

  it('opens a PR to dev on conflicts', async () => {
    stubGit({ pick: 'conflict' });
    expect(await devBranchSync(ctx)).toBe('conflict-pr');
    const syncBranch = 'chore/sync-release-product-nextjs-20261009120000-to-dev';
    expect(gitCalls()).toContainEqual(['push', '-f', 'origin', `HEAD:refs/heads/${syncBranch}`]);
    expect(gitCalls()).not.toContainEqual(['push', 'origin', 'HEAD:dev']);
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'gh',
      expect.arrayContaining(['pr', 'create', '--head', syncBranch]),
      expect.anything()
    );
  });

  describe('when gh pr create fails', () => {
    const syncBranch = 'chore/sync-release-product-nextjs-20261009120000-to-dev';
    // gh exits 1 with its message on stderr
    const stubGh = (stderr: string) => {
      stubGit({ pick: 'conflict' });
      const git = mocks.execFileSync.getMockImplementation()!;
      mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
        if (cmd === 'gh')
          throw Object.assign(new Error('Command failed: gh pr create'), { stderr });
        return git(cmd, args);
      });
    };

    it("keeps the re-run's PR when it already exists (the force-push updated it)", async () => {
      stubGh(
        `a pull request for branch "${syncBranch}" into branch "dev" already exists:\n` +
          'https://github.com/Sitecore/content-sdk/pull/123'
      );

      expect(await devBranchSync(ctx)).toBe('conflict-pr');
      expect(gitCalls()).toContainEqual(['push', '-f', 'origin', `HEAD:refs/heads/${syncBranch}`]);
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('already exists (updated)'));
      expect(console.log).not.toHaveBeenCalledWith(expect.stringContaining('opened'));
    });

    it.each([
      ['authentication', 'HTTP 401: Bad credentials (https://api.github.com/graphql)'],
      ['network', 'error connecting to api.github.com'],
      ['no output', ''],
    ])(
      'fails the step on any other failure (%s), so the bump cannot silently miss dev',
      async (_, stderr) => {
        stubGh(stderr);
        await expect(devBranchSync(ctx)).rejects.toThrow(
          `Couldn't open the sync PR from ${syncBranch}: ${stderr || 'Error: Command failed'}`
        );
      }
    );
  });
});

describe('legacy branch steps', () => {
  it('createLegacyBranchesOnMajor hands the published packages to createLegacyBranches', async () => {
    await createLegacyBranchesOnMajor(ctx);
    expect(mocks.createLegacyBranches).toHaveBeenCalledWith(released);
  });

  it('re-exports refreshLegacyLockfiles for the entry scripts', () => {
    expect(refreshLegacyLockfiles).toBe(mocks.refreshLegacyLockfiles);
  });
});

describe('runSteps', () => {
  it('runs the steps in order and stops at the first failure, named by its step', async () => {
    const order: string[] = [];
    const a = () => order.push('a');
    const b = () => {
      throw new Error('boom');
    };
    const c = async () => order.push('c');
    await expect(runSteps([a, b, c], ctx)).rejects.toThrow('b: boom');
    expect(order).toEqual(['a']);
  });
});

describe('setupPostReleaseSync', () => {
  const BASE = '1234567890abcdef';
  const HEAD = 'feedfacefeedface';
  const NEXTJS_MANIFEST = 'packages/nextjs/package.json';

  // Stubs git and npm. `git rev-parse` echoes its ref (HEAD -> `HEAD`). `git show <ref>:<path>`:
  // nextjs is 2.5.0 at the release commit `releaseRef` and 2.4.0 before it; the other packages
  // don't change. `npm view`: nextjs's versions on npm.
  function stubRelease({ releaseRef = SHA, onNpm = ['2.4.0'] } = {}) {
    mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'npm') return JSON.stringify({ versions: onNpm, 'dist-tags': {} });
      if (cmd !== 'git') return '';
      if (args[0] === 'rev-parse') return args[1] === 'HEAD' ? HEAD : args[1];
      if (args[0] === 'show') {
        const [ref, manifest] = args[1].split(':');
        const changed = manifest === NEXTJS_MANIFEST && ref === releaseRef;
        return JSON.stringify({ version: changed ? '2.5.0' : '2.4.0' });
      }
      return '';
    });
  }

  // the refs whose package versions were read, without duplicates
  const shownRefs = () => [
    ...new Set(
      gitCalls()
        .filter(([cmd]) => cmd === 'show')
        .map(([, spec]) => spec.split(':')[0])
    ),
  ];

  beforeEach(() => {
    vi.stubEnv('GITHUB_REF_NAME', BRANCH);
    vi.stubEnv('RELEASE_SHA', SHA);
    vi.stubEnv('GITHUB_SHA', undefined);
    vi.stubEnv('BASE_SHA', BASE);
    vi.stubEnv('PUBLISHED_PACKAGES', undefined);
    stubRelease({ onNpm: ['2.4.0', '2.5.0'] });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('builds the sync context of the release', async () => {
    expect(await setupPostReleaseSync()).toEqual({
      branch: BRANCH,
      releaseSha: SHA,
      published: released,
    });
  });

  it('fails without GITHUB_REF_NAME', async () => {
    vi.stubEnv('GITHUB_REF_NAME', undefined);
    await expect(setupPostReleaseSync()).rejects.toThrow('GITHUB_REF_NAME is not set.');
  });

  it('takes the release commit from RELEASE_SHA, then GITHUB_SHA, then HEAD', async () => {
    const releaseSha = async () => (await setupPostReleaseSync())?.releaseSha;

    expect(await releaseSha()).toBe(SHA);

    vi.stubEnv('RELEASE_SHA', undefined);
    vi.stubEnv('GITHUB_SHA', 'cafebabecafebabe');
    stubRelease({ releaseRef: 'cafebabecafebabe', onNpm: ['2.5.0'] });
    expect(await releaseSha()).toBe('cafebabecafebabe');

    vi.stubEnv('GITHUB_SHA', undefined);
    stubRelease({ releaseRef: HEAD, onNpm: ['2.5.0'] });
    expect(await releaseSha()).toBe(HEAD);
  });

  it('diffs the versions against BASE_SHA', async () => {
    await setupPostReleaseSync();
    expect(shownRefs()).toEqual([BASE, SHA]);
  });

  it.each([
    ['unset', undefined],
    ["a new branch's all-zero before", '0000000000000000000000000000000000000000'],
  ])("diffs against the release commit's first parent when BASE_SHA is %s", async (_, base) => {
    vi.stubEnv('BASE_SHA', base);
    await setupPostReleaseSync();
    expect(shownRefs()).toEqual([`${SHA}^1`, SHA]);
  });

  it("counts changesets/action's reported packages while npm doesn't list them yet", async () => {
    vi.stubEnv('PUBLISHED_PACKAGES', JSON.stringify(released));
    stubRelease({ onNpm: ['2.4.0'] });
    expect((await setupPostReleaseSync())?.published).toEqual(released);
  });

  it('returns null when no package of the release is on npm', async () => {
    stubRelease({ onNpm: ['2.4.0'] });
    expect(await setupPostReleaseSync()).toBeNull();
  });
});
