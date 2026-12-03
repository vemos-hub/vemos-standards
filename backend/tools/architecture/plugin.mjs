import standardsPlugin from "vemos-standards/rules";
import boundaries from "./rules/boundaries.mjs";
import filePlacement from "./rules/file-placement.mjs";

const meta = {
  name: "architecture"
};

const rules = {
  ...standardsPlugin.rules,
  boundaries,
  "file-placement": filePlacement
};

const architecturePlugin = {
  meta,
  rules
};

export default architecturePlugin;
