import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const packageRoot = path.resolve(import.meta.dirname, "../..");
const lintedExtensions = /\.(ts|tsx|js|jsx|mjs|cjs)$/;
const eslintBin = path.join(packageRoot, "node_modules/.bin/eslint");

const run = (command, args) =>
  spawnSync(command, args, { cwd: packageRoot, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

const stagedFiles = () =>
  run("git", ["diff", "--cached", "--name-only", "--relative", "--diff-filter=ACMR", "-z"])
    .stdout.split("\0")
    .filter(file => lintedExtensions.test(file))
    .filter(file => existsSync(path.join(packageRoot, file)));

const lintReport = files => {
  const lint = run(eslintBin, [
    "--format",
    "json",
    "--no-warn-ignored",
    "--suppressions-location",
    "tools/standards/suppressions.json",
    "--pass-on-unpruned-suppressions",
    ...files
  ]);
  try {
    return JSON.parse(lint.stdout);
  } catch {
    console.error(lint.stderr || lint.stdout);
    throw new Error("eslint did not return a report");
  }
};

const standardsViolations = report =>
  report.flatMap(({ filePath, messages }) =>
    messages
      .filter(message => message.ruleId?.startsWith("standards/"))
      .map(
        message =>
          `${path.relative(packageRoot, filePath)}:${message.line}:${message.column} ${message.ruleId} ${message.message}`
      )
  );

const main = () => {
  if (!existsSync(eslintBin)) return 0;
  const files = stagedFiles();
  if (!files.length) return 0;
  const violations = standardsViolations(lintReport(files));
  if (!violations.length) return 0;
  console.error(`${violations.join("\n")}\n\nCode standards live in vemos-hub/aipensa-standards. Fix new code; existing code stays frozen in tools/standards/suppressions.json.`);
  return 1;
};

process.exitCode = main();
