import { runMain } from '../../changesets/utils.ts';
import {
  devBranchSync,
  latestPackagesSync,
  refreshLegacyLockfiles,
  runSteps,
  setupPostReleaseSync,
} from './common.ts';

/** Post-release sync of a hotfix / feature release from release/hotfix/** (publish_post_release_sync.yml). */
export async function main(): Promise<void> {
  const context = await setupPostReleaseSync();
  if (!context) return;

  await runSteps([latestPackagesSync, refreshLegacyLockfiles, devBranchSync], context);
  console.log('\n✅ Post-release sync complete.');
}

runMain(import.meta.url, main);
