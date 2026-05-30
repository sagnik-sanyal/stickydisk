import * as core from "@actions/core";
import { getState } from "@actions/core";
import {
  cleanupStickyDiskWithoutCommit,
  commitOrCleanup,
  unmountStickyDisk,
} from "./sticky-disk";

async function run(): Promise<void> {
  const stickyDiskPath = getState("STICKYDISK_PATH");
  const exposeId = getState("STICKYDISK_EXPOSE_ID");
  const stickyDiskKey = getState("STICKYDISK_KEY");

  if (!stickyDiskPath) {
    core.debug("No STICKYDISK_PATH in state, skipping unmount");
    return;
  }

  try {
    const { mounted, fsDiskUsageBytes } =
      await unmountStickyDisk(stickyDiskPath);
    if (!mounted) {
      return;
    }

    const stickyDiskError = getState("STICKYDISK_ERROR") === "true";
    if (stickyDiskError) {
      core.warning(
        "Skipping sticky disk commit due to sticky disk error during setup",
      );
      await cleanupStickyDiskWithoutCommit(exposeId, stickyDiskKey);
      return;
    }

    await commitOrCleanup(exposeId, stickyDiskKey, fsDiskUsageBytes);
  } catch (error) {
    if (error instanceof Error) {
      core.warning(
        `Failed to cleanup and commit sticky disk at ${stickyDiskPath}: ${error}`,
      );
    }
  }
}

run();
