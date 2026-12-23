/* eslint-disable jsdoc/require-jsdoc */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getReleaseInfo, main } from './release-info';

const mocks = vi.hoisted(() => ({ appendFileSync: vi.fn() }));

vi.mock('fs', async (importActual) => {
  const actual = await importActual<typeof import('fs')>();
  return {
    ...actual,
    appendFileSync: mocks.appendFileSync,
    default: { ...actual, appendFileSync: mocks.appendFileSync },
  };
});

describe('main', () => {
  const originalArgv = process.argv;
  const run = (...args: string[]) => {
    process.argv = ['node', 'release-info.ts', ...args];
    return main();
  };
  const devOutput = 'npm_tag=latest\npr_title=[csdk][release] Full release\ncanary_prefix=canary\n';

  beforeEach(() => {
    vi.resetAllMocks();
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.stubEnv('GITHUB_REF_NAME', undefined);
    vi.stubEnv('GITHUB_OUTPUT', undefined);
  });

  afterEach(() => {
    process.argv = originalArgv;
    vi.unstubAllEnvs();
  });

  it("writes the branch's release info to GITHUB_OUTPUT", async () => {
    vi.stubEnv('GITHUB_OUTPUT', '/tmp/github-output');
    await run('dev');
    expect(mocks.appendFileSync).toHaveBeenCalledWith('/tmp/github-output', devOutput);
  });

  it('reads the branch from GITHUB_REF_NAME when none is passed', async () => {
    vi.stubEnv('GITHUB_REF_NAME', 'release/product/angular-20261222120000');
    vi.stubEnv('GITHUB_OUTPUT', '/tmp/github-output');
    await run();
    expect(mocks.appendFileSync).toHaveBeenCalledWith(
      '/tmp/github-output',
      expect.stringContaining('canary_prefix=canary-product-angular\n')
    );
  });

  it('only prints the release info outside GitHub Actions', async () => {
    await run('dev');
    expect(mocks.appendFileSync).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(`dev release info (full):\n${devOutput.trimEnd()}`);
  });

  it('fails without a branch', async () => {
    await expect(run()).rejects.toThrow('Pass a branch or set GITHUB_REF_NAME.');
  });

  it('fails for a branch that publishes nothing', async () => {
    await expect(run('release/latest')).rejects.toThrow(/is not a release branch/);
    expect(mocks.appendFileSync).not.toHaveBeenCalled();
  });
});

describe('getReleaseInfo', () => {
  it.each([
    // branch, type, npm tag, canary prefix, release PR title
    ['dev', 'full', 'latest', 'canary', '[csdk][release] Full release'],
    [
      'release/product/nextjs-20261009120000',
      'product',
      'latest',
      'canary-product-nextjs',
      '[csdk][release] Product release - release/product/nextjs-20261009120000',
    ],
    [
      'release/hotfix/20261009120000',
      'hotfix',
      'latest',
      'canary-hotfix',
      '[csdk][release] Hotfix / feature release - release/hotfix/20261009120000',
    ],
    [
      'release/legacy/nextjs/v2',
      'legacy',
      'legacy',
      'canary-legacy',
      '[csdk][release] Legacy release - release/legacy/nextjs/v2',
    ],
    [
      'release/1.x.x',
      'ver1',
      'ver1',
      'ver1-canary',
      '[csdk][release] Legacy release (ver1) - release/1.x.x',
    ],
    [
      'release/betas/feature/x',
      'beta',
      'latest',
      'beta.feature-x',
      '[csdk][release] Release - release/betas/feature/x',
    ],
  ])('%s has %s release info', (branch, type, npmTag, canaryPrefix, prTitle) => {
    expect(getReleaseInfo(branch)).toMatchObject({ type, npmTag, canaryPrefix, prTitle });
  });

  it('gives each product its own canary tag, kept across its product release branches', () => {
    const canary = (branch: string) => getReleaseInfo(branch).canaryPrefix;
    expect(canary('release/product/nextjs-20261009120000')).toBe('canary-product-nextjs');
    expect(canary('release/product/nextjs-20261222093000')).toBe('canary-product-nextjs');
    expect(canary('release/product/angular-20261009120000')).toBe('canary-product-angular');
  });

  it('resolves the release info from the branch prefix only', () => {
    expect(getReleaseInfo('release/product')).toMatchObject({ type: 'product' });
    expect(getReleaseInfo('release/legacy/angular/v1')).toMatchObject({ type: 'legacy' });
  });

  it('rejects unlisted branches: they publish nothing', () => {
    for (const branch of ['release/latest', 'release/2.x.x', 'release/other', 'feature/x']) {
      expect(() => getReleaseInfo(branch)).toThrow(/is not a release branch/);
    }
  });
});
