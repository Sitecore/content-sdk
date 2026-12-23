/**
 * Shared setup and sync operations used by the branch-specific post-release scripts.
 *
 * Input (env):
 * - GITHUB_REF_NAME: the release branch
 * - RELEASE_SHA: the commit the publish run released (default: GITHUB_SHA, then HEAD)
 * - BASE_SHA: the commit before the release (default: the release commit's first parent)
 * - PUBLISHED_PACKAGES: changesets/action `published-packages` JSON (optional; a re-run of the
 *   sync job passes the same list; without it, the release's packages found on npm)
 * - GH_TOKEN: for the conflict PR to dev
 */
/* eslint-disable jsdoc/require-jsdoc */
/* eslint-disable jsdoc/require-param */

import { execFileSync } from 'child_process';
import { getPackages } from '@manypkg/get-packages';
import { createLegacyBranches, refreshLegacyLockfiles } from './create-legacy-branches.ts';
import {
  changedVersions,
  git,
  tryGit,
  holdsVersions,
  isUnsetSha,
  npmInfo,
  releaseTag,
  repoPath,
  updateLockfile,
  versionsAt,
  type PackageVersion,
  type WorkspacePackage,
} from '../utils.ts';
import { MAIN_BRANCH, RELEASE_LATEST } from '../../constants.ts';

export { refreshLegacyLockfiles };

/** The release a post-release run is for. */
export interface SyncContext {
  branch: string;
  releaseSha: string;
  published: PackageVersion[];
}

// eslint-disable-next-line no-unused-vars
type Step = (ctx: SyncContext) => unknown;

/**
 * The release's published packages: those changesets/action reports for this run (authoritative,
 * even while npm metadata lags) plus the release's other packages that are on npm (published by an
 * earlier attempt).
 */
export function releasedPackages(
  changed: PackageVersion[],
  lookup: typeof npmInfo,
  reported: PackageVersion[] = []
): PackageVersion[] {
  const isReported = (pkg: PackageVersion) =>
    reported.some((r) => r.name === pkg.name && r.version === pkg.version);
  const fromNpm = changed.filter(
    (pkg) => !isReported(pkg) && lookup(pkg.name)?.versions.includes(pkg.version)
  );
  return [...reported, ...fromNpm];
}

/** Repo-relative directories of the published packages. Throws on a package not in the workspace. */
export function publishedPackageDirs(
  packages: WorkspacePackage[],
  rootDir: string,
  published: PackageVersion[]
): string[] {
  const dirs = new Map(packages.map((pkg) => [pkg.packageJson.name, pkg.dir]));
  return published.map(({ name }) => {
    const dir = dirs.get(name);
    if (!dir) throw new Error(`Published package ${name} is not in the workspace.`);
    return repoPath(rootDir, dir);
  });
}

/**
 * Dev release: re-create `release/latest` at the release commit. Skipped when it already holds the
 * release or newer (a re-run after a later release must not roll it back).
 */
export async function latestBranchSync({ releaseSha, published }: SyncContext): Promise<void> {
  if (
    tryGit('fetch', 'origin', RELEASE_LATEST) !== null &&
    holdsVersions(published, await versionsAt(`origin/${RELEASE_LATEST}`))
  ) {
    console.log(`${RELEASE_LATEST} already holds these versions or newer; nothing to sync.`);
    return;
  }
  git('push', '-f', 'origin', `${releaseSha}:refs/heads/${RELEASE_LATEST}`);
  console.log(`✅ Re-created ${RELEASE_LATEST} at ${releaseSha.slice(0, 7)}.`);
}

/**
 * Product / hotfix release: overlay the published packages' directories from the release commit
 * onto `release/latest`, refresh `yarn.lock` and commit. Skipped when it already holds the release
 * or newer (a re-run after a later release must not roll it back).
 */
export async function latestPackagesSync({
  branch,
  releaseSha,
  published,
}: SyncContext): Promise<void> {
  if (tryGit('fetch', 'origin', RELEASE_LATEST) === null) {
    throw new Error(
      `${RELEASE_LATEST} does not exist yet. Create it once from the last dev release commit, ` +
        `e.g. git push origin <sha>:refs/heads/${RELEASE_LATEST}.`
    );
  }
  if (holdsVersions(published, await versionsAt(`origin/${RELEASE_LATEST}`))) {
    console.log(`${RELEASE_LATEST} already holds these versions or newer; nothing to sync.`);
    return;
  }

  const { packages, rootDir } = await getPackages(process.cwd());
  const publishedPackages = publishedPackageDirs(packages, rootDir, published);

  git('checkout', '-q', '-B', RELEASE_LATEST, `origin/${RELEASE_LATEST}`);
  try {
    git('restore', `--source=${releaseSha}`, '--staged', '--worktree', '--', ...publishedPackages);
    updateLockfile();
    git('add', '--', 'yarn.lock', ...publishedPackages);
    if (git('diff', '--cached', '--name-only') === '') {
      console.log(`${RELEASE_LATEST} already holds these packages; nothing to commit.`);
    } else {
      const released = published.map(releaseTag).join(', ');
      git('commit', '-q', '-m', `[ci] Latest release from ${branch}: ${released}`);
      git('push', 'origin', `HEAD:refs/heads/${RELEASE_LATEST}`);
    }
    console.log(`✅ Synced ${publishedPackages.join(', ')} onto ${RELEASE_LATEST}.`);
  } finally {
    git('checkout', '-q', '-f', '--detach', releaseSha);
  }
}

