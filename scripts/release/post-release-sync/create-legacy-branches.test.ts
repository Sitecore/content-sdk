/* eslint-disable jsdoc/require-jsdoc */
import path from 'path';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createLegacyBranches,
  latestLegacyBranches,
  npmResolvedSdkDeps,
  legacyBranch,
  planLegacyBranches,
  legacyPrunedDirs,
  refreshLegacyLockfiles,
} from './create-legacy-branches';
import { RELEASE_LATEST, SCAFFOLDER } from '../../constants';

const mocks = vi.hoisted(() => ({
  execFileSync: vi.fn(),
  getPackages: vi.fn(),
  readFileSync: vi.fn(),
  writeFileSync: vi.fn(),
}));

vi.mock('child_process', () => ({ execFileSync: mocks.execFileSync }));
vi.mock('@manypkg/get-packages', () => ({ getPackages: mocks.getPackages }));
// the products config (`readProducts`) and the changesets config a legacy branch rewrites
vi.mock('fs', async (importActual) => {
  const actual = await importActual<typeof import('fs')>();
  const stubs = { readFileSync: mocks.readFileSync, writeFileSync: mocks.writeFileSync };
  return { ...actual, ...stubs, default: { ...actual, ...stubs } };
});

describe('legacyBranch', () => {
  it('builds the release/legacy/<slug>/v<major> path', () => {
    expect(legacyBranch('nextjs', 2)).toBe('release/legacy/nextjs/v2');
  });
});

describe('planLegacyBranches', () => {
  const products = {
    nextjs: ['@sitecore-content-sdk/nextjs'],
    angular: ['@sitecore-content-sdk/angular'],
  };
  const NEXTJS = '@sitecore-content-sdk/nextjs';
  const ANGULAR = '@sitecore-content-sdk/angular';
  const onLatest = new Map([
    [NEXTJS, '2.4.1'],
    [ANGULAR, '1.0.1'],
  ]);
  const needs = (published: { name: string; version: string }[], latest = onLatest) =>
    planLegacyBranches(products, published, latest);

  it("picks a product published with a major above release/latest's, keeping that major", () => {
    expect(needs([{ name: NEXTJS, version: '3.0.0' }])).toEqual([
      { slug: 'nextjs', branch: 'release/legacy/nextjs/v2', versionOnLatest: '2.4.1' },
    ]);
    // a release that skips majors still keeps the one on release/latest
    expect(needs([{ name: ANGULAR, version: '3.0.0' }])).toMatchObject([
      { branch: 'release/legacy/angular/v1' },
    ]);
  });

  it('returns nothing without a product major', () => {
    expect(needs([{ name: NEXTJS, version: '2.5.0' }])).toEqual([]);
    expect(needs([{ name: '@sitecore-content-sdk/core', version: '3.0.0' }])).toEqual([]);
    // a re-run after release/latest already moved to the release
    expect(needs([{ name: NEXTJS, version: '3.0.0' }], new Map([[NEXTJS, '3.0.0']]))).toEqual([]);
  });

  it('returns nothing for a product not on release/latest yet', () => {
    expect(needs([{ name: NEXTJS, version: '3.0.0' }], new Map())).toEqual([]);
  });
});

describe('legacyPrunedDirs', () => {
  const root = path.resolve('/repo');
  const pkg = (name: string, ...dir: string[]) => ({
    dir: path.join(root, ...dir),
    packageJson: { name },
  });
  const packages = [
    pkg('@sitecore-content-sdk/core', 'packages', 'core'),
    pkg('@sitecore-content-sdk/content', 'packages', 'content'),
    pkg('@sitecore-content-sdk/nextjs', 'packages', 'nextjs'),
    pkg('@sitecore-content-sdk/react', 'packages', 'react'),
    pkg('@sitecore-content-sdk/angular', 'packages', 'angular'),
    pkg('@sitecore-content-sdk/nextjs-templates', 'templates', 'nextjs'),
    pkg('@sitecore-content-sdk/angular-templates', 'templates', 'angular'),
    pkg(SCAFFOLDER, 'packages', 'create-content-sdk-app'),
  ];
  const products = {
    nextjs: [
      '@sitecore-content-sdk/nextjs',
      '@sitecore-content-sdk/react',
      '@sitecore-content-sdk/nextjs-templates',
    ],
    angular: ['@sitecore-content-sdk/angular', '@sitecore-content-sdk/angular-templates'],
  };

  it("keeps the product's packages and the scaffolder, drops everything else", () => {
    expect(legacyPrunedDirs(packages, root, products, 'nextjs')).toEqual([
      'packages/core',
      'packages/content',
      'packages/angular',
      'templates/angular',
    ]);
    expect(legacyPrunedDirs(packages, root, products, 'angular')).toEqual([
      'packages/core',
      'packages/content',
      'packages/nextjs',
      'packages/react',
      'templates/nextjs',
    ]);
  });

  it('throws on a product missing from products.json', () => {
    expect(() => legacyPrunedDirs(packages, root, products, 'vue')).toThrow(/"vue" is not defined/);
  });
});

