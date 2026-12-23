/**
 * Shared release guard implementations used by the branch-specific scripts in this directory.
 *
 * Product and hotfix releases guard version collisions/regressions; product releases also keep
 * the branch to its product (no changes for, or cascading into, the left-out packages); hotfix
 * releases also reject major changesets; legacy releases validate that changesets can be published
 * from the reduced workspace.
 *
 * Run by the `release-guards` action: in publish_stable_release_prep.yml before changesets/action,
 * and in pr_release_branch_guards.yml on the PR merge commit.
 *
 * Input (env):
 * - BASE_SHA: the commit before the checked one (push: `github.event.before`; PR: the base commit);
 *   unset or all-zero: no versions to check
 * - GITHUB_SHA: the checked commit (default: HEAD)
 * - RELEASE_BRANCH: the release branch (product scope guard: its product)
 */
/* eslint-disable jsdoc/require-jsdoc */
/* eslint-disable jsdoc/require-param */

import { readConfig } from '@changesets/config';
import { readPreState } from '@changesets/pre';
import { readChangesets } from '@changesets/read';
import { getPackages } from '@manypkg/get-packages';
import type { ReleasePlan } from '@changesets/types';
import semver from 'semver';
import { getCascadeReleasePlan } from '../../changesets/cascade-version.ts';
import { readProducts, type ChangesetLike } from '../../changesets/utils.ts';
import { PRODUCTS_PATH } from '../../constants.ts';
import {
  excludedChangesets,
  productExclusions,
  releasePlanProblems,
} from '../prep-product-release.ts';
import {
  branchProduct,
  changedVersions,
  git,
  isUnsetSha,
  npmInfo,
  taggedOnThisBranch,
  type NpmInfo,
} from '../utils.ts';

// ---------------------------------------------------------------------------------------------
// Product scope (product)
// ---------------------------------------------------------------------------------------------

export interface ProductScopeSetup {
  product: string;
  /** The other products' packages, left out of this release (`productExclusions`). */
  excluded: string[];
  changesets: ChangesetLike[];
  /** The release plan of the pending changesets, cascade included. */
  releasePlan: ReleasePlan;
}

/**
 * Why the branch's pending changes don't fit its product release: changesets naming a left-out
 * package, and planned bumps of one (e.g. a shared major cascading into the other product).
 */
export function productScopeProblems({
  excluded,
  changesets,
  releasePlan,
}: ProductScopeSetup): string[] {
  const named = excludedChangesets(changesets, excluded).map(
    (cs) =>
      `.changeset/${cs.id}.md names ${cs.releases
        .filter((r) => excluded.includes(r.name))
        .map((r) => r.name)
        .join(', ')}, which this product release leaves out`
  );
  return [...named, ...releasePlanProblems(releasePlan, excluded)];
}

export async function setupProductScope(): Promise<ProductScopeSetup> {
  const branch = process.env.RELEASE_BRANCH;
  if (!branch) throw new Error('RELEASE_BRANCH is not set.');
  const cwd = process.cwd();
  const product = branchProduct(branch);
  const products = readProducts(cwd);
  if (!products[product]) {
    throw new Error(
      `${branch} releases product "${product}", which ${PRODUCTS_PATH} doesn't define ` +
        `(${Object.keys(products).join(', ')}).`
    );
  }

  const packages = await getPackages(cwd);
  const { config, errors } = await readConfig(cwd, packages);
  if (errors) throw new Error(`Invalid changesets config:\n${errors.join('\n')}`);
  const changesets = await readChangesets(cwd);
  return {
    product,
    excluded: productExclusions(products, product),
    changesets,
    releasePlan: getCascadeReleasePlan(changesets, packages, config, await readPreState(cwd)),
  };
}

export function validateProductScope(setup: ProductScopeSetup): void {
  const problems = productScopeProblems(setup);
  if (problems.length > 0) {
    throw new Error(
      `Changes outside the ${setup.product} product release:\n` +
        `${problems.map((p) => `  - ${p}`).join('\n')}\n` +
        'Remove them from this branch; ship them in a full release from dev (or a hotfix / ' +
        'feature release).'
    );
  }
  console.log(
    `✅ All ${setup.changesets.length} pending changeset(s) fit the ${setup.product} release.`
  );
}

// ---------------------------------------------------------------------------------------------
// Release versions (product / hotfix)
// ---------------------------------------------------------------------------------------------

export interface ReleaseCandidate {
  name: string;
  version: string;
  npm: NpmInfo | null;
  /** The version's `<pkg>@<version>` tag is an ancestor of the checked commit. */
  taggedOnThisBranch: boolean;
}

/** Whether publishing this version is unsafe or fine. */
export function versionProblem({
  name,
  version,
  npm,
  taggedOnThisBranch,
}: ReleaseCandidate): string | null {
  if (!npm) return null; // first publish of the package
  if (npm.versions.includes(version) && !taggedOnThisBranch) {
    return `${name}@${version} is already on npm, published from another release branch; changeset publish would skip it silently.`;
  }
  if (npm.latest && semver.lt(version, npm.latest)) {
    return `${name}@${version} is lower than npm latest ${npm.latest}; publishing it would move latest back.`;
  }
  return null;
}

