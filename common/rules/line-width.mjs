import { lineWidth } from "../formatting/width.mjs";

const unbreakableTokenTypes = ["String", "Template", "RegularExpression"];

const linesSpannedBy = ({ loc }) =>
  Array.from({ length: loc.end.line - loc.start.line + 1 }, (_, offset) => loc.start.line + offset);

const isUnbreakable = token => unbreakableTokenTypes.includes(token.type);

const lineWidthRule = {
  meta: {
    type: "layout",
    docs: {
      description: `Lines stay within ${lineWidth} columns, the printWidth Prettier formats to`
    },
    schema: [],
    messages: {
      tooLong: `This line has {{width}} columns; the limit is ${lineWidth}. Run Prettier on the file or break the line.`
    }
  },
  create(context) {
    const { sourceCode } = context;
    return {
      "Program:exit": () => {
        const unbreakableLines = new Set(
          [...sourceCode.ast.tokens.filter(isUnbreakable), ...sourceCode.getAllComments()].flatMap(
            linesSpannedBy
          )
        );
        sourceCode.lines.forEach((text, index) => {
          const line = index + 1;
          const isWithinWidth = text.length <= lineWidth;
          if (isWithinWidth) return;
          if (unbreakableLines.has(line)) return;
          context.report({
            loc: { start: { line, column: lineWidth }, end: { line, column: text.length } },
            messageId: "tooLong",
            data: { width: text.length }
          });
        });
      }
    };
  }
};

export default lineWidthRule;
