import assert from "node:assert/strict";
import { it } from "node:test";
import prettierConfig from "./prettier.config.mjs";
import { lineWidth } from "../common/formatting/width.mjs";

it("prettier formats to the width the line-width rule enforces", () => {
  assert.equal(prettierConfig.printWidth, lineWidth);
});
