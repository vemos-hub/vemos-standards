import noComments from "../common/rules/no-comments.mjs";
import objectAsInterface from "../common/rules/object-as-interface.mjs";
import singleCondition from "../common/rules/single-condition.mjs";

const standardsPlugin = {
  meta: { name: "standards" },
  rules: {
    "no-comments": noComments,
    "object-as-interface": objectAsInterface,
    "single-condition": singleCondition
  }
};

export default standardsPlugin;