/**
 * Product / hotfix release: cherry-picks the release commit (version bump and changelogs) onto dev.
 * Skipped when dev already holds the versions; on conflicts, opens a PR from a sync branch.
 */
export async function devBranchSync({
  branch,
  releaseSha,
  published,
}: SyncContext): Promise<'picked' | 'already-on-dev' | 'conflict-pr'> {
  git('fetch', 'origin', MAIN_BRANCH);
  if (holdsVersions(published, await versionsAt(`origin/${MAIN_BRANCH}`))) {
    console.log(`  ${MAIN_BRANCH} already has these versions; nothing to cherry-pick.`);
    return 'already-on-dev';
  }

  // a merge-commit release needs -m 1; a squash/rebase merge is single-parent
  const parents = git('rev-list', '--parents', '-n', '1', releaseSha).split(' ').length - 1;
  const mainline = parents >= 2 ? ['-m', '1'] : [];
  git('checkout', '-q', '-B', MAIN_BRANCH, `origin/${MAIN_BRANCH}`);
  if (tryGit('cherry-pick', ...mainline, releaseSha) !== null) {
    git('push', 'origin', `HEAD:${MAIN_BRANCH}`);
    console.log(`  cherry-picked ${releaseSha.slice(0, 7)} onto ${MAIN_BRANCH}`);
    return 'picked';
  }

  // Conflicts: commit the conflicted state on a sync branch and open a PR so the conflict markers
  // can be resolved and reviewed before landing on dev.
  const syncBranch = `chore/sync-${branch.replace(/\//g, '-')}-to-dev`;
  git('add', '-A');
  git('-c', 'core.editor=true', 'cherry-pick', '--continue');
  git('push', '-f', 'origin', `HEAD:refs/heads/${syncBranch}`);
  try {
    const url = execFileSync(
      'gh',
      [
        'pr',
        'create',
        '--base',
        MAIN_BRANCH,
        '--head',
        syncBranch,
        '--title',
        `[csdk] Sync ${branch} release to dev`,
        '--body',
        `Automated cherry-pick of \`${releaseSha}\` (${branch} version bump) onto dev hit ` +
          'conflicts. Resolve the conflict markers in this PR before merging.',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }
    ).trim();
    console.log(`  ⚠️ cherry-pick conflicts; opened ${url} from ${syncBranch} to ${MAIN_BRANCH}`);
  } catch (error) {
    // A re-run finds the PR of its first attempt (the force-push above updated it). Any other
    // failure (auth, network, ...) fails the step: the bump must not silently miss dev.
    const stderr = String((error as { stderr?: string }).stderr ?? '');
    if (!stderr.includes('already exists')) {
      throw new Error(`Couldn't open the sync PR from ${syncBranch}: ${stderr.trim() || error}`);
    }
    console.log(`  ⚠️ cherry-pick conflicts; the PR from ${syncBranch} already exists (updated).`);
  }
  return 'conflict-pr';
}

/**
 * Runs the steps one by one and stops at the first failure: a later step may depend on an earlier
 * one (the `release/latest` sync must wait for the legacy branches, which are cut from it). Every
 * step is idempotent: fix the cause and re-run the sync job ("Re-run failed jobs").
 */
export async function runSteps(steps: Step[], ctx: SyncContext): Promise<void> {
  for (const step of steps) {
    console.log(`\n▶ ${step.name}`);
    try {
      await step(ctx);
    } catch (error) {
      throw new Error(`${step.name}: ${(error as Error).message}`);
    }
  }
}

/** Legacy branches are cut from `release/latest` before this release, so this runs before the sync. */
export function createLegacyBranchesOnMajor({ published }: SyncContext): Promise<void> {
  return createLegacyBranches(published);
}

export async function setupPostReleaseSync(): Promise<SyncContext | null> {
  const branch = process.env.GITHUB_REF_NAME;
  if (!branch) throw new Error('GITHUB_REF_NAME is not set.');
  const releaseSha = git('rev-parse', process.env.RELEASE_SHA || process.env.GITHUB_SHA || 'HEAD');
  const envBase = process.env.BASE_SHA ?? '';
  const base = isUnsetSha(envBase) ? `${releaseSha}^1` : envBase;

  // changesets/action's published-packages, passed on by publish_stable_release_prep.yml
  const reported: PackageVersion[] = JSON.parse(process.env.PUBLISHED_PACKAGES || '[]');
  const published = releasedPackages(await changedVersions(base, releaseSha), npmInfo, reported);
  if (published.length === 0) {
    console.log(`No package of release ${releaseSha.slice(0, 7)} is on npm; nothing to sync.`);
    return null;
  }
  console.log(
    `Release ${releaseSha.slice(0, 7)} on ${branch}: ${published.map(releaseTag).join(', ')}`
  );

  return { branch, releaseSha, published };
}
