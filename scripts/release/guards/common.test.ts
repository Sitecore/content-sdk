/* eslint-disable jsdoc/require-jsdoc */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  majorChangesets,
  pendingChangesets,
  productScopeProblems,
  setupLegacyChangesets,
  setupMajorChangesets,
  setupProductScope,
  setupReleaseVersions,
  type ReleaseCandidate,
  unreleasableChangesets,
  validateLegacyChangesets,
  validateNoMajorChangesets,
  validateProductScope,
  validateReleaseVersions,
  versionProblem,
} from './common';
import { SCAFFOLDER } from '../../constants';

const mocks = vi.hoisted(() => ({
  readChangesets: vi.fn(),
  readPreState: vi.fn(),
  readConfig: vi.fn(),
  getPackages: vi.fn(),
  changedVersions: vi.fn(),
  git: vi.fn(),
  npmInfo: vi.fn(),
  taggedOnThisBranch: vi.fn(),
  readProducts: vi.fn(),
  getCascadeReleasePlan: vi.fn(),
}));

vi.mock('@changesets/read', () => ({ readChangesets: mocks.readChangesets }));
vi.mock('@changesets/pre', () => ({ readPreState: mocks.readPreState }));
vi.mock('@changesets/config', () => ({ readConfig: mocks.readConfig }));
vi.mock('@manypkg/get-packages', () => ({ getPackages: mocks.getPackages }));
vi.mock('../../changesets/utils', async (importActual) => ({
  ...(await importActual<typeof import('../../changesets/utils')>()),
  readProducts: mocks.readProducts,
}));
vi.mock('../../changesets/cascade-version', () => ({
  getCascadeReleasePlan: mocks.getCascadeReleasePlan,
}));
// git / npm lookups stubbed; the pure helpers (isUnsetSha) stay real
vi.mock('../utils', async (importActual) => ({
  ...(await importActual<typeof import('../utils')>()),
  changedVersions: mocks.changedVersions,
  git: mocks.git,
  npmInfo: mocks.npmInfo,
  taggedOnThisBranch: mocks.taggedOnThisBranch,
}));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
});

const NEXTJS = '@sitecore-content-sdk/nextjs';
const candidate = (overrides: Partial<ReleaseCandidate>): ReleaseCandidate => ({
  name: NEXTJS,
  version: '2.4.1',
  npm: { versions: ['2.4.0'], latest: '2.4.0' },
  taggedOnThisBranch: false,
  ...overrides,
});

describe('versionProblem', () => {
  it('allows a new version above npm latest', () => {
    expect(versionProblem(candidate({}))).toBeNull();
  });

  it('allows the first publish of a package', () => {
    expect(versionProblem(candidate({ npm: null }))).toBeNull();
  });

  it('flags a version another release branch already published (silent skip)', () => {
    const problem = versionProblem(
      candidate({ npm: { versions: ['2.4.0', '2.4.1'], latest: '2.4.1' } })
    );
    expect(problem).toMatch(/already on npm.*skip it silently/);
  });

  it('allows a version this branch already published (re-run after a partial publish)', () => {
    expect(
      versionProblem(
        candidate({
          npm: { versions: ['2.4.0', '2.4.1'], latest: '2.4.1' },
          taggedOnThisBranch: true,
        })
      )
    ).toBeNull();
  });

  it('flags a version lower than npm latest (would move latest back)', () => {
    const problem = versionProblem(
      candidate({ npm: { versions: ['2.4.0', '2.5.0'], latest: '2.5.0' } })
    );
    expect(problem).toMatch(/lower than npm latest 2\.5\.0.*move latest back/);
  });

  it('checks the collision before the regression', () => {
    const problem = versionProblem(
      candidate({ npm: { versions: ['2.4.1', '2.5.0'], latest: '2.5.0' } })
    );
    expect(problem).toMatch(/already on npm/);
  });
});

describe('pendingChangesets', () => {
  const changesets = [{ id: 'a' }, { id: 'b' }];
  const pre = (mode: 'pre' | 'exit') => ({
    mode,
    tag: 'beta',
    initialVersions: {},
    changesets: ['a'],
  });

  it('lists every changeset outside pre mode', async () => {
    mocks.readChangesets.mockResolvedValue(changesets);
    mocks.readPreState.mockResolvedValue(undefined);
    expect(await pendingChangesets('/repo')).toEqual(['a', 'b']);
  });

  it('is empty once the release PR consumed the changesets', async () => {
    mocks.readChangesets.mockResolvedValue([]);
    mocks.readPreState.mockResolvedValue(undefined);
    expect(await pendingChangesets('/repo')).toEqual([]);
  });

  it('skips changesets already versioned in pre mode, as changesets/action does', async () => {
    mocks.readChangesets.mockResolvedValue(changesets);
    mocks.readPreState.mockResolvedValue(pre('pre'));
    expect(await pendingChangesets('/repo')).toEqual(['b']);
  });

  it('counts every changeset when exiting pre mode', async () => {
    mocks.readChangesets.mockResolvedValue(changesets);
    mocks.readPreState.mockResolvedValue(pre('exit'));
    expect(await pendingChangesets('/repo')).toEqual(['a', 'b']);
  });
});

