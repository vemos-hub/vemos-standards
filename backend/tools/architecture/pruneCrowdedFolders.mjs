import path from "node:path";
import { countCodeFiles } from "./check/newFiles.mjs";
import { listFolder, prunedCrowdedFolders, readCrowdedFolders, writeCrowdedFolders } from "./check/crowdedFolders.mjs";

process.chdir(path.resolve(import.meta.dirname, "../.."));

const countOf = folder => countCodeFiles(listFolder(folder));

writeCrowdedFolders(prunedCrowdedFolders(readCrowdedFolders(), countOf));
