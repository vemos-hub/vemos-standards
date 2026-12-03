const isAliasBody = node => node.parent?.type === "TSTypeAliasDeclaration";

const objectAsInterface = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "An object shape is a named interface; type stays for unions, literals and aliases"
    },
    schema: [],
    messages: {
      typeAlias: "{{name}} is an object shape: declare it as an interface, one property per line.",
      inlineObject: "Give this object shape a named interface instead of an inline { ... }."
    }
  },
  create(context) {
    return {
      TSTypeLiteral(node) {
        if (isAliasBody(node)) {
          context.report({
            node: node.parent.id,
            messageId: "typeAlias",
            data: {
              name: node.parent.id.name
            }
          });
          return;
        }
        context.report({
          node,
          messageId: "inlineObject"
        });
      }
    };
  }
};

export default objectAsInterface;
