import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

const resolveBin = packageName => {
  const manifestPath = require.resolve(`${packageName}/package.json`);
  const { bin } = require(manifestPath);
  const relativeBin = typeof bin === "string" ? bin : bin[packageName];
  return path.join(path.dirname(manifestPath), relativeBin);
};

export const findBin = packageName => {
  try {
    return resolveBin(packageName);
  } catch {
    return null;
  }
};
