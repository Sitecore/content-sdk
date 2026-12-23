import { runMain } from '../../changesets/utils.ts';
import { setupLegacyChangesets, validateLegacyChangesets } from './common.ts';

/** Legacy changesets guard of release/legacy/** (publish_stable_release_prep.yml, pr_release_branch_guards.yml). */
export async function main(): Promise<void> {
  const setup = await setupLegacyChangesets();
  validateLegacyChangesets(setup);
}

runMain(import.meta.url, main);
