const toolingDirectives = [
  /^\s*eslint-(disable|enable)(-next-line|-line)?(\s|$)/,
  /^\s*eslint\s+[\w@/-]+\s*:/,
  /^\s*(global|globals|exported)\s/,
  /^\s*@ts-(expect-error|ignore|nocheck|check)\b/,
  /^\/\s*<reference\b/,
  /^\s*prettier-ignore\b/,
  /^\s*(istanbul|c8|v8) ignore\b/,
  /^\s*(webpack|turbopack)[A-Z]\w*:/,
  /^\s*[#@]__(PURE|NO_SIDE_EFFECTS)__\s*$/
];

const isToolingDirective = comment =>
  toolingDirectives.some(pattern => pattern.test(comment.value));

const docs = {
  description: "Forbids comments; code explains itself through names and structure"
};

const messages = {
  noComment:
    "Comments do not go in code. Extract a function or variable whose name says why; context that does not fit a name goes in the commit message or the PR."
};

const meta = {
  type: "suggestion",
  docs,
  schema: [],
  messages
};

const noComments = {
  meta,
  create(context) {
    return {
      Program() {
        context.sourceCode
          .getAllComments()
          .filter(comment => comment.type !== "Shebang")
          .filter(comment => !isToolingDirective(comment))
          .forEach(comment => {
            const problem = {
              loc: comment.loc,
              messageId: "noComment"
            };
            context.report(problem);
          });
      }
    };
  }
};

export default noComments;
