import { isCallbackShorthandObject } from "./callbackShorthand.mjs";

const callTypes = ["CallExpression", "NewExpression"];

const typeWrappers = ["TSAsExpression", "TSSatisfiesExpression", "TSNonNullExpression"];

const outermostWrapper = node => {
  if (!typeWrappers.includes(node.parent?.type)) return node;
  return outermostWrapper(node.parent);
};

const isCallArgument = node => {
  const argument = outermostWrapper(node);
  const call = argument.parent;
  if (!callTypes.includes(call?.type)) return false;
  return call.arguments.includes(argument);
};

const objectArgument = {
  meta: {
    type: "suggestion",
    docs: {
      description: "An object passed to a function goes into a named variable first"
    },
    schema: [],
    messages: {
      inlineArgument:
        "Put this object in a named const before the call and pass the name: const event = {\n  ...\n};\nnotify(event)."
    }
  },
  create(context) {
    return {
      ObjectExpression: node => {
        if (!isCallArgument(node)) return;
        if (isCallbackShorthandObject(node)) return;
        const problem = {
          node,
          messageId: "inlineArgument"
        };
        context.report(problem);
      }
    };
  }
};

export default objectArgument;
