/* eslint-disable jsdoc/require-jsdoc */
import path from 'path';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { main } from './prep-product-release';

// main() is the glue around the release plan: the plan itself (getCascadeReleasePlan) is stubbed
// here and covered by prep-product-release.test.ts / cascade-version.test.ts.
const mocks = vi.hoisted(() => ({
  readProducts: vi.fn(),
  getPackages: vi.fn(),
  readChangesets: vi.fn(),
  readConfig: vi.fn(),
  readPreState: vi.fn(),
  getCascadeReleasePlan: vi.fn(),
  npmInfo: vi.fn(),
  unlinkSync: vi.fn(),
}));

vi.mock('../changesets/utils', async (importActual) => ({
  ...(await importActual<typeof import('../changesets/utils')>()),
  readProducts: mocks.readProducts,
}));
vi.mock('@manypkg/get-packages', () => ({ getPackages: mocks.getPackages }));
vi.mock('@changesets/read', () => ({ readChangesets: mocks.readChangesets }));
vi.mock('@changesets/config', () => ({ readConfig: mocks.readConfig }));
vi.mock('@changesets/pre', () => ({ readPreState: mocks.readPreState }));
vi.mock('../changesets/cascade-version', () => ({
  getCascadeReleasePlan: mocks.getCascadeReleasePlan,
}));
vi.mock('./utils', () => ({ npmInfo: mocks.npmInfo }));
vi.mock('fs', async (importActual) => {
  const actual = await importActual<typeof import('fs')>();
  return {
    ...actual,
    unlinkSync: mocks.unlinkSync,
    default: { ...actual, unlinkSync: mocks.unlinkSync },
  };
});

const NEXTJS = '@sitecore-content-sdk/nextjs';
const ANGULAR = '@sitecore-content-sdk/angular';
const CORE = '@sitecore-content-sdk/core';
const products = { nextjs: [NEXTJS], angular: [ANGULAR] };

const workspacePkg = (name: string, version = '1.0.0') => ({ packageJson: { name, version } });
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
const plan = (...releases: ReturnType<typeof release>[]) => ({
  releases,
  changesets: [],
  preState: undefined,
});

const nextjsFix = changeset('nextjs-fix', NEXTJS);
const angularFeature = changeset('angular-feature', ANGULAR);

const originalArgv = process.argv;
const run = (...args: string[]) => {
  process.argv = ['node', 'prep-product-release.ts', ...args];
  return main();
};
const removedFiles = () =>
  mocks.unlinkSync.mock.calls.map(([file]) => path.basename(file as string));

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  mocks.readProducts.mockReturnValue(products);
  mocks.getPackages.mockResolvedValue({
    packages: [workspacePkg(NEXTJS), workspacePkg(ANGULAR), workspacePkg(CORE)],
  });
  mocks.npmInfo.mockReturnValue({ versions: ['1.0.0'], latest: '1.0.0' });
  mocks.readChangesets.mockResolvedValue([nextjsFix, angularFeature]);
  mocks.readConfig.mockResolvedValue({ config: {} });
  mocks.readPreState.mockResolvedValue(undefined);
  mocks.getCascadeReleasePlan.mockReturnValue(plan(release(NEXTJS)));
});

afterEach(() => {
  process.argv = originalArgv;
});

describe('prep-product-release main', () => {
  it('removes the left-out products’ changesets and keeps the product’s', async () => {
    await run('nextjs');

    expect(removedFiles()).toEqual(['angular-feature.md']);
    expect(mocks.unlinkSync).toHaveBeenCalledWith(
      path.join(process.cwd(), '.changeset', 'angular-feature.md')
    );
  });

  it('plans the release from the remaining changesets only', async () => {
    await run('nextjs');

    const [released] = mocks.getCascadeReleasePlan.mock.calls[0];
    expect(released).toEqual([nextjsFix]);
  });

  it.each([
    ['a kept and a left-out package', [NEXTJS, ANGULAR]],
    ['two kept packages', [NEXTJS, CORE]],
  ])('fails on a composite changeset (%s), pointing at dev / hotfix releases', async (_, names) => {
    mocks.readChangesets.mockResolvedValue([nextjsFix, changeset('composite', ...names)]);

    const error = (await run('nextjs').catch((e: Error) => e)) as Error;
    expect(error.message).toContain("Composite changesets (more than one package) can't go into");
    expect(error.message).toContain(
      `.changeset/composite.md (${names.map((n) => `${n} minor`).join(', ')})`
    );
    expect(error.message).toContain('full release from dev or a hotfix / feature release');
    expect(mocks.getCascadeReleasePlan).not.toHaveBeenCalled();
    expect(mocks.unlinkSync).not.toHaveBeenCalled();
  });

  it('writes nothing on a dry run', async () => {
    await run('nextjs', '--dry-run');

    expect(mocks.unlinkSync).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('DRY RUN: nothing written.'));
  });

  it('fails on an unknown product, listing the defined ones', async () => {
    await expect(run('vue')).rejects.toThrow(
      'Unknown product "vue". .changeset/products.config.json defines: nextjs, angular.'
    );
    await expect(run()).rejects.toThrow('Unknown product "".');
  });

  it('fails when the products config lists a package not in the workspace', async () => {
    mocks.readProducts.mockReturnValue({ ...products, vue: ['@sitecore-content-sdk/vue'] });
    await expect(run('nextjs')).rejects.toThrow(
      'lists packages not in the workspace: @sitecore-content-sdk/vue'
    );
  });

  it('fails when a left-out package is not on npm yet (changeset publish would publish it)', async () => {
    mocks.getPackages.mockResolvedValue({
      packages: [workspacePkg(NEXTJS), workspacePkg(ANGULAR, '1.1.0'), workspacePkg(CORE)],
    });
    await expect(run('nextjs')).rejects.toThrow(
      `Left-out packages aren't on npm yet, so the nextjs release would publish them: ${ANGULAR}@1.1.0.`
    );
    expect(mocks.readChangesets).not.toHaveBeenCalled();
  });

  it('fails when the plan bumps a left-out package, listing the pending changesets', async () => {
    mocks.getCascadeReleasePlan.mockReturnValue(plan(release(NEXTJS), release(ANGULAR, 'major')));

    const error = await run('nextjs').catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain(
      "The nextjs release can't leave the other product out"
    );
    expect((error as Error).message).toContain(`${ANGULAR} gets a major (1.0.0 → 2.0.0)`);
    expect((error as Error).message).toContain(`.changeset/nextjs-fix.md (${NEXTJS} minor)`);
    expect(mocks.unlinkSync).not.toHaveBeenCalled();
  });

  it('fails when nothing is left to release', async () => {
    mocks.readChangesets.mockResolvedValue([angularFeature]);
    mocks.getCascadeReleasePlan.mockReturnValue(plan());

    await expect(run('nextjs')).rejects.toThrow(
      'No pending changesets for the nextjs release; nothing to release.'
    );
    expect(mocks.unlinkSync).not.toHaveBeenCalled();
  });
});
