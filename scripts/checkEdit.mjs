import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import standardsPlugin from "./standardsPlugin.mjs";

const lintedExtensions = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const skippedFolders = /[\\/](node_modules|\.next|dist|build|out|coverage|\.expo)[\\/]/;
const hunkHeader = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;
const ownCheckerPath = "tools/architecture/check.mjs";

const vemosRules = {
  "vemos/no-comments": "error",
  "vemos/single-condition": "error",
  "vemos/object-as-interface": "error"
};

const readHookInput = () => JSON.parse(readFileSync(0, "utf8"));

const findPackageRoot = file => {
  const directory = path.dirname(file);
  if (existsSync(path.join(directory, "package.json"))) return directory;
  const parent = path.dirname(directory);
  if (parent === directory) return null;
  return findPackageRoot(directory);
};

const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8" });

const isTrackedWithHistory = (cwd, file) => {
  const hasHead = git(cwd, ["rev-parse", "--verify", "HEAD"]).status === 0;
  if (!hasHead) return false;
  return git(cwd, ["ls-files", "--error-unmatch", file]).status === 0;
};

const toRange = ([, start, count]) => {
  const first = Number(start);
  const size = count === undefined ? 1 : Number(count);
  return { first, last: first + size - 1 };
};

const changedRanges = file => {
  const cwd = path.dirname(file);
  if (!isTrackedWithHistory(cwd, file)) return null;
  const diff = git(cwd, ["diff", "--no-color", "--no-ext-diff", "-U0", "HEAD", "--", file]);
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

const loadLinter = dataDir => {
  const requireFromData = createRequire(path.join(dataDir, "package.json"));
  const { ESLint } = requireFromData("eslint");
  const tseslint = requireFromData("typescript-eslint");
  return { ESLint, parser: tseslint.parser };
};

const lintFile = async ({ file, packageRoot, dataDir }) => {
  const { ESLint, parser } = loadLinter(dataDir);
  const eslint = new ESLint({
    cwd: packageRoot,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { vemos: standardsPlugin },
        rules: vemosRules
      }
    ]
  });
  const [result] = await eslint.lintText(readFileSync(file, "utf8"), { filePath: file });
  return result?.messages ?? [];
};

const describe = (file, packageRoot) => message =>
  `${path.relative(packageRoot, file)}:${message.line}:${message.column} ${message.ruleId} ${message.message}`;

const shouldCheck = file => {
  const isLintable = [Boolean(file), lintedExtensions.test(file ?? ""), !skippedFolders.test(file ?? "")].every(
    Boolean
  );
  if (!isLintable) return false;
  return existsSync(file);
};

const main = async () => {
  const dataDir = process.argv[2];
  const file = readHookInput().tool_input?.file_path;
  if (!shouldCheck(file)) return 0;
  const packageRoot = findPackageRoot(file) ?? path.dirname(file);
  if (existsSync(path.join(packageRoot, ownCheckerPath))) return 0;
  if (!existsSync(path.join(dataDir ?? "", "node_modules/eslint"))) {
    console.error("vemos-standards: lint dependencies are not installed yet; restart the session to install them.");
    return 1;
  }
  const messages = await lintFile({ file, packageRoot, dataDir });
  const violations = messages
    .filter(message => message.ruleId?.startsWith("vemos/"))
    .filter(touchesChange(changedRanges(file)));
  if (!violations.length) return 0;
  console.error(
    `${violations.map(describe(file, packageRoot)).join("\n")}\n\nVemos code standards: fix these lines before moving on. Only the lines you changed are checked.`
  );
  return 2;
};

main()
  .then(code => {
    process.exitCode = code;
  })
  .catch(error => {
    console.error(`vemos-standards hook failed: ${error.message}`);
    process.exitCode = 1;
  });
