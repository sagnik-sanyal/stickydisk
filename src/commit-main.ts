import * as core from "@actions/core";
import { getInput } from "@actions/core";
import { normalizeMountPath } from "./path";
import { commitOrCleanup, unmountStickyDisk } from "./sticky-disk";

// Entry point for the `stickydisk/commit` action. Unlike the default action,
// which mounts in its main phase and auto-commits in its post phase, this action
// runs as a regular step: it unmounts and commits a sticky disk that was
// previously mounted with the `stickydisk/mount` action. Devs control whether
// and when this runs via normal workflow conditions (e.g. `if:`). The cache is
// still never committed when a previous step in the job failed or was cancelled.
async function run(): Promise<void> {
  const rawPath = getInput("path");
  const exposeId = getInput("expose-id");
  const stickyDiskKey = getInput("key");

  if (!rawPath || !exposeId || !stickyDiskKey) {
    core.warning(
      "Missing required input (path, expose-id or key); cannot commit sticky disk. " +
        "Pass the outputs from the stickydisk/mount step.",
    );
    return;
  }

  const stickyDiskPath = normalizeMountPath(rawPath);
  core.info(
    `Committing sticky disk at ${stickyDiskPath} with key ${stickyDiskKey}`,
  );

  try {
    const { mounted, fsDiskUsageBytes } =
      await unmountStickyDisk(stickyDiskPath);
    if (!mounted) {
      core.info(`${stickyDiskPath} is not mounted; nothing to commit.`);
      return;
    }

    await commitOrCleanup(exposeId, stickyDiskKey, fsDiskUsageBytes);
  } catch (error) {
    if (error instanceof Error) {
      core.warning(
        `Failed to commit sticky disk at ${stickyDiskPath}: ${error}`,
      );
    }
  }
}

run();