describe('refresh helpers', () => {
  const NEXTJS = '@sitecore-content-sdk/nextjs';
  const REACT = '@sitecore-content-sdk/react';

  describe('npmResolvedSdkDeps', () => {
    it('lists Content SDK dependencies that are not workspace packages', () => {
      const packages = [
        {
          packageJson: {
            name: NEXTJS,
            dependencies: {
              '@sitecore-content-sdk/core': '^2.1.4',
              [REACT]: '^2.4.0',
              debug: '^4.4.0',
            },
            devDependencies: { '@sitecore-content-sdk/personalize': '^2.1.0' },
            peerDependencies: { '@sitecore-content-sdk/events': '^2.1.2' },
          },
        },
        {
          packageJson: {
            name: REACT,
            dependencies: {
              '@sitecore-content-sdk/core': '^2.1.4',
              '@sitecore-content-sdk/search': '^0.5.0',
            },
          },
        },
        { packageJson: { name: 'create-content-sdk-app', dependencies: { [NEXTJS]: '^2.4.0' } } },
      ];
      expect(npmResolvedSdkDeps(packages)).toEqual([
        '@sitecore-content-sdk/core',
        '@sitecore-content-sdk/events',
        '@sitecore-content-sdk/personalize',
        '@sitecore-content-sdk/search',
      ]);
    });

    it('returns nothing when every Content SDK dependency is in the workspace', () => {
      expect(
        npmResolvedSdkDeps([
          { packageJson: { name: NEXTJS, dependencies: { [REACT]: '^2.4.0' } } },
          { packageJson: { name: REACT } },
        ])
      ).toEqual([]);
    });
  });

  describe('latestLegacyBranches', () => {
    it("keeps each product's highest v<N> branch", () => {
      expect(
        latestLegacyBranches([
          'release/legacy/nextjs/v2',
          'release/legacy/nextjs/v10',
          'release/legacy/angular/v1',
          'release/legacy/nextjs/v9',
          'release/legacy/nextjs/notes',
        ])
      ).toEqual(['release/legacy/angular/v1', 'release/legacy/nextjs/v10']);
    });

    it('returns nothing without legacy branches', () => {
      expect(latestLegacyBranches([])).toEqual([]);
    });
  });
});

