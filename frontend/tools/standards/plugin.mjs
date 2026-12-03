import expandedObject from "./rules/expanded-object.mjs";
import lineWidth from "./rules/line-width.mjs";
import noComments from "./rules/no-comments.mjs";
import noDestructuring from "./rules/no-destructuring.mjs";
import namedObject from "./rules/named-object.mjs";
import objectAsInterface from "./rules/object-as-interface.mjs";
import singleCondition from "./rules/single-condition.mjs";

const meta = {
  name: "standards"
};

const rules = {
  "expanded-object": expandedObject,
  "line-width": lineWidth,
  "no-comments": noComments,
  "no-destructuring": noDestructuring,
  "named-object": namedObject,
  "object-as-interface": objectAsInterface,
  "single-condition": singleCondition
};

const standardsPlugin = {
  meta,
  rules
};

export default standardsPlugin;
