/* eslint-disable jsdoc/require-jsdoc */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { main as devRelease } from './dev_release';
import { main as productRelease } from './product_release';
import { main as hotfixRelease } from './hotfix_release';
import { main as otherRelease } from './other_release';

const mocks = vi.hoisted(() => ({
  setupPostReleaseSync: vi.fn(),
  steps: {} as Record<string, ReturnType<typeof vi.fn>>,
  // steps are logged and reported by function name
  step: (name: string) => Object.defineProperty(vi.fn(), 'name', { value: name }),
}));

vi.mock('./common', async (importActual) => {
  const actual = await importActual<typeof import('./common')>();
  const { step } = mocks;
  mocks.steps = {
    createLegacyBranchesOnMajor: step('createLegacyBranchesOnMajor'),
    latestBranchSync: step('latestBranchSync'),
    latestPackagesSync: step('latestPackagesSync'),
    refreshLegacyLockfiles: step('refreshLegacyLockfiles'),
    devBranchSync: step('devBranchSync'),
  };
  // the real runSteps, so the entry scripts' order and stop-at-failure are what is tested
  return {
    runSteps: actual.runSteps,
    setupPostReleaseSync: mocks.setupPostReleaseSync,
    ...mocks.steps,
  };
});

const ctx = {
  branch: 'release/product/nextjs-20261009120000',
  releaseSha: 'abcdef1234567890',
  published: [{ name: '@sitecore-content-sdk/nextjs', version: '3.0.0' }],
};

// names of the steps that ran, in order
const ran = () =>
  Object.entries(mocks.steps)
    .flatMap(([name, fn]) => fn.mock.invocationCallOrder.map((order) => ({ name, order })))
    .sort((a, b) => a.order - b.order)
    .map(({ name }) => name);

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  mocks.setupPostReleaseSync.mockResolvedValue(ctx);
});

describe('post-release sync entry scripts', () => {
  it.each([
    [
      'dev',
      devRelease,
      ['createLegacyBranchesOnMajor', 'latestBranchSync', 'refreshLegacyLockfiles'],
    ],
    [
      'product',
      productRelease,
      [
        'createLegacyBranchesOnMajor',
        'latestPackagesSync',
        'refreshLegacyLockfiles',
        'devBranchSync',
      ],
    ],
    ['hotfix', hotfixRelease, ['latestPackagesSync', 'refreshLegacyLockfiles', 'devBranchSync']],
    ['other (legacy, ver1, betas)', otherRelease, ['refreshLegacyLockfiles']],
  ])('%s release runs its steps in order with the release context', async (_, main, steps) => {
    await main();
    expect(ran()).toEqual(steps);
    steps.forEach((name) => expect(mocks.steps[name]).toHaveBeenCalledWith(ctx));
  });

  it.each([
    ['dev', devRelease],
    ['product', productRelease],
    ['hotfix', hotfixRelease],
    ['other', otherRelease],
  ])('%s release runs no step when nothing was published', async (_, main) => {
    mocks.setupPostReleaseSync.mockResolvedValue(null);
    await main();
    expect(ran()).toEqual([]);
  });

  it.each([
    ['dev', devRelease],
    ['product', productRelease],
  ])(
    '%s release leaves release/latest untouched when the legacy branches fail',
    async (_, main) => {
      mocks.steps.createLegacyBranchesOnMajor.mockRejectedValueOnce(new Error('push rejected'));
      await expect(main()).rejects.toThrow('createLegacyBranchesOnMajor: push rejected');
      expect(ran()).toEqual(['createLegacyBranchesOnMajor']);
    }
  );

  it('hotfix release creates no legacy branches', async () => {
    await hotfixRelease();
    expect(mocks.steps.createLegacyBranchesOnMajor).not.toHaveBeenCalled();
  });
});
