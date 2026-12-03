import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { gitOutput } from "./check/git.mjs";

const checker = "tools/architecture/check.mjs";

const hookScript = `#!/bin/sh
[ -f ${checker} ] || exit 0
node ${checker} --staged || exit 1
git diff --cached --name-only --diff-filter=ACMR | grep -qE '\\.ts$|^tsconfig.*\\.json$|^package(-lock)?\\.json$' || exit 0
[ -x node_modules/.bin/tsc ] || exit 0
exec node_modules/.bin/tsc --noEmit
`;

const hooksDir = () => {
  const hooksPath = gitOutput("rev-parse", "--git-path", "hooks");
  return hooksPath && path.resolve(hooksPath.trim());
};

const isForeignHook = hookPath =>
  existsSync(hookPath) && !readFileSync(hookPath, "utf8").includes(checker);

const install = () => {
  const dir = hooksDir();
  if (!dir) return;
  const hookPath = path.join(dir, "pre-commit");
  if (isForeignHook(hookPath)) {
    console.warn(`${hookPath} already exists and is not the architecture hook; not overwritten.`);
    return;
  }
  const creationOptions = {
    recursive: true
  };
  mkdirSync(dir, creationOptions);
  writeFileSync(hookPath, hookScript);
  chmodSync(hookPath, 0o755);
};

install();
