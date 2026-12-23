import { runMain } from '../../changesets/utils.ts';
import {
  createLegacyBranchesOnMajor,
  latestBranchSync,
  refreshLegacyLockfiles,
  runSteps,
  setupPostReleaseSync,
} from './common.ts';

/** Post-release sync of a full release from dev (publish_post_release_sync.yml). */
export async function main(): Promise<void> {
  const context = await setupPostReleaseSync();
  if (!context) return;

  await runSteps([createLegacyBranchesOnMajor, latestBranchSync, refreshLegacyLockfiles], context);
  console.log('\n✅ Post-release sync complete.');
}

runMain(import.meta.url, main);
