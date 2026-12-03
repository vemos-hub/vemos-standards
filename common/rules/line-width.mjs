import { lineWidth } from "../formatting/width.mjs";

const unbreakableTokenTypes = ["String", "RegularExpression"];

const isUnbreakable = token => unbreakableTokenTypes.includes(token.type);

const spansByLine = (lines, { loc }) =>
  Array.from({ length: loc.end.line - loc.start.line + 1 }, (_, offset) => {
    const line = loc.start.line + offset;
    const start = line === loc.start.line ? loc.start.column : 0;
    const end = line === loc.end.line ? loc.end.column : lines[line - 1].length;
    return { line, start, end };
  });

const addSpan = (spans, span) => {
  const lineSpans = spans.get(span.line) ?? [];
  return spans.set(span.line, [...lineSpans, span]);
};

const mergedWidth = lineSpans =>
  [...lineSpans]
    .sort((left, right) => left.start - right.start)
    .reduce(
      ({ width, reach }, { start, end }) => ({
        width: width + Math.max(0, end - Math.max(start, reach)),
        reach: Math.max(reach, end)
      }),
      { width: 0, reach: 0 }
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
    const { sourceCode } = context;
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
