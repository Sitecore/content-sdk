import { runMain } from '../../changesets/utils.ts';
import {
  setupProductScope,
  setupReleaseVersions,
  validateProductScope,
  validateReleaseVersions,
} from './common.ts';

/**
 * Release guards of release/product/** (publish_stable_release_prep.yml,
 * pr_release_branch_guards.yml): the product scope (nothing for, or cascading into, the left-out
 * packages), then the release versions.
 */
export async function main(): Promise<void> {
  validateProductScope(await setupProductScope());
  const candidates = await setupReleaseVersions();
  if (candidates) validateReleaseVersions(candidates);
}

runMain(import.meta.url, main);
