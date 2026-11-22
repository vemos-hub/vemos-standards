import { spawnSync } from "node:child_process";

export const git = (...args) =>
  spawnSync("git", args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });

export const gitOutput = (...args) => {
  const run = git(...args);
  return run.status === 0 ? run.stdout : null;
};

export const nulSeparated = output =>
  (output ?? "").split("\0").filter(Boolean);

const findBaseRef = () =>
  gitOutput("merge-base", "HEAD", "origin/develop")?.trim() || "HEAD";

let baseRefCache = null;

export const baseRef = () => {
  baseRefCache ??= findBaseRef();
  return baseRefCache;
};

export const existsAt = (ref, file) =>
  git("cat-file", "-e", `${ref}:${file}`).status === 0;

export const mergeHead = () =>
  git("rev-parse", "-q", "--verify", "MERGE_HEAD").status === 0
    ? "MERGE_HEAD"
    : null;

const renameTriples = items =>
  Array.from({ length: items.length / 3 }, (_, index) =>
    items.slice(index * 3, index * 3 + 3)
  );

export const renamesSinceBase = () =>
  new Map(
    renameTriples(
      nulSeparated(
        gitOutput(
          "diff",
          "-M",
          "--name-status",
          "-z",
          "--diff-filter=R",
          baseRef()
        )
      )
    ).map(([, from, to]) => [to, from])
  );
