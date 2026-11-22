import noComments from "./rules/no-comments.mjs";
import objectAsInterface from "./rules/object-as-interface.mjs";
import singleCondition from "./rules/single-condition.mjs";

export default {
  meta: { name: "standards" },
  rules: {
    "no-comments": noComments,
    "object-as-interface": objectAsInterface,
    "single-condition": singleCondition
  }
};
