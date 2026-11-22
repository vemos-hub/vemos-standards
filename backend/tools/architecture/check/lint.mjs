import { spawnSync } from "node:child_process";
import path from "node:path";

const eslintArgs = files => [
  "--config",
  "tools/architecture/eslint.config.mjs",
  "--suppressions-location",
  "tools/architecture/suppressions.json",
  "--pass-on-unpruned-suppressions",
  "--quiet",
  "--no-warn-ignored",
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

export const lintFiles = (eslintBin, files) => {
  const run = spawnSync(process.execPath, [eslintBin, ...eslintArgs(files)], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024
  });
  if (!run.stdout) throw new Error(run.stderr || "eslint did not respond");
  return JSON.parse(run.stdout).flatMap(result =>
    result.messages.map(toViolation(result.filePath))
  );
};