/** Changesets changesets/action would version (so it opens the release PR instead of publishing). */
export async function pendingChangesets(cwd: string): Promise<string[]> {
  const [changesets, preState] = await Promise.all([readChangesets(cwd), readPreState(cwd)]);
  return changesets
    .map((cs) => cs.id)
    .filter((id) => !preState || preState.mode === 'exit' || !preState.changesets.includes(id));
}

export async function setupReleaseVersions(): Promise<ReleaseCandidate[] | null> {
  const pending = await pendingChangesets(process.cwd());
  if (pending.length > 0) {
    console.log(
      `${pending.length} pending changeset(s); changesets/action versions instead of publishing. ` +
        'Nothing to check.'
    );
    return null;
  }

  const base = process.env.BASE_SHA ?? '';
  const sha = process.env.GITHUB_SHA || git('rev-parse', 'HEAD');
  if (isUnsetSha(base)) {
    console.log('New branch push; no versions changed. Nothing to check.');
    return null;
  }

  const candidates: ReleaseCandidate[] = (await changedVersions(base, sha)).map((pkg) => ({
    ...pkg,
    npm: npmInfo(pkg.name),
    taggedOnThisBranch: taggedOnThisBranch(pkg, sha),
  }));
  if (candidates.length === 0) {
    console.log('No package versions changed. Nothing to check.');
    return null;
  }

  candidates.forEach((c) =>
    console.log(`  ${c.name}@${c.version} (npm latest: ${c.npm?.latest ?? 'unpublished'})`)
  );
  return candidates;
}

export function validateReleaseVersions(candidates: ReleaseCandidate[]): void {
  const problems = candidates.map(versionProblem).filter((p): p is string => p !== null);
  if (problems.length > 0) {
    throw new Error(
      `Unsafe release versions:\n${problems.map((p) => `  - ${p}`).join('\n')}\n` +
        'Another release branch released these packages first. Re-cut the branch so versions are ' +
        'computed from the latest release (product release: re-run Product Release Prep; hotfix / ' +
        'feature release: re-run Prepare Hotfix / Feature Release).'
    );
  }
  console.log('✅ Release versions are new and not lower than npm latest.');
}

// ---------------------------------------------------------------------------------------------
// Major changesets (hotfix)
// ---------------------------------------------------------------------------------------------

/** Why each major changeset can't be released from a hotfix branch; empty when there is none. */
export function majorChangesets(changesets: ChangesetLike[]): string[] {
  return changesets.flatMap((cs) =>
    cs.releases
      .filter(({ type }) => type === 'major')
      .map(({ name }) => `.changeset/${cs.id}.md is a major bump of ${name}.`)
  );
}

export async function setupMajorChangesets(): Promise<ChangesetLike[]> {
  return readChangesets(process.cwd());
}

/**
 * A hotfix / feature release ships fixes and features onto released code; a major belongs in a
 * full or product release, whose post-release sync cuts the previous major's legacy branch.
 */
export function validateNoMajorChangesets(changesets: ChangesetLike[]): void {
  const problems = majorChangesets(changesets);
  if (problems.length > 0) {
    throw new Error(
      `Major changesets on a hotfix / feature release branch:\n` +
        `${problems.map((p) => `  - ${p}`).join('\n')}\n` +
        'Release majors from dev or a product release (they create the legacy branch of the ' +
        'previous major); remove these changesets from the hotfix branch.'
    );
  }
  console.log(`✅ No major changesets among ${changesets.length} pending changeset(s).`);
}

// ---------------------------------------------------------------------------------------------
// Legacy changesets (legacy)
// ---------------------------------------------------------------------------------------------

/** Why each changeset can't be released from this legacy branch; empty when all can. */
export function unreleasableChangesets(
  changesets: ChangesetLike[],
  workspace: Set<string>,
  ignore: string[]
): string[] {
  return changesets.flatMap((cs) =>
    cs.releases.flatMap(({ name }) => {
      if (!workspace.has(name)) {
        return [
          `.changeset/${cs.id}.md names ${name}, which is not on this legacy branch (it resolves ` +
            'from npm). Ship the fix from dev; legacy consumers get it through their range.',
        ];
      }
      if (ignore.includes(name)) {
        return [
          `.changeset/${cs.id}.md names ${name}, which a legacy release never publishes; the ` +
            'changeset would stay pending and block publishing.',
        ];
      }
      return [];
    })
  );
}

export interface LegacyChangesetSetup {
  changesets: ChangesetLike[];
  workspace: Set<string>;
  ignore: string[];
}

export async function setupLegacyChangesets(): Promise<LegacyChangesetSetup> {
  const cwd = process.cwd();
  const packages = await getPackages(cwd);
  const { config, errors } = await readConfig(cwd, packages);
  if (errors) throw new Error(`Invalid changesets config:\n${errors.join('\n')}`);

  return {
    changesets: await readChangesets(cwd),
    workspace: new Set(packages.packages.map((p) => p.packageJson.name)),
    ignore: config.ignore,
  };
}

export function validateLegacyChangesets({
  changesets,
  workspace,
  ignore,
}: LegacyChangesetSetup): void {
  const problems = unreleasableChangesets(changesets, workspace, ignore);
  if (problems.length > 0) {
    throw new Error(
      `Changesets this legacy branch can't release:\n${problems.map((p) => `  - ${p}`).join('\n')}`
    );
  }
  console.log(`✅ All ${changesets.length} pending changeset(s) can be released from this branch.`);
}
