import { spawnSync } from "node:child_process";
import path from "node:path";
import { changedLineRules } from "../rules.mjs";
import { changedLineMatcher } from "./changedLines.mjs";

const changedLineRuleArgs = Object.entries(changedLineRules).flatMap(([rule, level]) => [
  "--rule",
  `${rule}: ${level}`
]);

const spawnOptions = {
  encoding: "utf8",
  maxBuffer: 64 * 1024 * 1024
};

const eslintArgs = files => [
  "--config",
  "tools/architecture/eslint.config.mjs",
  "--suppressions-location",
  "tools/architecture/suppressions.json",
  "--pass-on-unpruned-suppressions",
  "--quiet",
  "--no-warn-ignored",
  ...changedLineRuleArgs,
  "--format",
  "json",
  ...files
];

const toViolation = filePath => message => ({
  file: path.relative(process.cwd(), filePath),
  line: message.line,
  endLine: message.endLine ?? message.line,
  rule: message.ruleId ?? "parse",
  text: message.message
});

const touchesChangedLine = violation => {
  const isChanged = changedLineMatcher(violation.file);
  const lineCount = {
    length: violation.endLine - violation.line + 1
  };
  const lines = Array.from(lineCount, (_, offset) => violation.line + offset);
  return lines.some(isChanged);
};

const isReportable = violation => {
  if (!Object.hasOwn(changedLineRules, violation.rule)) return true;
  return touchesChangedLine(violation);
};

export const lintFiles = (eslintBin, files) => {
  const run = spawnSync(process.execPath, [eslintBin, ...eslintArgs(files)], spawnOptions);
  if (!run.stdout) throw new Error(run.stderr || "eslint did not respond");
  return JSON.parse(run.stdout)
    .flatMap(result => result.messages.map(toViolation(result.filePath)))
    .filter(isReportable);
};
