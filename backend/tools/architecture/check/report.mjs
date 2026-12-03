import { limits } from "../limits.mjs";
import { countChangedLines } from "./changedLines.mjs";

const maxClonesShown = 5;

const noGroups = {};

const groupByFile = violations =>
  violations.reduce(
    (groups, violation) => ({
      ...groups,
      [violation.file]: [...(groups[violation.file] ?? []), violation]
    }),
    noGroups
  );

const relevantViolations = (file, violations) => {
  const touched = violations.filter(
    violation => countChangedLines(file, violation.line, violation.endLine) > 0
  );
  return touched.length ? touched : violations;
};

const formatLintGroup = ([file, violations]) =>
  [
    file,
    ...relevantViolations(file, violations).map(
      violation => `  ${violation.line}  ${violation.rule}  ${violation.text}`
    )
  ].join("\n");

const formatGrowth = growth =>
  `${growth.file} is frozen above ${limits.fileLines} lines of code and grew ${
    growth.after - growth.before
  } lines on this branch (tolerance: ${
    limits.legacyGrowthTolerance
  }). New code goes to the owning module or subdomain, called from here.`;

const newFileMessages = {
  unknownArea: problem =>
    `${problem.file} is a new file outside the known areas of src/. It is born in the owning module (modules/<m>), in clients/, platform/, shared/, schema/ or composition/; .claude/rules/backend-architecture.md has the map.`,
  crowdedFolder: problem =>
    `${problem.file} goes into a folder with ${problem.folderCodeFiles} code files (limit: ${problem.folderLimit ?? limits.folderCodeFiles}${problem.folderLimit > limits.folderCodeFiles ? ", frozen in crowded-folders.json" : ""}). Split by topic: a subdomain in modules/<m>/<topic>/<layer>, or a subfolder in composition/<m>/.`
};

const formatNewFileProblem = problem => newFileMessages[problem.kind](problem);

const describeFragment = fragment => `${fragment.file}:${fragment.start}-${fragment.end}`;

const formatClone = clone =>
  `New clone of ${clone.lines} lines: ${clone.fragments
    .map(describeFragment)
    .join(" and ")}. Extract it to one place and reuse it.`;

export const formatClones = clones => {
  const hidden = clones.length - maxClonesShown;
  const shown = clones.slice(0, maxClonesShown).map(formatClone);
  return hidden > 0
    ? [...shown, `${hidden} more new clones; run npm run arch:dup for the full list.`]
    : shown;
};

const formatBaselineGrowth = entries =>
  entries.length
    ? [
        `Baselines only shrink, and this commit grows them:\n${entries
          .map(entry => `  ${entry}`)
          .join(
            "\n"
          )}\nFix the violation instead of suppressing it; the baseline changes only via npm run arch:prune.`
      ]
    : [];

const formatDestructiveMigrations = entries =>
  entries.map(
    migration =>
      `${migration.file} uses ${migration.operation} in up. During the deploy the old version still runs and breaks: remove it in its own migration with -contract- in the name, in a PR after the code that stopped using it is in prod.`
  );

export const formatReport = result =>
  [
    ...Object.entries(groupByFile(result.lintViolations)).map(formatLintGroup),
    ...result.grownFiles.map(formatGrowth),
    ...(result.newFileProblems ?? []).map(formatNewFileProblem),
    ...formatClones(result.newClones),
    ...formatBaselineGrowth(result.baselineGrowth ?? []),
    ...formatDestructiveMigrations(result.destructiveMigrations ?? [])
  ].join("\n\n");

export const hasProblems = result =>
  [
    result.lintViolations,
    result.grownFiles,
    result.newFileProblems ?? [],
    result.newClones,
    result.baselineGrowth ?? [],
    result.destructiveMigrations ?? []
  ].some(list => list.length > 0);
