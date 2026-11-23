import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pluginRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifests = ["package.json", "package-lock.json"];
const staleLockMilliseconds = 10 * 60 * 1000;

export const installedDirOf = dataDir => path.join(dataDir, "current");
export const lockDirOf = dataDir => path.join(dataDir, "install.lock");
export const errorLogOf = dataDir => path.join(dataDir, "install-error.log");

const isSameFile = (source, destination) => {
  if (!existsSync(destination)) return false;
  return readFileSync(source).equals(readFileSync(destination));
};

const isInstalled = dataDir => {
  const installedDir = installedDirOf(dataDir);
  return [
    ...manifests.map(file => isSameFile(path.join(pluginRoot, file), path.join(installedDir, file))),
    existsSync(path.join(installedDir, "node_modules/eslint"))
  ].every(Boolean);
};

const isStaleLock = lockDir => Date.now() - statSync(lockDir).mtimeMs > staleLockMilliseconds;

const acquireLock = dataDir => {
  const lockDir = lockDirOf(dataDir);
  try {
    mkdirSync(lockDir);
    return true;
  } catch {
    if (!isStaleLock(lockDir)) return false;
    rmSync(lockDir, { recursive: true, force: true });
    return acquireLock(dataDir);
  }
};

const runNpmCi = cwd =>
  spawnSync("npm", ["ci", "--no-audit", "--no-fund", "--loglevel=error"], {
    cwd,
    encoding: "utf8",
    shell: process.platform === "win32"
  });

const installFresh = dataDir => {
  const stagingDir = path.join(dataDir, `staging-${process.pid}`);
  rmSync(stagingDir, { recursive: true, force: true });
  mkdirSync(stagingDir, { recursive: true });
  manifests.forEach(file => copyFileSync(path.join(pluginRoot, file), path.join(stagingDir, file)));
  const result = runNpmCi(stagingDir);
  if (result.status !== 0) {
    const reason = result.error?.message ?? result.stderr;
    writeFileSync(errorLogOf(dataDir), `${new Date().toISOString()} npm ci failed: ${reason}\n`);
    rmSync(stagingDir, { recursive: true, force: true });
    console.error(`vemos-standards could not install its lint dependencies: ${reason}`);
    return 1;
  }
  rmSync(installedDirOf(dataDir), { recursive: true, force: true });
  renameSync(stagingDir, installedDirOf(dataDir));
  rmSync(errorLogOf(dataDir), { force: true });
  return 0;
};

const install = dataDir => {
  if (isInstalled(dataDir)) return 0;
  mkdirSync(dataDir, { recursive: true });
  if (!acquireLock(dataDir)) return 0;
  try {
    return installFresh(dataDir);
  } finally {
    rmSync(lockDirOf(dataDir), { recursive: true, force: true });
  }
};

const isEntryPoint = process.argv[1] === fileURLToPath(import.meta.url);

if (isEntryPoint) {
  const dataDir = process.argv[2];
  if (dataDir) {
    process.exitCode = install(dataDir);
  } else {
    console.error("vemos-standards: CLAUDE_PLUGIN_DATA was not passed to installDependencies.mjs");
    process.exitCode = 1;
  }
}
