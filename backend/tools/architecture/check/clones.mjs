import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { limits } from "../limits.mjs";
import { countChangedLines } from "./changedLines.mjs";

const spawnOptions = {
  encoding: "utf8"
};

const removalOptions = {
  recursive: true,
  force: true
};

const runJscpd = (jscpdBin, outputDir) =>
  spawnSync(
    process.execPath,
    [
      jscpdBin,
      "--config",
      "tools/architecture/jscpd.json",
      "--reporters",
      "json",
      "--output",
      outputDir,
      "--silent",
      "--absolute"
    ],
    spawnOptions
  );

const readUnknownClones = jscpdBin => {
  const outputDir = mkdtempSync(path.join(tmpdir(), "architecture-clones-"));
  try {
    runJscpd(jscpdBin, outputDir);
    const report = readFileSync(path.join(outputDir, "jscpd-report.json"), "utf8");
    return JSON.parse(report).duplicates.filter(clone => clone.isNew);
  } finally {
    rmSync(outputDir, removalOptions);
  }
};

const toFragment = side => ({
  file: path.relative(process.cwd(), side.name),
  start: side.start,
  end: side.end
});

const toClone = clone => ({
  fragments: [toFragment(clone.firstFile), toFragment(clone.secondFile)],
  lines: clone.lines
});

const isWrittenInThisBranch = fragment =>
  countChangedLines(fragment.file, fragment.start, fragment.end) >= limits.cloneChangedLines;

export const findBranchClones = (jscpdBin, files = null) => {
  const targets = files && new Set(files);
  const isTarget = fragment => !targets || targets.has(fragment.file);
  return readUnknownClones(jscpdBin)
    .map(toClone)
    .filter(clone =>
      clone.fragments.some(fragment => isTarget(fragment) && isWrittenInThisBranch(fragment))
    );
};
