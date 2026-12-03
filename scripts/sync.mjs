import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readFileSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const standardsRoot = path.resolve(import.meta.dirname, "..");

const isSpec = file => file.endsWith(".spec.mjs");

const profiles = {
  backend: [
    {
      from: "common",
      to: "tools/architecture",
      accept: () => true
    },
    {
      from: "backend/tools/architecture",
      to: "tools/architecture",
      accept: () => true
    },
    {
      from: "backend/.claude/rules",
      to: ".claude/rules",
      accept: () => true
    },
    {
      from: "formatting",
      to: ".",
      accept: file => !isSpec(file)
    }
  ],
  frontend: [
    {
      from: "common/rules",
      to: "tools/standards/rules",
      accept: file => !isSpec(file)
    },
    {
      from: "common/formatting",
      to: "tools/standards/formatting",
      accept: file => !isSpec(file)
    },
    {
      from: "frontend/tools/standards",
      to: "tools/standards",
      accept: () => true
    },
    {
      from: "formatting",
      to: ".",
      accept: file => !isSpec(file)
    }
  ]
};

const versionFileOf = {
  backend: "tools/architecture/standards-version.json",
  frontend: "tools/standards/standards-version.json"
};

const usage =
  "usage: node scripts/sync.mjs --repo <name in repos.json> --into <checkout of the repo> [--check]";

const execOptions = {
  encoding: "utf8"
};

const creationOptions = {
  recursive: true
};

const repoOption = {
  type: "string"
};

const intoOption = {
  type: "string"
};

const checkOption = {
  type: "boolean",
  default: false
};

const options = {
  repo: repoOption,
  into: intoOption,
  check: checkOption
};

const argumentOptions = {
  options
};

const gitInStandards = (...args) =>
  execFileSync("git", ["-C", standardsRoot, ...args], execOptions);

const trackedFiles = directory =>
  gitInStandards("ls-files", "-z", "--", directory)
    .split("\0")
    .filter(Boolean)
    .map(file => path.relative(directory, file));

const plannedCopies = profile =>
  profiles[profile].flatMap(entry =>
    trackedFiles(entry.from)
      .filter(entry.accept)
      .map(file => ({
        source: path.join(standardsRoot, entry.from, file),
        managedPath: path.join(entry.to, file)
      }))
  );

const isSameContent = (source, destination) => {
  if (!existsSync(destination)) return false;
  return readFileSync(source).equals(readFileSync(destination));
};

const readRepos = () => JSON.parse(readFileSync(path.join(standardsRoot, "repos.json"), "utf8"));

const findRepo = name => {
  const repo = readRepos().find(entry => entry.name === name);
  if (!repo) throw new Error(`${name} is not listed in repos.json\n${usage}`);
  return repo;
};

const readPreviousManaged = versionFile => {
  if (!existsSync(versionFile)) return [];
  return JSON.parse(readFileSync(versionFile, "utf8")).files ?? [];
};

const assertCleanStandards = () => {
  const pending = gitInStandards("status", "--porcelain").trim();
  if (pending) throw new Error("vemos-standards has uncommitted changes; commit before syncing");
};

const assertPackageExists = target => {
  const hasPackage = existsSync(path.join(target, "package.json"));
  if (!hasPackage) throw new Error(`${target} has no package.json; check --into`);
};

const reportDrift = (label, drifted, stale) => {
  const problems = [
    ...drifted.map(file => `differs: ${file}`),
    ...stale.map(file => `stale: ${file}`)
  ];
  if (!problems.length) {
    console.log(`${label}: in sync`);
    return 0;
  }
  console.error(`${label}: ${problems.length} files out of vemos-standards`);
  problems.forEach(problem => console.error(`  ${problem}`));
  return 1;
};

const writeVersion = (versionFile, files) => {
  const version = {
    source: "vemos-hub/vemos-standards",
    commit: gitInStandards("rev-parse", "--short", "HEAD").trim(),
    files
  };
  writeFileSync(versionFile, `${JSON.stringify(version, null, 2)}\n`);
};

const syncPackage = syncTarget => {
  const label = syncTarget.label;
  const profile = syncTarget.profile;
  const target = syncTarget.target;
  assertPackageExists(target);
  const versionFile = path.join(target, versionFileOf[profile]);
  const copies = plannedCopies(profile);
  const managedFiles = copies.map(copy => copy.managedPath).sort();
  const drifted = copies.filter(
    copy => !isSameContent(copy.source, path.join(target, copy.managedPath))
  );
  const stale = readPreviousManaged(versionFile)
    .filter(file => !managedFiles.includes(file))
    .filter(file => existsSync(path.join(target, file)));
  if (syncTarget.isCheck)
    return reportDrift(
      label,
      drifted.map(copy => copy.managedPath),
      stale
    );
  drifted.forEach(copy => {
    const destination = path.join(target, copy.managedPath);
    mkdirSync(path.dirname(destination), creationOptions);
    cpSync(copy.source, destination);
  });
  stale.forEach(file => rmSync(path.join(target, file)));
  writeVersion(versionFile, managedFiles);
  console.log(`${label}: ${drifted.length} updated, ${stale.length} removed`);
  return 0;
};

const main = () => {
  const parsed = parseArgs(argumentOptions);
  const values = parsed.values;
  const hasRequiredArgs = [values.repo, values.into].every(Boolean);
  if (!hasRequiredArgs) {
    console.error(usage);
    process.exitCode = 1;
    return;
  }
  const repo = findRepo(values.repo);
  if (!values.check) assertCleanStandards();
  const checkout = path.resolve(values.into);
  const exitCodes = repo.packages.map(packagePath => {
    const syncTarget = {
      label: `${repo.name}/${packagePath}`,
      profile: repo.profile,
      target: path.join(checkout, packagePath),
      isCheck: values.check
    };
    return syncPackage(syncTarget);
  });
  process.exitCode = Math.max(0, ...exitCodes);
};

main();
