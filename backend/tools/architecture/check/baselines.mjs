import { readFileSync, writeFileSync } from "node:fs";
import { git, gitOutput, nulSeparated } from "./git.mjs";
import { crowdedFoldersGrowth, crowdedFoldersOf, crowdedFoldersPath } from "./crowdedFolders.mjs";

const suppressionsPath = "tools/architecture/suppressions.json";
const clonesBaselinePath = "tools/architecture/jscpd-baseline.json";

const pairs = items =>
  Array.from({ length: items.length / 3 }, (_, index) =>
    items.slice(index * 3, index * 3 + 3)
  );

export const stagedRenames = () =>
  new Map(
    pairs(
      nulSeparated(
        gitOutput(
          "diff",
          "--cached",
          "-M",
          "--name-status",
          "-z",
          "--diff-filter=R"
        )
      )
    ).map(([, from, to]) => [from, to])
  );

export const transferRenamedSuppressions = renames => {
  const suppressions = JSON.parse(readFileSync(suppressionsPath, "utf8"));
  const hasRenamedEntry = Object.keys(suppressions).some(file =>
    renames.has(file)
  );
  if (!hasRenamedEntry) return;
  const transferred = Object.fromEntries(
    Object.entries(suppressions).map(([file, rules]) => [
      renames.get(file) ?? file,
      rules
    ])
  );
  writeFileSync(suppressionsPath, `${JSON.stringify(transferred, null, 2)}\n`);
  git("add", suppressionsPath);
};

const readJsonAt = (revision, file) => {
  const text = gitOutput("show", `${revision}:${file}`);
  return text ? JSON.parse(text) : null;
};

const committedVersions = file =>
  ["HEAD", "MERGE_HEAD"]
    .map(revision => readJsonAt(revision, file))
    .filter(Boolean);

const highestCount = (versions, file, rule) =>
  Math.max(0, ...versions.map(version => version[file]?.[rule]?.count ?? 0));

const rulesPath = "tools/architecture/rules.mjs";

const lintConfigPaths = [
  rulesPath,
  "tools/architecture/eslint.config.mjs",
  "tools/architecture/restrictions/backend.mjs",
  "tools/architecture/restrictions/building.mjs"
];

const introducedRuleCheck = () => {
  const committedRules = lintConfigPaths
    .map(file => gitOutput("show", `HEAD:${file}`) ?? "")
    .join("\n");
  const stagedRules = gitOutput("show", `:${rulesPath}`) ?? "";
  return rule => {
    const quotedRule = `"${rule}"`;
    return [stagedRules.includes(quotedRule), !committedRules.includes(quotedRule)].every(
      Boolean
    );
  };
};

const increasedSuppressions = (versions, renames) => {
  const after = readJsonAt("", suppressionsPath) ?? {};
  const previousPath = new Map([...renames].map(([from, to]) => [to, from]));
  const isIntroducedRule = introducedRuleCheck();
  return Object.entries(after).flatMap(([file, rules]) =>
    Object.entries(rules)
      .filter(([rule]) => !isIntroducedRule(rule))
      .filter(
        ([rule, { count }]) =>
          count > highestCount(versions, previousPath.get(file) ?? file, rule)
      )
      .map(([rule]) => `${file}: ${rule}`)
  );
};

const fingerprintCount = baseline =>
  Object.keys(baseline?.fingerprints ?? {}).length;

const clonesBaselineGrowth = () => {
  const versions = committedVersions(clonesBaselinePath);
  if (!versions.length) return [];
  const before = Math.max(...versions.map(fingerprintCount));
  const after = fingerprintCount(readJsonAt("", clonesBaselinePath));
  return after > before
    ? [`${clonesBaselinePath}: ${after - before} more clones`]
    : [];
};

const crowdedFoldersBaselineGrowth = () =>
  crowdedFoldersGrowth(
    committedVersions(crowdedFoldersPath).map(crowdedFoldersOf),
    crowdedFoldersOf(readJsonAt("", crowdedFoldersPath))
  );

export const findBaselineGrowth = renames => {
  const versions = committedVersions(suppressionsPath);
  const suppressionGrowth = versions.length
    ? increasedSuppressions(versions, renames)
    : [];
  return [...suppressionGrowth, ...clonesBaselineGrowth(), ...crowdedFoldersBaselineGrowth()];
};
