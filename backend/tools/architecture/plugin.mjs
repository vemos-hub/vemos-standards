import boundaries from "./rules/boundaries.mjs";
import filePlacement from "./rules/file-placement.mjs";
import noComments from "./rules/no-comments.mjs";
import objectAsInterface from "./rules/object-as-interface.mjs";
import singleCondition from "./rules/single-condition.mjs";

const architecturePlugin = {
  meta: { name: "architecture" },
  rules: {
    boundaries,
    "file-placement": filePlacement,
    "no-comments": noComments,
    "object-as-interface": objectAsInterface,
    "single-condition": singleCondition
  }
};

export default architecturePlugin;
