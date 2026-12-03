const componentName = /^[A-Z]/;

const functionTypes = ["FunctionDeclaration", "FunctionExpression", "ArrowFunctionExpression"];

const wrappedName = node => {
  if (node?.type === "VariableDeclarator") return node.id.name ?? "";
  if (node?.type === "CallExpression") return wrappedName(node.parent);
  return "";
};

const functionName = node => node.id?.name ?? wrappedName(node.parent);

const isComponentProps = pattern => {
  const owner = pattern.parent;
  const isParameter = [functionTypes.includes(owner?.type), owner?.params?.includes(pattern)].every(
    Boolean
  );
  if (!isParameter) return false;
  return componentName.test(functionName(owner));
};

const docs = {
  description: "Objects are read through their name, never destructured"
};

const messages = {
  objectPattern:
    "Do not destructure. Keep the object in a named variable or parameter and read its properties from it (order.total)."
};

const meta = {
  type: "suggestion",
  docs,
  schema: [],
  messages
};

const noDestructuring = {
  meta,
  create(context) {
    return {
      ObjectPattern: node => {
        if (isComponentProps(node)) return;
        const problem = {
          node,
          messageId: "objectPattern"
        };
        context.report(problem);
      }
    };
  }
};

export default noDestructuring;
