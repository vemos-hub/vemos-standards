import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const standardsRoot = path.resolve(import.meta.dirname, "..");

const isSpec = file => file.endsWith(".spec.mjs");

const profiles = {
  backend: [
    { from: "common", to: "tools/architecture", accept: () => true },
    { from: "backend/tools/architecture", to: "tools/architecture", accept: () => true },
    { from: "backend/.claude/rules", to: ".claude/rules", accept: () => true }
  ],
  frontend: [
    { from: "common/rules", to: "tools/standards/rules", accept: file => !isSpec(file) },
    { from: "frontend/tools/standards", to: "tools/standards", accept: () => true }
  ]
};

const versionFileOf = {
  backend: "tools/architecture/standards-version.json",
  frontend: "tools/standards/standards-version.json"
};

const listFiles = directory =>
  readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(directory, path.join(entry.parentPath, entry.name)));

const plannedCopies = (profile, target) =>
  profiles[profile].flatMap(({ from, to, accept }) =>
    listFiles(path.join(standardsRoot, from))
      .filter(accept)
      .map(file => ({
        source: path.join(standardsRoot, from, file),
        destination: path.join(target, to, file)
      }))
  );

const isSameContent = ({ source, destination }) => {
  if (!existsSync(destination)) return false;
  return readFileSync(source).equals(readFileSync(destination));
};

const standardsCommit = () =>
  execFileSync("git", ["-C", standardsRoot, "rev-parse", "--short", "HEAD"], {
    encoding: "utf8"
  }).trim();

const readRepos = () =>
  JSON.parse(readFileSync(path.join(standardsRoot, "repos.json"), "utf8"));

const findRepo = name => {
  const repo = readRepos().find(entry => entry.name === name);
  if (!repo) throw new Error(`${name} is not listed in repos.json`);
  return repo;
};

const reportDrift = (name, drifted) => {
  if (!drifted.length) {
    console.log(`${name}: in sync`);
    return 0;
  }
  console.error(`${name}: ${drifted.length} files differ from aipensa-standards`);
  drifted.forEach(({ destination }) => console.error(`  ${destination}`));
  return 1;
};

const writeVersion = (target, profile) => {
  const version = {
    source: "vemos-hub/aipensa-standards",
    commit: standardsCommit()
  };
  const file = path.join(target, versionFileOf[profile]);
  writeFileSync(file, `${JSON.stringify(version, null, 2)}\n`);
};

const syncPackage = ({ name, profile, checkout, packagePath, isCheck }) => {
  const target = path.join(checkout, packagePath);
  const drifted = plannedCopies(profile, target).filter(copy => !isSameContent(copy));
  if (isCheck) return reportDrift(`${name}/${packagePath}`, drifted);
  drifted.forEach(({ source, destination }) => {
    mkdirSync(path.dirname(destination), { recursive: true });
    cpSync(source, destination);
  });
  writeVersion(target, profile);
  console.log(`${name}/${packagePath}: ${drifted.length} files updated`);
  return 0;
};

const main = () => {
  const { values } = parseArgs({
    options: {
      repo: { type: "string" },
      into: { type: "string" },
      check: { type: "boolean", default: false }
    }
  });
  const { name, profile, packages } = findRepo(values.repo);
  const checkout = path.resolve(values.into);
  const exitCodes = packages.map(packagePath =>
    syncPackage({ name, profile, checkout, packagePath, isCheck: values.check })
  );
  process.exitCode = Math.max(0, ...exitCodes);
};

main();
