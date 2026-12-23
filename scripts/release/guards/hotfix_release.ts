import { runMain } from '../../changesets/utils.ts';
import {
  setupMajorChangesets,
  setupReleaseVersions,
  validateNoMajorChangesets,
  validateReleaseVersions,
} from './common.ts';

/**
 * Release guards of release/hotfix/** (publish_stable_release_prep.yml, pr_release_branch_guards.yml): no major
 * changesets, then the release versions.
 */
export async function main(): Promise<void> {
  validateNoMajorChangesets(await setupMajorChangesets());
  const candidates = await setupReleaseVersions();
  if (candidates) validateReleaseVersions(candidates);
}

runMain(import.meta.url, main);
