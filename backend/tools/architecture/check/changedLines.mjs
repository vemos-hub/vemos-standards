import { baseRef, existsAt, gitOutput, renamesSinceBase } from "./git.mjs";

const hunkHeader = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/;

const toRange = ([, start, length = "1"]) => ({
  first: Number(start),
  last: Number(start) + Number(length) - 1
});

const renameSourcesByRepo = new Map();

const renameSourceOf = file => {
  const repo = process.cwd();
  if (!renameSourcesByRepo.has(repo)) {
    renameSourcesByRepo.set(repo, renamesSinceBase());
  }
  return renameSourcesByRepo.get(repo).get(file) ?? null;
};

const changedRanges = (...paths) =>
  (gitOutput("diff", "-U0", "-M", baseRef(), "--", ...paths) ?? "")
    .split("\n")
    .map(line => line.match(hunkHeader))
    .filter(Boolean)
    .map(toRange);

const inRanges = ranges => line => ranges.some(range => line >= range.first && line <= range.last);

const lineMatcher = file => {
  if (existsAt(baseRef(), file)) return inRanges(changedRanges(file));
  const source = renameSourceOf(file);
  if (!source) return () => true;
  return inRanges(changedRanges(source, file));
};

const matchers = new Map();

export const changedLineMatcher = file => {
  if (!matchers.has(file)) matchers.set(file, lineMatcher(file));
  return matchers.get(file);
};

export const countChangedLines = (file, first, last) => {
  const isChanged = changedLineMatcher(file);
  const lineCount = {
    length: last - first + 1
  };
  return Array.from(lineCount, (_, offset) => first + offset).filter(isChanged).length;
};
