import { existsSync, statSync } from "node:fs";
import path from "node:path";

const extensions = [".ts", ".js", ".mjs"];

const isFile = candidate =>
  existsSync(candidate) && statSync(candidate).isFile();

const candidatesFor = basePath => [
  basePath,
  ...extensions.map(extension => `${basePath}${extension}`),
  ...extensions.map(extension => path.join(basePath, `index${extension}`))
];

export const resolveImport = (importerPath, specifier) => {
  if (!specifier.startsWith(".")) return null;
  const basePath = path.resolve(path.dirname(importerPath), specifier);
  return candidatesFor(basePath).find(isFile) ?? null;
};
