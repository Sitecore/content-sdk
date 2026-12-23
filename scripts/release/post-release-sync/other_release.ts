import { runMain } from '../../changesets/utils.ts';
import { refreshLegacyLockfiles, runSteps, setupPostReleaseSync } from './common.ts';

/** Post-release sync of a legacy, ver1 or beta release (publish_post_release_sync.yml). */
export async function main(): Promise<void> {
  const context = await setupPostReleaseSync();
  if (!context) return;

  await runSteps([refreshLegacyLockfiles], context);
  console.log('\n✅ Post-release sync complete.');
}

runMain(import.meta.url, main);
