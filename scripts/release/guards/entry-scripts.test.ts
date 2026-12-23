/* eslint-disable jsdoc/require-jsdoc */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { main as productRelease } from './product_release';
import { main as hotfixRelease } from './hotfix_release';
import { main as legacyRelease } from './legacy_release';

const mocks = vi.hoisted(() => ({
  setupReleaseVersions: vi.fn(),
  validateReleaseVersions: vi.fn(),
  setupMajorChangesets: vi.fn(),
  validateNoMajorChangesets: vi.fn(),
  setupLegacyChangesets: vi.fn(),
  validateLegacyChangesets: vi.fn(),
  setupProductScope: vi.fn(),
  validateProductScope: vi.fn(),
}));

vi.mock('./common', () => mocks);

const candidates = [
  { name: '@sitecore-content-sdk/nextjs', version: '2.4.1', npm: null, taggedOnThisBranch: false },
];
const changesets = [
  { id: 'fix', releases: [{ name: '@sitecore-content-sdk/nextjs', type: 'patch' }] },
];

const scope = { product: 'nextjs', excluded: [], changesets, releasePlan: { releases: [] } };

beforeEach(() => {
  vi.resetAllMocks();
  mocks.setupMajorChangesets.mockResolvedValue(changesets);
  mocks.setupProductScope.mockResolvedValue(scope);
});

describe('product scope guard', () => {
  it('checks the product scope before the versions', async () => {
    mocks.setupReleaseVersions.mockResolvedValue(candidates);
    await productRelease();
    expect(mocks.validateProductScope).toHaveBeenCalledWith(scope);
    expect(mocks.validateProductScope.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.setupReleaseVersions.mock.invocationCallOrder[0]
    );
  });

  it('fails on changes outside the product without checking the versions', async () => {
    mocks.validateProductScope.mockImplementation(() => {
      throw new Error('Changes outside the nextjs product release');
    });
    await expect(productRelease()).rejects.toThrow('Changes outside the nextjs product release');
    expect(mocks.setupReleaseVersions).not.toHaveBeenCalled();
  });

  it.each([
    ['hotfix', hotfixRelease],
    ['legacy', legacyRelease],
  ])('is not run for a %s release', async (_, main) => {
    mocks.setupLegacyChangesets.mockResolvedValue({
      changesets: [],
      workspace: new Set(),
      ignore: [],
    });
    mocks.setupReleaseVersions.mockResolvedValue(null);
    await main();
    expect(mocks.setupProductScope).not.toHaveBeenCalled();
  });
});

describe('release versions guard entry scripts', () => {
  it.each([
    ['product', productRelease],
    ['hotfix', hotfixRelease],
  ])('%s release validates the changed versions', async (_, main) => {
    mocks.setupReleaseVersions.mockResolvedValue(candidates);
    await main();
    expect(mocks.validateReleaseVersions).toHaveBeenCalledWith(candidates);
    expect(mocks.validateLegacyChangesets).not.toHaveBeenCalled();
  });

  it.each([
    ['product', productRelease],
    ['hotfix', hotfixRelease],
  ])('%s release validates nothing when there is nothing to check', async (_, main) => {
    mocks.setupReleaseVersions.mockResolvedValue(null);
    await main();
    expect(mocks.validateReleaseVersions).not.toHaveBeenCalled();
  });

  it.each([
    ['product', productRelease],
    ['hotfix', hotfixRelease],
  ])('%s release fails on unsafe versions', async (_, main) => {
    mocks.setupReleaseVersions.mockResolvedValue(candidates);
    mocks.validateReleaseVersions.mockImplementation(() => {
      throw new Error('Unsafe release versions');
    });
    await expect(main()).rejects.toThrow('Unsafe release versions');
  });
});

describe('hotfix major changesets guard', () => {
  it('checks the pending changesets for majors before the versions', async () => {
    mocks.setupReleaseVersions.mockResolvedValue(candidates);
    await hotfixRelease();
    expect(mocks.validateNoMajorChangesets).toHaveBeenCalledWith(changesets);
    expect(mocks.validateNoMajorChangesets.mock.invocationCallOrder[0]).toBeLessThan(
      mocks.setupReleaseVersions.mock.invocationCallOrder[0]
    );
  });

  it('fails on a major changeset without checking the versions', async () => {
    mocks.validateNoMajorChangesets.mockImplementation(() => {
      throw new Error('Major changesets on a hotfix / feature release branch');
    });
    await expect(hotfixRelease()).rejects.toThrow('Major changesets');
    expect(mocks.setupReleaseVersions).not.toHaveBeenCalled();
  });

  it('is not run for a product release (majors ship from product releases)', async () => {
    mocks.setupReleaseVersions.mockResolvedValue(null);
    await productRelease();
    expect(mocks.setupMajorChangesets).not.toHaveBeenCalled();
    expect(mocks.validateNoMajorChangesets).not.toHaveBeenCalled();
  });
});

describe('legacy changesets guard entry script', () => {
  const setup = { changesets: [], workspace: new Set<string>(), ignore: [] };

  it('validates the legacy changesets', async () => {
    mocks.setupLegacyChangesets.mockResolvedValue(setup);
    await legacyRelease();
    expect(mocks.validateLegacyChangesets).toHaveBeenCalledWith(setup);
    expect(mocks.setupReleaseVersions).not.toHaveBeenCalled();
  });

  it("fails on changesets the branch can't release", async () => {
    mocks.setupLegacyChangesets.mockResolvedValue(setup);
    mocks.validateLegacyChangesets.mockImplementation(() => {
      throw new Error("Changesets this legacy branch can't release");
    });
    await expect(legacyRelease()).rejects.toThrow("can't release");
  });
});
