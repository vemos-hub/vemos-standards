import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const marker = "tools/standards/check.mjs";

const hookScript = `#!/bin/sh
status=0
for checker in ${marker} */${marker}; do
  [ -f "$checker" ] || continue
  node "$checker" || status=1
done
exit $status
`;

const packageRoot = path.resolve(import.meta.dirname, "../..");

const hooksDir = () => {
  const result = spawnSync("git", ["rev-parse", "--git-path", "hooks"], {
    cwd: packageRoot,
    encoding: "utf8"
  });
  if (result.status !== 0) return null;
  return path.resolve(packageRoot, result.stdout.trim());
};

const isForeignHook = hookPath => {
  if (!existsSync(hookPath)) return false;
  return !readFileSync(hookPath, "utf8").includes(marker);
};

const install = () => {
  const dir = hooksDir();
  if (!dir) return;
  const hookPath = path.join(dir, "pre-commit");
  if (isForeignHook(hookPath)) {
    console.warn(`${hookPath} already exists and is not the standards hook; not overwritten.`);
    return;
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(hookPath, hookScript);
  chmodSync(hookPath, 0o755);
};

install();
