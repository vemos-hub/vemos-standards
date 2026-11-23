import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { changedLineRules } from "./config.mjs";

const packageRoot = path.resolve(import.meta.dirname, "../..");
const lintedExtensions = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const eslintBin = path.join(packageRoot, "node_modules/.bin/eslint");
const hunkHeader = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;

const changedLineRuleArgs = Object.entries(changedLineRules).flatMap(([rule, level]) => [
  "--rule",
  `${rule}: ${level}`
]);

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

const toRange = ([, start, count]) => {
  const first = Number(start);
  const size = count === undefined ? 1 : Number(count);
  return { first, last: first + size - 1 };
};

const isNewFile = file => {
  const lookup = run("git", ["cat-file", "-e", `HEAD:./${file}`]);
  return lookup.status !== 0;
};

const stagedChangedRanges = file => {
  if (isNewFile(file)) return null;
  const diff = succeeded(run("git", ["diff", "--cached", "--no-color", "--no-ext-diff", "-U0", "--", file]), "git diff");
  return diff.stdout
    .split("\n")
    .map(line => hunkHeader.exec(line))
    .filter(Boolean)
    .map(toRange)
    .filter(range => range.last >= range.first);
};

const touchesChange = ranges => message => {
  if (ranges === null) return true;
  const messageEnd = message.endLine ?? message.line;
  return ranges.some(range => {
    const isOverlapping = [message.line <= range.last, messageEnd >= range.first].every(Boolean);
    return isOverlapping;
  });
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
    ...changedLineRuleArgs,
    "--stdin",
    "--stdin-filename",
    file
  ];
  const lint = succeeded(run(eslintBin, args, stagedContent(file)), "eslint");
  return parseReport(lint, file);
};

const describe = file => message =>
  `${file}:${message.line}:${message.column} ${message.ruleId} ${message.message}`;

const standardsViolations = (file, report) => {
  const ranges = stagedChangedRanges(file);
  return report.flatMap(({ messages }) =>
    messages
      .filter(message => Object.hasOwn(changedLineRules, message.ruleId ?? ""))
      .filter(touchesChange(ranges))
      .map(describe(file))
  );
};

const main = () => {
  if (!existsSync(eslintBin)) {
    console.warn(`${packageRoot}: eslint is not installed; run npm install to enable the standards check.`);
    return 0;
  }
  const violations = stagedFiles().flatMap(file => standardsViolations(file, lintStaged(file)));
  if (!violations.length) return 0;
  console.error(
    `${violations.join("\n")}\n\nCode standards live in vemos-hub/vemos-standards. Only the lines this commit changes are checked.`
  );
  return 1;
};

process.exitCode = main();
