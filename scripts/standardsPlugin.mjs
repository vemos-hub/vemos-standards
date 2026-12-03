import expandedObject from "../common/rules/expanded-object.mjs";
import lineWidth from "../common/rules/line-width.mjs";
import noComments from "../common/rules/no-comments.mjs";
import noDestructuring from "../common/rules/no-destructuring.mjs";
import objectArgument from "../common/rules/object-argument.mjs";
import objectAsInterface from "../common/rules/object-as-interface.mjs";
import singleCondition from "../common/rules/single-condition.mjs";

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
