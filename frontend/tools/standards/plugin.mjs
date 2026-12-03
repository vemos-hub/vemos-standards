import lineWidth from "./rules/line-width.mjs";
import noComments from "./rules/no-comments.mjs";
import objectAsInterface from "./rules/object-as-interface.mjs";
import singleCondition from "./rules/single-condition.mjs";

const standardsPlugin = {
  meta: { name: "standards" },
  rules: {
    "line-width": lineWidth,
    "no-comments": noComments,
    "object-as-interface": objectAsInterface,
    "single-condition": singleCondition
  }
};

export default standardsPlugin;
