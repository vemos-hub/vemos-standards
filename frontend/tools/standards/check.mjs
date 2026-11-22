import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const packageRoot = path.resolve(import.meta.dirname, "../..");
const lintedExtensions = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const eslintBin = path.join(packageRoot, "node_modules/.bin/eslint");
const suppressionsPath = "tools/standards/suppressions.json";

const run = (command, args, input) =>
  spawnSync(command, args, {
    cwd: packageRoot,
    encoding: "utf8",
    input,
    maxBuffer: 64 * 1024 * 1024
  });

const succeeded = (result, description) => {
  if (result.error) throw new Error(`${description} failed: ${result.error.message}`);
  return result;
};

const stagedFiles = () => {
  const diff = succeeded(
    run("git", ["diff", "--cached", "--name-only", "--relative", "--diff-filter=ACMR", "-z"]),
    "git diff"
  );
  if (diff.status !== 0) throw new Error(`git diff failed: ${diff.stderr}`);
  return diff.stdout.split("\0").filter(file => lintedExtensions.test(file));
};

const readSuppressions = () => {
  const file = path.join(packageRoot, suppressionsPath);
  if (!existsSync(file)) return {};
  return JSON.parse(readFileSync(file, "utf8"));
};

const stagedContent = file => {
  const show = succeeded(run("git", ["show", `:./${file}`]), "git show");
  if (show.status !== 0) throw new Error(`git show :${file} failed: ${show.stderr}`);
  return show.stdout;
};

const parseReport = (lint, file) => {
  const report = JSON.parse(lint.stdout || "null");
  if (!Array.isArray(report)) {
    console.error(lint.stderr || lint.stdout);
    throw new Error(`eslint did not return a report for ${file}`);
  }
  return report;
};

const lintStaged = file => {
  const args = [
    "--format",
    "json",
    "--no-warn-ignored",
    "--stdin",
    "--stdin-filename",
    file
  ];
  const lint = succeeded(run(eslintBin, args, stagedContent(file)), "eslint");
  return parseReport(lint, file);
};

const groupByRule = messages =>
  Object.groupBy(
    messages.filter(message => message.ruleId?.startsWith("standards/")),
    message => message.ruleId
  );

const describe = (file, frozen) => message => {
  const frozenNote = frozen ? ` (${frozen} frozen in the baseline for this file)` : "";
  return `${file}:${message.line}:${message.column} ${message.ruleId} ${message.message}${frozenNote}`;
};

const standardsViolations = (file, report, suppressions) =>
  report.flatMap(({ messages }) =>
    Object.entries(groupByRule(messages)).flatMap(([rule, ruleMessages]) => {
      const frozen = suppressions[file]?.[rule]?.count ?? 0;
      if (ruleMessages.length <= frozen) return [];
      return ruleMessages.map(describe(file, frozen));
    })
  );

const main = () => {
  if (!existsSync(eslintBin)) {
    console.warn(`${packageRoot}: eslint is not installed; run npm install to enable the standards check.`);
    return 0;
  }
  const suppressions = readSuppressions();
  const violations = stagedFiles().flatMap(file =>
    standardsViolations(file, lintStaged(file), suppressions)
  );
  if (!violations.length) return 0;
  console.error(
    `${violations.join("\n")}\n\nCode standards live in vemos-hub/aipensa-standards. Fix new code; existing code stays frozen in ${suppressionsPath}.`
  );
  return 1;
};

process.exitCode = main();
