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
  const isNegation = [
    node?.type === "UnaryExpression",
    node?.operator === "!"
  ].every(Boolean);
  return isNegation ? withoutNegation(node.argument) : node;
};

const isChain = node => {
  const unwrapped = withoutNegation(node);
  return [
    unwrapped?.type === "LogicalExpression",
    chainingOperators.includes(unwrapped?.operator)
  ].every(Boolean);
};

const isBooleanDeclarator = declarator =>
  [declarator.id.type === "Identifier", booleanName.test(declarator.id.name ?? "")].every(
    Boolean
  );

const singleCondition = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "One condition per if, ternary and loop; several conditions become a named const built with every/some"
    },
    schema: [],
    messages: {
      conditionChain:
        "One condition per {{statement}}. Move the conditions into a const named is/has/should/can, built as [a, b].every(Boolean) or [a, b].some(Boolean), and test only that name.",
      namedChain:
        "Build {{name}} as [a, b].every(Boolean) or [a, b].some(Boolean), not chained with &&/||."
    }
  },
  create(context) {
    const checkTest = node => {
      if (!isChain(node.test)) return;
      context.report({
        node: node.test,
        messageId: "conditionChain",
        data: { statement: statementLabels[node.type] }
      });
    };
    return {
      IfStatement: checkTest,
      ConditionalExpression: checkTest,
      WhileStatement: checkTest,
      DoWhileStatement: checkTest,
      ForStatement: checkTest,
      VariableDeclarator(declarator) {
        const isChainedBoolean = [isBooleanDeclarator(declarator), isChain(declarator.init)].every(
          Boolean
        );
        if (!isChainedBoolean) return;
        context.report({
          node: declarator.init,
          messageId: "namedChain",
          data: { name: declarator.id.name }
        });
      }
    };
  }
};

export default singleCondition;
