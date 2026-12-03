import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { findManifestProblems } from "./manifest.mjs";
import { serviceModules } from "../modules.mjs";

describe("module manifest", () => {
  it("is an acyclic graph with no orphan dependency", () => {
    assert.deepEqual(findManifestProblems(serviceModules), []);
  });

  it("flags a cycle", () => {
    const problems = findManifestProblems({
      a: ["b"],
      b: ["c"],
      c: ["a"]
    });
    assert.deepEqual(problems, ["cycle: a -> b -> c -> a"]);
  });

  it("flags a dependency that does not exist", () => {
    const problems = findManifestProblems({
      a: ["ghost"]
    });
    assert.deepEqual(problems, ["a depends on ghost, which does not exist"]);
  });
});