describe('release version guard building blocks', () => {
  it('skips setup when changesets are still pending', async () => {
    mocks.readChangesets.mockResolvedValue([{ id: 'pending' }]);
    mocks.readPreState.mockResolvedValue(undefined);

    await expect(setupReleaseVersions()).resolves.toBeNull();
  });

  it('rejects unsafe release candidates during validation', () => {
    const unsafe = candidate({
      npm: { versions: ['2.4.0', '2.4.1'], latest: '2.4.1' },
    });

    expect(() => validateReleaseVersions([unsafe])).toThrow(/already on npm/);
  });
});

describe('major changesets (hotfix)', () => {
  const cs = (id: string, ...releases: [string, string][]) => ({
    id,
    releases: releases.map(([name, type]) => ({ name, type })),
  });

  it('allows patch and minor changesets', () => {
    expect(majorChangesets([cs('a', [NEXTJS, 'patch']), cs('b', [NEXTJS, 'minor'])])).toEqual([]);
  });

  it('flags every major release, naming the changeset and the package', () => {
    const problems = majorChangesets([
      cs('a', [NEXTJS, 'major']),
      cs('b', [NEXTJS, 'patch']),
      cs('c', ['@sitecore-content-sdk/core', 'major'], [NEXTJS, 'minor']),
    ]);
    expect(problems).toEqual([
      `.changeset/a.md is a major bump of ${NEXTJS}.`,
      '.changeset/c.md is a major bump of @sitecore-content-sdk/core.',
    ]);
  });

  it('reads the pending changesets', async () => {
    const changesets = [cs('a', [NEXTJS, 'patch'])];
    mocks.readChangesets.mockResolvedValue(changesets);
    await expect(setupMajorChangesets()).resolves.toEqual(changesets);
  });

  it('fails validation on a major changeset, pointing at dev / product releases', () => {
    expect(() => validateNoMajorChangesets([cs('a', [NEXTJS, 'major'])])).toThrow(
      /Major changesets on a hotfix[\s\S]*a\.md[\s\S]*Release majors from dev or a product release/
    );
  });

  it('passes validation without major changesets', () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    expect(() => validateNoMajorChangesets([cs('a', [NEXTJS, 'patch'])])).not.toThrow();
    expect(() => validateNoMajorChangesets([])).not.toThrow();
  });
});

const CORE = '@sitecore-content-sdk/core';

