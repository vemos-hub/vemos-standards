import expandedObject from "../common/rules/expanded-object.mjs";
import lineWidth from "../common/rules/line-width.mjs";
import noComments from "../common/rules/no-comments.mjs";
import noDestructuring from "../common/rules/no-destructuring.mjs";
import namedObject from "../common/rules/named-object.mjs";
import objectAsInterface from "../common/rules/object-as-interface.mjs";
import singleCondition from "../common/rules/single-condition.mjs";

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
