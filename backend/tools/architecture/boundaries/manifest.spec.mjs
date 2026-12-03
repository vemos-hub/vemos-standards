import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { findManifestProblems } from "./manifest.mjs";
import { serviceModules } from "../modules.mjs";

describe("module manifest", () => {
  it("is an acyclic graph with no orphan dependency", () => {
    assert.deepEqual(findManifestProblems(serviceModules), []);
  });

  it("flags a cycle", () => {
    const cyclicManifest = {
      a: ["b"],
      b: ["c"],
      c: ["a"]
    };
    const problems = findManifestProblems(cyclicManifest);
    assert.deepEqual(problems, ["cycle: a -> b -> c -> a"]);
  });

  it("flags a dependency that does not exist", () => {
    const orphanManifest = {
      a: ["ghost"]
    };
    const problems = findManifestProblems(orphanManifest);
    assert.deepEqual(problems, ["a depends on ghost, which does not exist"]);
  });
});
