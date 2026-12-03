const chainingOperators = ["&&", "||"];

const booleanName = /^(is|has|should|can)[A-Z0-9_]/;

const statementLabels = {
  IfStatement: "if",
  ConditionalExpression: "ternary",
  WhileStatement: "while",
  DoWhileStatement: "while",
  ForStatement: "for"
};

const withoutNegation = node => {
  const isNegation = [node?.type === "UnaryExpression", node?.operator === "!"].every(Boolean);
  return isNegation ? withoutNegation(node.argument) : node;
};

const isChain = node => {
  const unwrapped = withoutNegation(node);
  return [
    unwrapped?.type === "LogicalExpression",
    chainingOperators.includes(unwrapped?.operator)
  ].every(Boolean);
};

const combinators = ["every", "some"];

const isInlineCombination = node => {
  const unwrapped = withoutNegation(node);
  return [
    unwrapped?.type === "CallExpression",
    unwrapped?.callee?.type === "MemberExpression",
    unwrapped?.callee?.object?.type === "ArrayExpression",
    combinators.includes(unwrapped?.callee?.property?.name),
    unwrapped?.arguments?.[0]?.type === "Identifier",
    unwrapped?.arguments?.[0]?.name === "Boolean"
  ].every(Boolean);
};

const booleanNameOf = target => {
  const name = target?.name ?? target?.property?.name ?? target?.key?.name ?? "";
  return booleanName.test(name) ? name : null;
};

const docs = {
  description:
    "One condition per if, ternary and loop; several conditions become a named const built with every/some"
};

const messages = {
  conditionChain:
    "One condition per {{statement}}. Move the conditions into a const named is/has/should/can, built as [a, b].every(Boolean) or [a, b].some(Boolean), and test only that name.",
  unnamedCombination:
    "Name this combination: const is/has/should/can = [a, b].every(Boolean) on its own line, then test only that name in the {{statement}}.",
  namedChain:
    "Build {{name}} as [a, b].every(Boolean) or [a, b].some(Boolean), not chained with &&/||."
};

const meta = {
  type: "suggestion",
  docs,
  schema: [],
  messages
};

const singleCondition = {
  meta,
  create(context) {
    const checkTest = node => {
      if (isInlineCombination(node.test)) {
        const data = {
          statement: statementLabels[node.type]
        };
        const combinationProblem = {
          node: node.test,
          messageId: "unnamedCombination",
          data
        };
        context.report(combinationProblem);
        return;
      }
      if (!isChain(node.test)) return;
      const data = {
        statement: statementLabels[node.type]
      };
      const chainProblem = {
        node: node.test,
        messageId: "conditionChain",
        data
      };
      context.report(chainProblem);
    };
    const checkNamed = (target, value) => {
      const name = booleanNameOf(target);
      const isChainedBoolean = [Boolean(name), isChain(value)].every(Boolean);
      if (!isChainedBoolean) return;
      const data = {
        name
      };
      const namedChainProblem = {
        node: value,
        messageId: "namedChain",
        data
      };
      context.report(namedChainProblem);
    };
    return {
      IfStatement: checkTest,
      ConditionalExpression: checkTest,
      WhileStatement: checkTest,
      DoWhileStatement: checkTest,
      ForStatement: checkTest,
      VariableDeclarator: node => checkNamed(node.id, node.init),
      AssignmentExpression: node => checkNamed(node.left, node.right),
      PropertyDefinition: node => checkNamed(node, node.value),
      Property: node => checkNamed(node, node.value)
    };
  }
};

export default singleCondition;
