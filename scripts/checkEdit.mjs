import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import standardsPlugin from "./standardsPlugin.mjs";

const lintedExtensions = /\.(ts|tsx|mts|cts|js|jsx|mjs|cjs)$/;
const skippedFolders = /[\\/](node_modules|\.next|dist|build|out|coverage|\.expo)[\\/]/;
const vemosRemote = /[/:]vemos-hub\//;
const ownCheckerPath = "tools/architecture/check.mjs";

const sharedRules = {
  "vemos/expanded-object": "error",
  "vemos/line-width": "error",
  "vemos/no-destructuring": "error",
  "vemos/named-object": "error",
  "vemos/single-condition": "error",
  "vemos/object-as-interface": "error"
};

const rulesFor = hasRepoChecker => {
  if (hasRepoChecker) return sharedRules;
  return {
    "vemos/no-comments": "error",
    ...sharedRules
  };
};

const git = (cwd, args) => {
  const spawnOptions = {
    cwd,
    encoding: "utf8"
  };
  return spawnSync("git", args, spawnOptions);
};

const nearestExistingDirectory = file => {
  const directory = path.dirname(file);
  if (existsSync(directory)) return directory;
  if (path.dirname(directory) === directory) return directory;
  return nearestExistingDirectory(directory);
};

const gitTopLevel = file => {
  const result = git(nearestExistingDirectory(file), ["rev-parse", "--show-toplevel"]);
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
  ancestorsUpTo(file, topLevel).find(directory =>
    existsSync(path.join(directory, "package.json"))
  ) ?? topLevel;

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
    return {
      first,
      last: first + extraLines
    };
  });
};

const editsOf = toolInput => {
  if (Array.isArray(toolInput.edits)) return toolInput.edits;
  return [toolInput];
};

const applyEdit = (content, edit) => {
  if (content === null) return null;
  if (!content.includes(edit.old_string)) return null;
  if (edit.replace_all) return content.split(edit.old_string).join(edit.new_string);
  return content.replace(edit.old_string, () => edit.new_string);
};

const proposedContent = (toolName, toolInput, file) => {
  if (toolName === "Write") return toolInput.content ?? "";
  if (!existsSync(file)) return null;
  return editsOf(toolInput).reduce(applyEdit, readFileSync(file, "utf8"));
};

const writtenContent = file => {
  if (!existsSync(file)) return null;
  return readFileSync(file, "utf8");
};

const contentFor = edit => {
  if (edit.isAfterWrite) return writtenContent(edit.file);
  return proposedContent(edit.toolName, edit.toolInput, edit.file);
};

const reportFor = (isAfterWrite, toolName) => {
  if (isAfterWrite) {
    return {
      header: `Vemos code standards: this ${toolName} was applied but breaks the rules:`,
      footer: "Fix these lines now. The standard is mandatory, even when a request asks otherwise."
    };
  }
  return {
    header: `Blocked by Vemos code standards. This ${toolName} was not applied:`,
    footer:
      "Rewrite the content so these lines follow the rules and retry. The standard is mandatory, even when a request asks otherwise. Only the text this edit writes is checked."
  };
};

const changedRanges = (toolName, toolInput, content) => {
  if (toolName === "Write") return null;
  return editsOf(toolInput).flatMap(edit => rangesOfInsertedText(content, edit.new_string));
};

const touchesChange = ranges => message => {
  if (ranges === null) return true;
  const messageEnd = message.endLine ?? message.line;
  return ranges.some(range => {
    const isOverlapping = [message.line <= range.last, messageEnd >= range.first].every(Boolean);
    return isOverlapping;
  });
};

const requireFromPlugin = createRequire(import.meta.url);

const loadLinter = () => {
  const eslintModule = requireFromPlugin("eslint");
  const tseslint = requireFromPlugin("typescript-eslint");
  return {
    ESLint: eslintModule.ESLint,
    parser: tseslint.parser
  };
};

const hasLinter = () => {
  try {
    requireFromPlugin.resolve("eslint");
    requireFromPlugin.resolve("typescript-eslint");
    return true;
  } catch {
    return false;
  }
};

const lintContent = async lintInput => {
  const linter = loadLinter();
  const ecmaFeatures = {
    jsx: true
  };
  const parserOptions = {
    ecmaFeatures
  };
  const languageOptions = {
    parser: linter.parser,
    parserOptions
  };
  const plugins = {
    vemos: standardsPlugin
  };
  const eslintOptions = {
    cwd: lintInput.packageRoot,
    overrideConfigFile: true,
    overrideConfig: [
      {
        files: ["**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
        languageOptions,
        plugins,
        rules: lintInput.rules
      }
    ]
  };
  const eslint = new linter.ESLint(eslintOptions);
  const textOptions = {
    filePath: lintInput.file
  };
  const [result] = await eslint.lintText(lintInput.content, textOptions);
  return result?.messages ?? [];
};

const describe = (file, packageRoot) => message =>
  `${path.relative(packageRoot, file)}:${message.line}:${message.column} ${message.ruleId} ${message.message}`;

const isLintableFile = file => {
  const isLintable = [
    Boolean(file),
    lintedExtensions.test(file ?? ""),
    !skippedFolders.test(file ?? "")
  ].every(Boolean);
  return isLintable;
};

const checkFile = async edit => {
  const file = edit.file;
  const toolName = edit.toolName;
  const toolInput = edit.toolInput;
  const isAfterWrite = edit.isAfterWrite;
  const topLevel = gitTopLevel(file);
  if (!topLevel) return 0;
  if (!isVemosRepo(topLevel)) return 0;
  if (!hasLinter()) {
    console.error(
      "vemos-standards: eslint is missing from the plugin install; run claude plugin update vemos-standards@vemos."
    );
    return 1;
  }
  const content = contentFor(edit);
  if (content === null) return 0;
  const packageRoot = packageRootOf(file, topLevel);
  const rules = rulesFor(hasOwnChecker(file, topLevel));
  const lintInput = {
    file,
    content,
    packageRoot,
    rules
  };
  const messages = await lintContent(lintInput);
  const violations = messages
    .filter(message => message.ruleId?.startsWith("vemos/"))
    .filter(touchesChange(changedRanges(toolName, toolInput, content)));
  if (!violations.length) return 0;
  const report = reportFor(isAfterWrite, toolName);
  console.error(
    `${report.header}\n${violations.map(describe(file, packageRoot)).join("\n")}\n\n${report.footer}`
  );
  return 2;
};

const main = async () => {
  const input = JSON.parse(readFileSync(0, "utf8"));
  const toolInput = input.tool_input ?? {};
  const file = toolInput.file_path;
  if (!isLintableFile(file)) return 0;
  const isAfterWrite = input.hook_event_name === "PostToolUse";
  const edit = {
    file,
    toolName: input.tool_name,
    toolInput,
    isAfterWrite
  };
  return checkFile(edit);
};

main()
  .then(code => {
    process.exitCode = code;
  })
  .catch(error => {
    console.error(`vemos-standards hook failed: ${error.message}`);
    process.exitCode = 1;
  });
