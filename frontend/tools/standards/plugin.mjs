import expandedObject from "./rules/expanded-object.mjs";
import lineWidth from "./rules/line-width.mjs";
import noComments from "./rules/no-comments.mjs";
import noDestructuring from "./rules/no-destructuring.mjs";
import objectArgument from "./rules/object-argument.mjs";
import objectAsInterface from "./rules/object-as-interface.mjs";
import singleCondition from "./rules/single-condition.mjs";

const standardsPlugin = {
  meta: {
    name: "standards"
  },
  rules: {
    "expanded-object": expandedObject,
    "line-width": lineWidth,
    "no-comments": noComments,
    "no-destructuring": noDestructuring,
    "object-argument": objectArgument,
    "object-as-interface": objectAsInterface,
    "single-condition": singleCondition
  }
};

export default standardsPlugin;
