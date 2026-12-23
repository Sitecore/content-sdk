import { runMain } from '../../changesets/utils.ts';
import {
  createLegacyBranchesOnMajor,
  devBranchSync,
  latestPackagesSync,
  refreshLegacyLockfiles,
  runSteps,
  setupPostReleaseSync,
} from './common.ts';

/** Post-release sync of a product release from release/product/** (publish_post_release_sync.yml). */
export async function main(): Promise<void> {
  const context = await setupPostReleaseSync();
  if (!context) return;

  await runSteps(
    [createLegacyBranchesOnMajor, latestPackagesSync, refreshLegacyLockfiles, devBranchSync],
    context
  );
  console.log('\n✅ Post-release sync complete.');
}

runMain(import.meta.url, main);
