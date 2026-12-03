import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { limits } from "../limits.mjs";

export const crowdedFoldersPath = "tools/architecture/crowded-folders.json";

const emptyBaseline = () => {
  const folders = {};
  return {
    version: 1,
    folders
  };
};

export const crowdedFoldersOf = json => ({
  version: 1,
  folders: json?.folders ?? {}
});

export const parseCrowdedFolders = text =>
  text ? crowdedFoldersOf(JSON.parse(text)) : emptyBaseline();

export const readCrowdedFolders = () => {
  try {
    return parseCrowdedFolders(readFileSync(crowdedFoldersPath, "utf8"));
  } catch {
    return emptyBaseline();
  }
};

export const folderLimitOf = (baseline, folder) =>
  Math.max(limits.folderCodeFiles, baseline.folders[folder] ?? 0);

const highestFrozen = (versions, folder) =>
  Math.max(0, ...versions.map(version => version.folders[folder] ?? 0));

export const crowdedFoldersGrowth = (versions, after) => {
  if (!versions.length) return [];
  return Object.entries(after.folders)
    .filter(([folder, count]) => count > highestFrozen(versions, folder))
    .map(([folder, count]) => `${crowdedFoldersPath}: ${folder} frozen at ${count}`);
};

export const prunedCrowdedFolders = (baseline, countOf) => {
  const folders = Object.entries(baseline.folders)
    .map(([folder, frozen]) => [folder, Math.min(frozen, countOf(folder))])
    .filter(([, count]) => count > limits.folderCodeFiles)
    .sort(([left], [right]) => left.localeCompare(right));
  return {
    version: 1,
    folders: Object.fromEntries(folders)
  };
};

export const writeCrowdedFolders = baseline => {
  writeFileSync(crowdedFoldersPath, `${JSON.stringify(baseline, null, 2)}\n`);
};

export const listFolder = folder => {
  try {
    return readdirSync(folder);
  } catch {
    return [];
  }
};
