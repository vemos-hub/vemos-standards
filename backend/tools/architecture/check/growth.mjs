import { readFileSync } from "node:fs";
import { limits } from "../limits.mjs";
import { baseRef, gitOutput, mergeHead } from "./git.mjs";

const suppressionsPath = "tools/architecture/suppressions.json";

const countLines = text => text.replace(/\n$/, "").split("\n").length;

const frozenOversizedFiles = () => {
  const suppressions = JSON.parse(readFileSync(suppressionsPath, "utf8"));
  return new Set(
    Object.keys(suppressions).filter(file => suppressions[file]["max-lines"])
  );
};

const lineCountAt = (ref, file) => {
  const text = gitOutput("show", `${ref}:${file}`);
  return text === null ? null : countLines(text);
};

const largestKnownSize = file => {
  const sizes = [baseRef(), mergeHead()]
    .filter(Boolean)
    .map(ref => lineCountAt(ref, file))
    .filter(size => size !== null);
  return sizes.length ? Math.max(...sizes) : null;
};

const growthOf = file => ({
  file,
  before: largestKnownSize(file),
  after: countLines(readFileSync(file, "utf8"))
});

const grewBeyondTolerance = ({ before, after }) =>
  before !== null && after - before > limits.legacyGrowthTolerance;

export const findGrownLegacyFiles = files => {
  const frozen = frozenOversizedFiles();
  return files
    .filter(file => frozen.has(file))
    .map(growthOf)
    .filter(grewBeyondTolerance);
};
