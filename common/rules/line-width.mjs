import { lineWidth } from "../formatting/width.mjs";

const unbreakableTokenTypes = ["String", "RegularExpression"];

const isUnbreakable = token => unbreakableTokenTypes.includes(token.type);

const spansByLine = (lines, item) => {
  const lineCount = {
    length: item.loc.end.line - item.loc.start.line + 1
  };
  return Array.from(lineCount, (_, offset) => {
    const line = item.loc.start.line + offset;
    const start = line === item.loc.start.line ? item.loc.start.column : 0;
    const end = line === item.loc.end.line ? item.loc.end.column : lines[line - 1].length;
    return {
      line,
      start,
      end
    };
  });
};

const addSpan = (spans, span) => {
  const lineSpans = spans.get(span.line) ?? [];
  return spans.set(span.line, [...lineSpans, span]);
};

const emptyCoverage = {
  width: 0,
  reach: 0
};

const mergedWidth = lineSpans =>
  [...lineSpans]
    .sort((left, right) => left.start - right.start)
    .reduce(
      (merged, span) => ({
        width: merged.width + Math.max(0, span.end - Math.max(span.start, merged.reach)),
        reach: Math.max(merged.reach, span.end)
      }),
      emptyCoverage
    ).width;

const unbreakableWidthByLine = (sourceCode, templates) => {
  const unbreakable = [
    ...sourceCode.ast.tokens.filter(isUnbreakable),
    ...sourceCode.getAllComments(),
    ...templates
  ];
  const spans = unbreakable
    .flatMap(item => spansByLine(sourceCode.lines, item))
    .reduce(addSpan, new Map());
  return new Map([...spans].map(([line, lineSpans]) => [line, mergedWidth(lineSpans)]));
};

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
    const sourceCode = context.sourceCode;
    const templates = [];
    return {
      TemplateLiteral: node => templates.push(node),
      "Program:exit": () => {
        const unbreakableWidths = unbreakableWidthByLine(sourceCode, templates);
        sourceCode.lines.forEach((text, index) => {
          const line = index + 1;
          const isWithinWidth = text.length <= lineWidth;
          if (isWithinWidth) return;
          const breakableWidth = text.length - (unbreakableWidths.get(line) ?? 0);
          const isOverflowFromUnbreakable = breakableWidth <= lineWidth;
          if (isOverflowFromUnbreakable) return;
          const problem = {
            loc: {
              start: {
                line,
                column: lineWidth
              },
              end: {
                line,
                column: text.length
              }
            },
            messageId: "tooLong",
            data: {
              width: text.length
            }
          };
          context.report(problem);
        });
      }
    };
  }
};

export default lineWidthRule;
