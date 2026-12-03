const isAliasBody = node => node.parent?.type === "TSTypeAliasDeclaration";

const docs = {
  description: "An object shape is a named interface; type stays for unions, literals and aliases"
};

const messages = {
  typeAlias: "{{name}} is an object shape: declare it as an interface, one property per line.",
  inlineObject: "Give this object shape a named interface instead of an inline { ... }."
};

const meta = {
  type: "suggestion",
  docs,
  schema: [],
  messages
};

const objectAsInterface = {
  meta,
  create(context) {
    return {
      TSTypeLiteral(node) {
        if (isAliasBody(node)) {
          const data = {
            name: node.parent.id.name
          };
          const aliasProblem = {
            node: node.parent.id,
            messageId: "typeAlias",
            data
          };
          context.report(aliasProblem);
          return;
        }
        const inlineProblem = {
          node,
          messageId: "inlineObject"
        };
        context.report(inlineProblem);
      }
    };
  }
};

export default objectAsInterface;
