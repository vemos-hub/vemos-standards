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

const isPropertyValue = node => {
  const value = outermostWrapper(node);
  const property = value.parent;
  if (property?.type !== "Property") return false;
  if (property.value !== value) return false;
  return property.parent?.type === "ObjectExpression";
};

const placementOf = node => {
  if (isCallArgument(node)) return "inlineArgument";
  if (isPropertyValue(node)) return "inlineProperty";
  return null;
};

const docs = {
  description:
    "An object passed to a function or nested in another object goes into a named const first"
};

const messages = {
  inlineArgument:
    "Put this object in a named const before the call and pass the name: notify(event), not notify({ ... }).",
  inlineProperty:
    "Put this object in a named const before the outer object and use the name: { customer }, not { customer: { ... } }."
};

const meta = {
  type: "suggestion",
  docs,
  schema: [],
  messages
};

const namedObject = {
  meta,
  create(context) {
    return {
      ObjectExpression: node => {
        const messageId = placementOf(node);
        if (!messageId) return;
        if (isCallbackShorthandObject(node)) return;
        const problem = {
          node,
          messageId
        };
        context.report(problem);
      }
    };
  }
};

export default namedObject;
