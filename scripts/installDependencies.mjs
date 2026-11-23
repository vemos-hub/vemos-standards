import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";

const pluginRoot = path.resolve(import.meta.dirname, "..");
const manifests = ["package.json", "package-lock.json"];

const isSameFile = (source, destination) => {
  if (!existsSync(destination)) return false;
  return readFileSync(source).equals(readFileSync(destination));
};

const install = dataDir => {
  const isInstalled = [
    ...manifests.map(file => isSameFile(path.join(pluginRoot, file), path.join(dataDir, file))),
    existsSync(path.join(dataDir, "node_modules/eslint"))
  ].every(Boolean);
  if (isInstalled) return 0;
  mkdirSync(dataDir, { recursive: true });
  manifests.forEach(file => copyFileSync(path.join(pluginRoot, file), path.join(dataDir, file)));
  const result = spawnSync("npm", ["ci", "--no-audit", "--no-fund", "--silent"], {
    cwd: dataDir,
    encoding: "utf8"
  });
  if (result.status === 0) return 0;
  console.error(`vemos-standards could not install its lint dependencies: ${result.stderr}`);
  return 1;
};

const main = () => {
  const dataDir = process.argv[2];
  if (!dataDir) {
    console.error("vemos-standards: CLAUDE_PLUGIN_DATA was not passed to installDependencies.mjs");
    return 1;
  }
  return install(dataDir);
};

process.exitCode = main();
