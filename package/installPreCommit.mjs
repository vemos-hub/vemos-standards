import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const marker = "node_modules/vemos-standards/package/check.mjs";

const firstReleaseMarker = "tools/standards/check.mjs";

const sentinel = "AIPENSA_STANDARDS_HOOK=1";

const firstReleaseHookStart = `#!/bin/sh\nstatus=0\nfor checker in ${firstReleaseMarker} */${firstReleaseMarker}; do`;

const hookScript = `#!/bin/sh
${sentinel}
command -v node >/dev/null 2>&1 || { echo "node not found in PATH; standards check skipped" >&2; exit 0; }
status=0
for checker in ${marker} */${marker}; do
  [ -f "$checker" ] || continue
  (cd "./\${checker%${marker}}" && node ${marker}) || status=1
done
exit $status
`;

const packageRoot = process.cwd();

const hooksDir = () => {
  const spawnOptions = {
    cwd: packageRoot,
    encoding: "utf8"
  };
  const result = spawnSync("git", ["rev-parse", "--git-path", "hooks"], spawnOptions);
  if (result.status !== 0) return null;
  return path.resolve(packageRoot, result.stdout.trim());
};

const readHook = hookPath => {
  try {
    return readFileSync(hookPath, "utf8");
  } catch {
    return null;
  }
};

const isForeignHook = hookPath => {
  if (!existsSync(hookPath)) return false;
  const content = readHook(hookPath);
  if (content === null) return true;
  const isStandardsHook = [
    content.includes(sentinel),
    content.startsWith(firstReleaseHookStart)
  ].some(Boolean);
  return !isStandardsHook;
};

const install = () => {
  const dir = hooksDir();
  if (!dir) return;
  const hookPath = path.join(dir, "pre-commit");
  if (isForeignHook(hookPath)) {
    console.warn(`${hookPath} already exists and is not the standards hook; not overwritten.`);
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
