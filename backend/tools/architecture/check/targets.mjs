import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { gitOutput, mergeHead, nulSeparated } from "./git.mjs";

const sourcePattern =
  /^(src\/.+\.ts|scripts\/.+\.mjs|tools\/architecture\/.+\.mjs)$/;

export const baselineFiles = [
  "tools/architecture/suppressions.json",
  "tools/architecture/jscpd-baseline.json",
  "tools/architecture/crowded-folders.json"
];

export const toProjectPath = filePath =>
  path
    .relative(process.cwd(), path.resolve(filePath))
    .split(path.sep)
    .join("/");

const stagedNames = (...extra) =>
  nulSeparated(
    gitOutput(
      "diff",
      "--cached",
      "--name-only",
      "-z",
      "--diff-filter=ACMR",
      ...extra
    )
  );

const changedAgainstIncomingBranch = files => {
  const incoming = mergeHead();
  if (!incoming) return files;
  const ours = new Set(stagedNames(incoming));
  return files.filter(file => ours.has(file));
};

export const stagedFiles = () => changedAgainstIncomingBranch(stagedNames());

const readHookEvent = () => {
  try {
    return JSON.parse(readFileSync(0, "utf8"));
  } catch {
    return {};
  }
};

export const editedFileFromHook = () =>
  [readHookEvent().tool_input?.file_path].filter(Boolean).map(toProjectPath);

export const onlyArchitectureTargets = files =>
  files
    .map(toProjectPath)
    .filter(file => sourcePattern.test(file))
    .filter(file => existsSync(file));