describe('unreleasableChangesets', () => {
  const workspace = new Set([NEXTJS, '@sitecore-content-sdk/react', SCAFFOLDER]);
  const ignore = [SCAFFOLDER];
  const cs = (id: string, name: string) => ({ id, releases: [{ name, type: 'patch' }] });

  it("allows changesets for the product's packages", () => {
    expect(unreleasableChangesets([cs('a', NEXTJS)], workspace, ignore)).toEqual([]);
  });

  it('rejects a changeset for a package that resolves from npm', () => {
    const [problem] = unreleasableChangesets([cs('a', CORE)], workspace, ignore);
    expect(problem).toMatch(
      /\.changeset\/a\.md names @sitecore-content-sdk\/core, which is not on this legacy branch/
    );
  });

  it('rejects a changeset for the ignored scaffolder', () => {
    const [problem] = unreleasableChangesets([cs('b', SCAFFOLDER)], workspace, ignore);
    expect(problem).toMatch(/never publishes; the changeset would stay pending/);
  });

  it('reports every problem across changesets', () => {
    const problems = unreleasableChangesets(
      [cs('a', CORE), cs('b', NEXTJS), cs('c', SCAFFOLDER)],
      workspace,
      ignore
    );
    expect(problems).toHaveLength(2);
  });

  it('rejects invalid legacy changesets during validation', () => {
    expect(() =>
      validateLegacyChangesets({
        changesets: [cs('a', CORE)],
        workspace,
        ignore,
      })
    ).toThrow(/Changesets this legacy branch can't release/);
  });
});

describe('setupReleaseVersions', () => {
  const SHA = 'abcdef1234567890';
  const BASE = '1234567890abcdef';
  const changed = [{ name: NEXTJS, version: '2.4.1' }];
  const npm = { versions: ['2.4.0'], latest: '2.4.0' };

  beforeEach(() => {
    mocks.readChangesets.mockResolvedValue([]); // the release PR consumed them
    mocks.readPreState.mockResolvedValue(undefined);
    mocks.changedVersions.mockResolvedValue(changed);
    mocks.npmInfo.mockReturnValue(npm);
    mocks.taggedOnThisBranch.mockReturnValue(false);
    mocks.git.mockReturnValue('feedfacefeedface');
    vi.stubEnv('BASE_SHA', BASE);
    vi.stubEnv('GITHUB_SHA', SHA);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("builds a candidate per changed version, with its npm info and this branch's tags", async () => {
    mocks.taggedOnThisBranch.mockReturnValue(true);
    expect(await setupReleaseVersions()).toEqual([
      { ...changed[0], npm, taggedOnThisBranch: true },
    ]);
    expect(mocks.changedVersions).toHaveBeenCalledWith(BASE, SHA);
    expect(mocks.npmInfo).toHaveBeenCalledWith(NEXTJS);
    expect(mocks.taggedOnThisBranch).toHaveBeenCalledWith(changed[0], SHA);
  });

  it('checks HEAD when GITHUB_SHA is not set', async () => {
    vi.stubEnv('GITHUB_SHA', undefined);
    await setupReleaseVersions();
    expect(mocks.git).toHaveBeenCalledWith('rev-parse', 'HEAD');
    expect(mocks.changedVersions).toHaveBeenCalledWith(BASE, 'feedfacefeedface');
  });

  it.each([
    ['unset', undefined],
    ["a new branch's all-zero before", '0000000000000000000000000000000000000000'],
  ])('has nothing to check when BASE_SHA is %s', async (_, base) => {
    vi.stubEnv('BASE_SHA', base);
    expect(await setupReleaseVersions()).toBeNull();
    expect(mocks.changedVersions).not.toHaveBeenCalled();
  });

  it('has nothing to check when no package version changed', async () => {
    mocks.changedVersions.mockResolvedValue([]);
    expect(await setupReleaseVersions()).toBeNull();
    expect(mocks.npmInfo).not.toHaveBeenCalled();
  });
});

describe('validateReleaseVersions', () => {
  it('passes when every version is new and not lower than npm latest', () => {
    expect(() =>
      validateReleaseVersions([candidate({}), candidate({ name: '@sitecore-content-sdk/react' })])
    ).not.toThrow();
  });

  it('reports every unsafe version, with the re-cut hint for both prep workflows', () => {
    const collision = candidate({ npm: { versions: ['2.4.0', '2.4.1'], latest: '2.4.1' } });
    const regression = candidate({
      name: '@sitecore-content-sdk/react',
      npm: { versions: ['2.5.0'], latest: '2.5.0' },
    });
    expect(() => validateReleaseVersions([collision, regression])).toThrow(
      /nextjs@2\.4\.1 is already on npm[\s\S]*react@2\.4\.1 is lower than npm latest[\s\S]*Product Release Prep[\s\S]*Prepare Hotfix \/ Feature Release/
    );
  });
});

describe('setupLegacyChangesets', () => {
  const packages = {
    root: { dir: '/repo' },
    packages: [{ packageJson: { name: NEXTJS } }, { packageJson: { name: SCAFFOLDER } }],
  };

  it("reads the branch's changesets, workspace and changesets ignore list", async () => {
    const changesets = [{ id: 'a', releases: [{ name: NEXTJS, type: 'patch' }] }];
    mocks.getPackages.mockResolvedValue(packages);
    mocks.readConfig.mockResolvedValue({ config: { ignore: [SCAFFOLDER] } });
    mocks.readChangesets.mockResolvedValue(changesets);

    expect(await setupLegacyChangesets()).toEqual({
      changesets,
      workspace: new Set([NEXTJS, SCAFFOLDER]),
      ignore: [SCAFFOLDER],
    });
  });

  it('fails on an invalid changesets config', async () => {
    mocks.getPackages.mockResolvedValue(packages);
    mocks.readConfig.mockResolvedValue({ config: {}, errors: ['"ignore" is not an array'] });
    await expect(setupLegacyChangesets()).rejects.toThrow(
      /Invalid changesets config:\n"ignore" is not an array/
    );
  });
});

describe('validateLegacyChangesets', () => {
  it('passes when every changeset can be released from the branch', () => {
    expect(() =>
      validateLegacyChangesets({
        changesets: [{ id: 'a', releases: [{ name: NEXTJS, type: 'patch' }] }],
        workspace: new Set([NEXTJS, SCAFFOLDER]),
        ignore: [SCAFFOLDER],
      })
    ).not.toThrow();
  });
});

describe('product scope', () => {
  const ANGULAR = '@sitecore-content-sdk/angular';
  const products = { nextjs: [NEXTJS, SCAFFOLDER], angular: [ANGULAR, SCAFFOLDER] };
  const changeset = (id: string, ...names: string[]) => ({
    id,
    summary: id,
    releases: names.map((name) => ({ name, type: 'minor' })),
  });
  const release = (name: string, type = 'minor') => ({
    name,
    type,
    oldVersion: '1.0.0',
    newVersion: type === 'major' ? '2.0.0' : '1.1.0',
    changesets: [],
  });
  const plan = (...releases: ReturnType<typeof release>[]) =>
    ({ releases, changesets: [], preState: undefined } as never);
  const setup = (overrides = {}) => ({
    product: 'nextjs',
    excluded: [ANGULAR],
    changesets: [changeset('nextjs-fix', NEXTJS)],
    releasePlan: plan(release(NEXTJS)),
    ...overrides,
  });

  describe('productScopeProblems', () => {
    it("passes the product's own and shared changes", () => {
      expect(productScopeProblems(setup())).toEqual([]);
    });

    it('flags a changeset naming a left-out package, alone or in a composite', () => {
      const problems = productScopeProblems(
        setup({
          changesets: [changeset('angular-fix', ANGULAR), changeset('both', NEXTJS, ANGULAR)],
        })
      );
      expect(problems).toEqual([
        `.changeset/angular-fix.md names ${ANGULAR}, which this product release leaves out`,
        `.changeset/both.md names ${ANGULAR}, which this product release leaves out`,
      ]);
    });

    it('flags a planned bump of a left-out package (e.g. a cascaded shared major)', () => {
      const [problem] = productScopeProblems(
        setup({ releasePlan: plan(release(NEXTJS), release(ANGULAR, 'major')) })
      );
      expect(problem).toMatch(/@sitecore-content-sdk\/angular gets a major \(1\.0\.0 → 2\.0\.0\)/);
    });
  });

  describe('validateProductScope', () => {
    it('passes when everything fits the product', () => {
      expect(() => validateProductScope(setup())).not.toThrow();
    });

    it('fails listing every problem, pointing at dev', () => {
      expect(() =>
        validateProductScope(setup({ changesets: [changeset('angular-fix', ANGULAR)] }))
      ).toThrow(/Changes outside the nextjs product release:[\s\S]*angular-fix\.md[\s\S]*from dev/);
    });
  });

  describe('setupProductScope', () => {
    const packages = { packages: [] };
    const changesets = [changeset('nextjs-fix', NEXTJS)];

    beforeEach(() => {
      vi.stubEnv('RELEASE_BRANCH', 'release/product/nextjs-20261222120000');
      mocks.readProducts.mockReturnValue(products);
      mocks.getPackages.mockResolvedValue(packages);
      mocks.readConfig.mockResolvedValue({ config: { ignore: [] } });
      mocks.readChangesets.mockResolvedValue(changesets);
      mocks.readPreState.mockResolvedValue(undefined);
      mocks.getCascadeReleasePlan.mockReturnValue(plan(release(NEXTJS)));
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it("plans the branch's pending changesets for the branch's product", async () => {
      expect(await setupProductScope()).toEqual({
        product: 'nextjs',
        excluded: [ANGULAR],
        changesets,
        releasePlan: plan(release(NEXTJS)),
      });
      expect(mocks.getCascadeReleasePlan).toHaveBeenCalledWith(
        changesets,
        packages,
        { ignore: [] },
        undefined
      );
    });

    it('fails without RELEASE_BRANCH', async () => {
      vi.stubEnv('RELEASE_BRANCH', undefined);
      await expect(setupProductScope()).rejects.toThrow('RELEASE_BRANCH is not set.');
    });

    it("fails on a product the products config doesn't define", async () => {
      vi.stubEnv('RELEASE_BRANCH', 'release/product/vue-20261222120000');
      await expect(setupProductScope()).rejects.toThrow(
        /releases product "vue", which \.changeset\/products\.config\.json doesn't define \(nextjs, angular\)/
      );
    });
  });
});