describe('refreshLegacyLockfiles', () => {
  const ORIGINAL = 'abcdef1234567890';
  const NEXTJS_V2 = 'release/legacy/nextjs/v2';
  const ANGULAR_V1 = 'release/legacy/angular/v1';
  const CORE = '@sitecore-content-sdk/core';
  const NEXTJS = '@sitecore-content-sdk/nextjs';

  // Stubs git: `ls-remote` lists `heads`, `rev-parse HEAD` is the release commit, `status` reports
  // `lockfileStatus` (empty: yarn.lock unchanged). `yarnFails` makes `yarn up` throw.
  function stubGit({
    heads = [NEXTJS_V2],
    lockfileStatus = ' M yarn.lock',
    yarnFails = false,
  } = {}) {
    mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'yarn') {
        if (yarnFails) throw new Error('yarn up failed');
        return '';
      }
      if (cmd !== 'git') return '';
      if (args[0] === 'ls-remote') return heads.map((h) => `0123\trefs/heads/${h}`).join('\n');
      if (args[0] === 'rev-parse') return ORIGINAL;
      if (args[0] === 'status') return lockfileStatus;
      return '';
    });
  }

  // git calls in order, as argument arrays
  const gitCalls = () =>
    mocks.execFileSync.mock.calls.filter(([cmd]) => cmd === 'git').map(([, args]) => args);
  const yarnCalls = () =>
    mocks.execFileSync.mock.calls.filter(([cmd]) => cmd === 'yarn').map(([, args]) => args);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    // the legacy branch's workspace: nextjs, resolving core from npm
    mocks.getPackages.mockResolvedValue({
      packages: [{ packageJson: { name: NEXTJS, dependencies: { [CORE]: '^2.1.4' } } }],
    });
    stubGit();
  });

  it('checks out nothing without legacy branches', async () => {
    stubGit({ heads: [] });
    await refreshLegacyLockfiles();
    expect(gitCalls()).toEqual([['ls-remote', '--heads', 'origin', 'refs/heads/release/legacy/*']]);
  });

  it("refreshes each product's newest legacy branch in place and returns to the release commit", async () => {
    stubGit({ heads: ['release/legacy/nextjs/v1', NEXTJS_V2, ANGULAR_V1] });
    await refreshLegacyLockfiles();

    const commit = [
      'commit',
      '-q',
      '-m',
      '[ci] Refresh npm-resolved Content SDK packages [skip ci]',
    ];
    expect(gitCalls().slice(1)).toEqual([
      ['rev-parse', 'HEAD'],
      ['fetch', 'origin', ANGULAR_V1],
      ['checkout', '-q', '-f', '--detach', `origin/${ANGULAR_V1}`],
      ['status', '--porcelain', '--', 'yarn.lock'],
      ['add', '--', 'yarn.lock'],
      commit,
      ['push', 'origin', `HEAD:refs/heads/${ANGULAR_V1}`],
      ['fetch', 'origin', NEXTJS_V2],
      ['checkout', '-q', '-f', '--detach', `origin/${NEXTJS_V2}`],
      ['status', '--porcelain', '--', 'yarn.lock'],
      ['add', '--', 'yarn.lock'],
      commit,
      ['push', 'origin', `HEAD:refs/heads/${NEXTJS_V2}`],
      ['checkout', '-q', '-f', '--detach', ORIGINAL],
    ]);
    expect(yarnCalls()).toEqual([
      ['up', '-R', '--mode=update-lockfile', CORE],
      ['up', '-R', '--mode=update-lockfile', CORE],
    ]);
  });

  it('skips yarn and the commit when the branch resolves no Content SDK package from npm', async () => {
    mocks.getPackages.mockResolvedValue({ packages: [{ packageJson: { name: NEXTJS } }] });
    await refreshLegacyLockfiles();

    expect(yarnCalls()).toEqual([]);
    expect(gitCalls().map(([cmd]) => cmd)).not.toContain('commit');
    expect(gitCalls().at(-1)).toEqual(['checkout', '-q', '-f', '--detach', ORIGINAL]);
  });

  it('commits nothing when yarn.lock is already up to date', async () => {
    stubGit({ lockfileStatus: '' });
    await refreshLegacyLockfiles();

    expect(yarnCalls()).toHaveLength(1);
    expect(gitCalls().map(([cmd]) => cmd)).not.toContain('commit');
    expect(gitCalls().map(([cmd]) => cmd)).not.toContain('push');
    expect(gitCalls().at(-1)).toEqual(['checkout', '-q', '-f', '--detach', ORIGINAL]);
  });

  it('returns to the release commit when a refresh fails', async () => {
    stubGit({ yarnFails: true });
    await expect(refreshLegacyLockfiles()).rejects.toThrow('yarn up failed');

    expect(gitCalls().map(([cmd]) => cmd)).not.toContain('commit');
    expect(gitCalls().at(-1)).toEqual(['checkout', '-q', '-f', '--detach', ORIGINAL]);
  });
});

