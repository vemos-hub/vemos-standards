import { readFileSync } from "node:fs";
import path from "node:path";
import { findBin } from "./check/tools.mjs";
import { findGrownLegacyFiles } from "./check/growth.mjs";
import { findBranchClones } from "./check/clones.mjs";
import { findNewFileProblems } from "./check/newFiles.mjs";
import { findDestructiveMigrations } from "./check/migrations.mjs";
import { lintFiles } from "./check/lint.mjs";
import { formatClones, formatReport, hasProblems } from "./check/report.mjs";
import { gitOutput, nulSeparated } from "./check/git.mjs";
import {
  baselineFiles,
  editedFileFromHook,
  onlyArchitectureTargets,
  stagedFiles
} from "./check/targets.mjs";
import {
  findBaselineGrowth,
  stagedRenames,
  transferRenamedSuppressions
} from "./check/baselines.mjs";

const projectRoot = path.resolve(import.meta.dirname, "../..");
const failureExitCode = {
  hook: 2,
  staged: 1,
  files: 1,
  clones: 1
};
const modeFlags = ["hook", "staged", "clones"];

const guidance =
  "Architecture rules live in .claude/rules/. Fix new code; what already existed stays frozen in the baseline.";

const readMode = argv => modeFlags.find(mode => argv.includes(`--${mode}`)) ?? "files";

const fail = (mode, report) => {
  console.error(`${report}\n\n${guidance}`);
  return failureExitCode[mode];
};

const checkFiles = options => {
  const bins = options.bins;
  const targets = onlyArchitectureTargets(options.files);
  const hasTargets = targets.length > 0;
  const shouldCheckClones = [Boolean(bins.jscpd), hasTargets].every(Boolean);
  const result = {
    lintViolations: hasTargets ? lintFiles(bins.eslint, targets) : [],
    grownFiles: findGrownLegacyFiles(targets),
    newFileProblems: findNewFileProblems(targets),
    newClones: shouldCheckClones ? findBranchClones(bins.jscpd, targets) : [],
    ...options.extra
  };
  return hasProblems(result) ? fail(options.mode, formatReport(result)) : 0;
};

const warnPartiallyStaged = files => {
  const partial = nulSeparated(gitOutput("diff", "--name-only", "-z", "--", ...files));
  if (partial.length) {
    console.error(
      `Warning: ${partial.join(", ")} has unstaged changes; the checker read the file on disk.`
    );
  }
};

const checkHookEdit = (edited, bins) => {
  if (baselineFiles.includes(edited)) {
    return fail(
      "hook",
      `${edited} is not edited by hand: the baseline only shrinks, via npm run arch:prune.`
    );
  }
  const hookCheck = {
    mode: "hook",
    files: [edited].filter(Boolean),
    bins
  };
  return checkFiles(hookCheck);
};

const checkStaged = bins => {
  const renames = stagedRenames();
  transferRenamedSuppressions(renames);
  const files = stagedFiles();
  if (files.length) warnPartiallyStaged(files);
  const extra = {
    baselineGrowth: findBaselineGrowth(renames),
    destructiveMigrations: findDestructiveMigrations(files, file => readFileSync(file, "utf8"))
  };
  const stagedCheck = {
    mode: "staged",
    files,
    bins,
    extra
  };
  return checkFiles(stagedCheck);
};

const checkBranchClones = bins => {
  const clones = bins.jscpd ? findBranchClones(bins.jscpd) : [];
  return clones.length ? fail("clones", formatClones(clones).join("\n\n")) : 0;
};

const runners = {
  files: (input, bins) => {
    const filesCheck = {
      mode: "files",
      files: input,
      bins
    };
    return checkFiles(filesCheck);
  },
  hook: ([edited], bins) => checkHookEdit(edited, bins),
  staged: (input, bins) => checkStaged(bins),
  clones: (input, bins) => checkBranchClones(bins)
};

const readInput = (mode, argv) =>
  mode === "hook" ? editedFileFromHook() : argv.filter(arg => !arg.startsWith("--"));

const needsTools = (mode, input) => mode !== "hook" || onlyArchitectureTargets(input).length > 0;

const reportMissingTools = mode => {
  console.error("Architecture tools are not installed in this checkout: run npm install.");
  return mode === "staged" ? 0 : failureExitCode[mode];
};

const reportInternalFailure = (mode, error) => {
  console.error(
    `Internal failure of the architecture checker, not of your code: ${error.message}\nCarry on with the work and tell the user.`
  );
  return failureExitCode[mode];
};

const run = argv => {
  process.chdir(projectRoot);
  const mode = readMode(argv);
  const input = readInput(mode, argv);
  const bins = {
    eslint: findBin("eslint"),
    jscpd: findBin("jscpd")
  };
  if (!bins.eslint) {
    return needsTools(mode, input) ? reportMissingTools(mode) : 0;
  }
  try {
    return runners[mode](input, bins);
  } catch (error) {
    return reportInternalFailure(mode, error);
  }
};

process.exitCode = run(process.argv.slice(2));
