import boundaries from "./rules/boundaries.mjs";
import filePlacement from "./rules/file-placement.mjs";
import expandedObject from "./rules/expanded-object.mjs";
import lineWidth from "./rules/line-width.mjs";
import noComments from "./rules/no-comments.mjs";
import noDestructuring from "./rules/no-destructuring.mjs";
import namedObject from "./rules/named-object.mjs";
import objectAsInterface from "./rules/object-as-interface.mjs";
import singleCondition from "./rules/single-condition.mjs";

const meta = {
  name: "architecture"
};

const rules = {
  boundaries,
  "file-placement": filePlacement,
  "expanded-object": expandedObject,
  "line-width": lineWidth,
  "no-comments": noComments,
  "no-destructuring": noDestructuring,
  "named-object": namedObject,
  "object-as-interface": objectAsInterface,
  "single-condition": singleCondition
};

const architecturePlugin = {
  meta,
  rules
};

export default architecturePlugin;
