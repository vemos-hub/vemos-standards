import { isCallbackShorthandObject } from "./callbackShorthand.mjs";

const indentOf = (sourceCode, line) => /^\s*/.exec(sourceCode.lines[line - 1])[0];

const isSameLine = (left, right) => left.loc.end.line === right.loc.start.line;

const lineBreakFix = (fixer, range, indent) => fixer.replaceTextRange(range, `\n${indent}`);

const docs = {
  description: "An object literal opens on its own line: one property per line, braces apart"
};

const messages = {
  inlineObject:
    "Break this object: one property per line, with the opening and closing braces on lines of their own."
};

const meta = {
  type: "layout",
  fixable: "whitespace",
  docs,
  schema: [],
  messages
};

const expandedObject = {
  meta,
  create(context) {
    const sourceCode = context.sourceCode;
    const gapsOf = node => {
      const openBrace = sourceCode.getFirstToken(node);
      const closeBrace = sourceCode.getLastToken(node);
      const baseIndent = indentOf(sourceCode, openBrace.loc.start.line);
      const propertyIndent = `${baseIndent}  `;
      const propertyGaps = node.properties.map(property => ({
        before: sourceCode.getTokenBefore(property),
        after: sourceCode.getFirstToken(property),
        indent: propertyIndent
      }));
      const closingGap = {
        before: sourceCode.getTokenBefore(closeBrace),
        after: closeBrace,
        indent: baseIndent
      };
      return [...propertyGaps, closingGap].filter(gap => isSameLine(gap.before, gap.after));
    };
    return {
      ObjectExpression: node => {
        if (!node.properties.length) return;
        if (isCallbackShorthandObject(node)) return;
        const gaps = gapsOf(node);
        if (!gaps.length) return;
        const hasComments = sourceCode.getCommentsInside(node).length > 0;
        const problem = {
          node,
          messageId: "inlineObject",
          fix: hasComments
            ? null
            : fixer =>
                gaps.map(gap =>
                  lineBreakFix(fixer, [gap.before.range[1], gap.after.range[0]], gap.indent)
                )
        };
        context.report(problem);
      }
    };
  }
};

export default expandedObject;
