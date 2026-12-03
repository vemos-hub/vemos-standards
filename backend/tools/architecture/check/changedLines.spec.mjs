import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { git } from "./git.mjs";
import { countChangedLines } from "./changedLines.mjs";

const lineCount = {
  length: 12
};

const original = Array.from(lineCount, (_, index) => `export const value${index} = ${index};`).join(
  "\n"
);

const projectRoot = process.cwd();
let repo;

const run = (...args) => {
  const result = git("-C", repo, ...args);
  assert.equal(result.status, 0, result.stderr);
};

const writeFile = (file, content) => {
  const creationOptions = {
    recursive: true
  };
  mkdirSync(path.dirname(path.join(repo, file)), creationOptions);
  writeFileSync(path.join(repo, file), `${content}\n`);
};

const editLine = (file, lineNumber, content) => {
  const lines = readFileSync(path.join(repo, file), "utf8").split("\n");
  lines[lineNumber - 1] = content;
  writeFileSync(path.join(repo, file), lines.join("\n"));
};

before(() => {
  repo = mkdtempSync(path.join(tmpdir(), "changed-lines-"));
  run("init", "-q");
  run("config", "user.email", "spec@example.com");
  run("config", "user.name", "spec");
  writeFile("old/Unchanged.ts", original);
  writeFile("old/Edited.ts", original);
  run("add", "-A");
  run("commit", "-q", "-m", "base");
  mkdirSync(path.join(repo, "moved"));
  run("mv", "old/Unchanged.ts", "moved/Unchanged.ts");
  run("mv", "old/Edited.ts", "moved/Edited.ts");
  editLine("moved/Edited.ts", 5, "export const value4 = 40;");
  run("add", "-A");
  process.chdir(repo);
});

after(() => {
  process.chdir(projectRoot);
  const removalOptions = {
    recursive: true,
    force: true
  };
  rmSync(repo, removalOptions);
});

describe("changed line in a renamed file", () => {
  it("a rename without changes has no line written on the branch", () => {
    assert.equal(countChangedLines("moved/Unchanged.ts", 1, 12), 0);
  });

  it("a rename with one edited line counts only that line", () => {
    assert.equal(countChangedLines("moved/Edited.ts", 1, 12), 1);
    assert.equal(countChangedLines("moved/Edited.ts", 5, 5), 1);
    assert.equal(countChangedLines("moved/Edited.ts", 1, 4), 0);
  });
});