describe('createLegacyBranches', () => {
  const ORIGINAL = 'abcdef1234567890';
  const LATEST = '1234567890abcdef';
  const BRANCH = 'release/legacy/nextjs/v2';
  const NEXTJS = '@sitecore-content-sdk/nextjs';
  const root = path.resolve('/repo');
  const pkg = (name: string, ...dir: string[]) => ({
    dir: path.join(root, ...dir),
    packageJson: { name },
  });
  // release/latest's workspace; the sample is generated (scaffold-samples), not committed
  const packages = [
    pkg('@sitecore-content-sdk/core', 'packages', 'core'),
    pkg(NEXTJS, 'packages', 'nextjs'),
    pkg('@sitecore-content-sdk/react', 'packages', 'react'),
    pkg('@sitecore-content-sdk/angular', 'packages', 'angular'),
    pkg(SCAFFOLDER, 'packages', 'create-content-sdk-app'),
    pkg('nextjs-sample', 'samples', 'nextjs'),
  ];
  const products = {
    nextjs: [NEXTJS, '@sitecore-content-sdk/react'],
    angular: ['@sitecore-content-sdk/angular'],
  };
  const major = [{ name: NEXTJS, version: '3.0.0' }];

  // Stubs git: nextjs is 2.4.1 on release/latest (other packages 1.0.0); `latestMissing`: no
  // release/latest on origin; `branchExists`: the legacy branch is already on origin.
  function stubGit({ latestMissing = false, branchExists = false, yarnFails = false } = {}) {
    mocks.execFileSync.mockImplementation((cmd: string, args: string[]) => {
      if (cmd === 'yarn') {
        if (yarnFails) throw new Error('yarn install failed');
        return '';
      }
      if (cmd !== 'git') return '';
      if (args[0] === 'fetch' && latestMissing) throw new Error("couldn't find remote ref");
      if (args[0] === 'show') {
        const nextjs = args[1] === `origin/${RELEASE_LATEST}:packages/nextjs/package.json`;
        return JSON.stringify({ version: nextjs ? '2.4.1' : '1.0.0' });
      }
      if (args[0] === 'rev-parse') return args[1] === 'HEAD' ? ORIGINAL : LATEST;
      if (args[0] === 'ls-remote') return branchExists ? `0123\trefs/heads/${BRANCH}` : '';
      if (args[0] === 'ls-files') {
        return packages
          .filter((p) => p.packageJson.name !== 'nextjs-sample')
          .map((p) => `${path.relative(root, p.dir).split(path.sep).join('/')}/package.json`)
          .join('\n');
      }
      return '';
    });
  }

  const gitCalls = () =>
    mocks.execFileSync.mock.calls.filter(([cmd]) => cmd === 'git').map(([, args]) => args);
  const gitCommands = () => gitCalls().map(([cmd]) => cmd);
  const configPath = path.join(root, '.changeset', 'config.json');

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    mocks.getPackages.mockResolvedValue({ packages, rootDir: root });
    mocks.readFileSync.mockImplementation((file: string) =>
      path.basename(file) === 'products.config.json'
        ? JSON.stringify(products)
        : JSON.stringify({ access: 'public', ignore: ['@sitecore-content-sdk/other'] })
    );
    stubGit();
  });

  it("does nothing when release/latest doesn't exist yet (no prior release)", async () => {
    stubGit({ latestMissing: true });
    await createLegacyBranches(major);
    expect(gitCalls()).toEqual([['fetch', 'origin', RELEASE_LATEST]]);
  });

  it('creates no branch without a product major', async () => {
    await createLegacyBranches([{ name: NEXTJS, version: '2.5.0' }]);
    expect(gitCommands()).not.toContain('checkout');
    expect(gitCommands()).not.toContain('push');
  });

  it('leaves an existing legacy branch alone', async () => {
    stubGit({ branchExists: true });
    await createLegacyBranches(major);
    expect(gitCalls()).toContainEqual(['ls-remote', '--heads', 'origin', BRANCH]);
    expect(gitCommands()).not.toContain('checkout');
    expect(gitCommands()).not.toContain('push');
  });

  it("cuts the previous major's branch from release/latest with only the product's packages", async () => {
    await createLegacyBranches(major);

    const created = gitCalls().slice(gitCalls().findIndex(([cmd]) => cmd === 'checkout'));
    expect(created).toEqual([
      ['checkout', '-q', '-f', '--detach', LATEST],
      ['ls-files', '--', '*package.json'],
      ['rm', '-r', '-q', '--', 'packages/core', 'packages/angular'],
      ['clean', '-fdxq', '--', 'packages/core', 'packages/angular', 'samples/nextjs'],
      ['add', '--', '.changeset/config.json', 'yarn.lock'],
      [
        'commit',
        '-q',
        '-m',
        `[ci] Legacy nextjs branch from ${RELEASE_LATEST} (${NEXTJS}@2.4.1): product packages only`,
        '-m',
        `Kept: ${NEXTJS}, @sitecore-content-sdk/react, ${SCAFFOLDER} (${SCAFFOLDER} ignored by ` +
          'changesets). Removed (resolved from npm): packages/core, packages/angular.',
      ],
      ['push', 'origin', `HEAD:refs/heads/${BRANCH}`],
      ['checkout', '-q', '-f', '--detach', ORIGINAL],
    ]);
    expect(mocks.execFileSync).toHaveBeenCalledWith(
      'yarn',
      ['install', '--mode=update-lockfile'],
      expect.anything()
    );
  });

  it('adds the scaffolder to the changesets ignore list, keeping the existing entries', async () => {
    await createLegacyBranches(major);

    expect(mocks.writeFileSync).toHaveBeenCalledTimes(1);
    const [file, content] = mocks.writeFileSync.mock.calls[0];
    expect(file).toBe(configPath);
    expect(JSON.parse(content)).toEqual({
      access: 'public',
      ignore: ['@sitecore-content-sdk/other', SCAFFOLDER],
    });
  });

  it('returns to the commit checked out before when the branch fails midway', async () => {
    stubGit({ yarnFails: true });
    await expect(createLegacyBranches(major)).rejects.toThrow('yarn install failed');

    expect(gitCommands()).not.toContain('push');
    expect(gitCalls().at(-1)).toEqual(['checkout', '-q', '-f', '--detach', ORIGINAL]);
  });
});
