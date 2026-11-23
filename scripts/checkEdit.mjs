import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import standardsPlugin from "./standardsPlugin.mjs";
import { errorLogOf, installedDirOf, lockDirOf } from "./installDependencies.mjs";

const lintedExtensions = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const skippedFolders = /[\\/](node_modules|\.next|dist|build|out|coverage|\.expo)[\\/]/;
const vemosRemote = /[/:]vemos-hub\//;
const ownCheckerPath = "tools/architecture/check.mjs";

const sharedRules = {
  "vemos/single-condition": "error",
  "vemos/object-as-interface": "error"
};

const rulesFor = hasRepoChecker => {
  if (hasRepoChecker) return sharedRules;
  return { "vemos/no-comments": "error", ...sharedRules };
};

const git = (cwd, args) => spawnSync("git", args, { cwd, encoding: "utf8" });

const gitTopLevel = file => {
  const result = git(path.dirname(file), ["rev-parse", "--show-toplevel"]);
  if (result.status !== 0) return null;
  return result.stdout.trim();
};

const isVemosRepo = topLevel => {
  const remote = git(topLevel, ["remote", "get-url", "origin"]);
  if (remote.status !== 0) return false;
  return vemosRemote.test(remote.stdout);
};

const ancestorsUpTo = (file, topLevel) => {
  const directory = path.dirname(file);
  if (directory === topLevel) return [directory];
  const parent = path.dirname(directory);
  if (parent === directory) return [directory];
  return [directory, ...ancestorsUpTo(directory, topLevel)];
};

const hasOwnChecker = (file, topLevel) =>
  ancestorsUpTo(file, topLevel).some(directory => existsSync(path.join(directory, ownCheckerPath)));

const packageRootOf = (file, topLevel) =>
  ancestorsUpTo(file, topLevel).find(directory => existsSync(path.join(directory, "package.json"))) ??
  topLevel;

const lineOfOffset = (content, offset) => content.slice(0, offset).split("\n").length;

const occurrenceOffsets = (content, text, fromOffset = 0) => {
  const offset = content.indexOf(text, fromOffset);
  if (offset === -1) return [];
  return [offset, ...occurrenceOffsets(content, text, offset + text.length)];
};

const rangesOfInsertedText = (content, text) => {
  if (!text) return [];
  const extraLines = text.split("\n").length - 1;
  return occurrenceOffsets(content, text).map(offset => {
    const first = lineOfOffset(content, offset);
    return { first, last: first + extraLines };
  });
};

const editedTexts = toolInput => {
  if (Array.isArray(toolInput.edits)) return toolInput.edits.map(edit => edit.new_string);
  return [toolInput.new_string];
};

const changedRanges = (toolName, toolInput, content) => {
  if (toolName === "Write") return null;
  return editedTexts(toolInput).flatMap(text => rangesOfInsertedText(content, text));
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
  const requireFromData = createRequire(path.join(installedDirOf(dataDir), "package.json"));
  const { ESLint } = requireFromData("eslint");
  const tseslint = requireFromData("typescript-eslint");
  return { ESLint, parser: tseslint.parser };
};

const lintContent = async ({ file, content, packageRoot, dataDir, rules }) => {
  const { ESLint, parser } = loadLinter(dataDir);
  const eslint = new ESLint({
    cwd: packageRoot,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
        plugins: { vemos: standardsPlugin },
        rules
      }
    ]
  });
  const [result] = await eslint.lintText(content, { filePath: file });
  return result?.messages ?? [];
};

const describe = (file, packageRoot) => message =>
  `${path.relative(packageRoot, file)}:${message.line}:${message.column} ${message.ruleId} ${message.message}`;

const isLintableFile = file => {
  const isLintable = [Boolean(file), lintedExtensions.test(file ?? ""), !skippedFolders.test(file ?? "")].every(
    Boolean
  );
  if (!isLintable) return false;
  return existsSync(file);
};

const reportMissingDependencies = dataDir => {
  if (existsSync(lockDirOf(dataDir))) return 0;
  const errorLog = errorLogOf(dataDir);
  const cause = existsSync(errorLog) ? ` Last install error: ${readFileSync(errorLog, "utf8").trim()}` : "";
  console.error(`vemos-standards: lint dependencies are not installed; they install at session start.${cause}`);
  return 1;
};

const checkFile = async ({ file, toolName, toolInput, dataDir }) => {
  const topLevel = gitTopLevel(file);
  if (!topLevel) return 0;
  if (!isVemosRepo(topLevel)) return 0;
  if (!existsSync(path.join(installedDirOf(dataDir), "node_modules/eslint"))) {
    return reportMissingDependencies(dataDir);
  }
  const packageRoot = packageRootOf(file, topLevel);
  const content = readFileSync(file, "utf8");
  const rules = rulesFor(hasOwnChecker(file, topLevel));
  const messages = await lintContent({ file, content, packageRoot, dataDir, rules });
  const violations = messages
    .filter(message => message.ruleId?.startsWith("vemos/"))
    .filter(touchesChange(changedRanges(toolName, toolInput, content)));
  if (!violations.length) return 0;
  console.error(
    `${violations.map(describe(file, packageRoot)).join("\n")}\n\nVemos code standards: fix these lines before moving on. Only the text this edit wrote is checked.`
  );
  return 2;
};

const main = async () => {
  const dataDir = process.argv[2];
  const input = JSON.parse(readFileSync(0, "utf8"));
  const toolInput = input.tool_input ?? {};
  const file = toolInput.file_path;
  if (!dataDir) return 0;
  if (!isLintableFile(file)) return 0;
  return checkFile({ file, toolName: input.tool_name, toolInput, dataDir });
};

main()
  .then(code => {
    process.exitCode = code;
  })
  .catch(error => {
    console.error(`vemos-standards hook failed: ${error.message}`);
    process.exitCode = 1;
  });
