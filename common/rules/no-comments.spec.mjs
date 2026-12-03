import noComments from "./no-comments.mjs";
import { createRuleTester } from "../testing.mjs";

const invalid = code => ({
  code,
  errors: [
    {
      messageId: "noComment"
    }
  ]
});

const cases = {
  valid: [
    "const total = 1;",
    "// eslint-disable-next-line no-console\nconsole.log(1);",
    "// @ts-expect-error legacy typing\nconst value: number = '1';",
    '/// <reference types="node" />\nconst ready = true;',
    'import(/* webpackChunkName: "chart" */ "./chart");'
  ],
  invalid: [
    invalid("// explains the math\nconst total = 1;"),
    invalid("// eslint complains here because the type is wrong\nconst total = 1;"),
    invalid("const total = 1; /* block */"),
    invalid("const view = <div>{/* comment in JSX */}</div>;")
  ]
};

createRuleTester().run("architecture/no-comments", noComments, cases);
