import { readdirSync } from "node:fs";
import path from "node:path";
import { classify } from "../boundaries/classify.mjs";
import { limits } from "../limits.mjs";
import { testFileSuffix } from "../structure.mjs";
import { baseRef, existsAt, renamesSinceBase } from "./git.mjs";
import { folderLimitOf, readCrowdedFolders } from "./crowdedFolders.mjs";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

const areasWithFolderLimit = ["unit", "kernel", "clients", "composition", "schema"];

const codeFile = /\.(ts|js|mjs)$/;

export const countCodeFiles = names =>
  names.filter(name => codeFile.test(name) && !testFileSuffix.test(name) && !name.endsWith(".d.ts"))
    .length;

export const newFileProblem = described => {
  if (described.isTest) return null;
  if (described.area === "unknown")
    return {
      kind: "unknownArea",
      file: described.file
    };
  const folderLimit = described.folderLimit ?? limits.folderCodeFiles;
  const isCrowded = [
    areasWithFolderLimit.includes(described.area),
    described.folderCodeFiles > folderLimit
  ].every(Boolean);
  return isCrowded
    ? {
        kind: "crowdedFolder",
        file: described.file,
        folderCodeFiles: described.folderCodeFiles,
        folderLimit
      }
    : null;
};

const describeFile = (file, crowded) => {
  const element = classify(repoRoot, path.resolve(repoRoot, file));
  const folder = path.dirname(file).split(path.sep).join("/");
  return {
    file,
    area: element?.area ?? "outsideSrc",
    isTest: element?.isTest ?? false,
    folderCodeFiles: countCodeFiles(readdirSync(path.dirname(file))),
    folderLimit: folderLimitOf(crowded, folder)
  };
};

export const newSinceBase = files => {
  const renamed = renamesSinceBase();
  return files.filter(file => !renamed.has(file) && !existsAt(baseRef(), file));
};

export const findNewFileProblems = files => {
  const crowded = readCrowdedFolders();
  return newSinceBase(files)
    .map(file => describeFile(file, crowded))
    .map(newFileProblem)
    .filter(Boolean);
};
