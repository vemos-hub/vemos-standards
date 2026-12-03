import lineWidth from "./line-width.mjs";
import { createRuleTester } from "../testing.mjs";

const wide = length => `const values = [${"1, ".repeat(length)}1];`;

const tooLong = code => ({ code, errors: [{ messageId: "tooLong" }] });

createRuleTester().run("standards/line-width", lineWidth, {
  valid: [
    "const total = 1;",
    `const values = [${"1, ".repeat(27)}1];`,
    `const message = "${"a".repeat(120)}";`,
    `const message = \`${"a".repeat(120)}\`;`,
    `const message = \`start\n${"a".repeat(120)}\nend\`;`,
    `const pattern = /${"a".repeat(120)}/;`,
    `// @ts-expect-error ${"a".repeat(120)}\nconst total = 1;`,
    `import { value } from "${"a/".repeat(60)}";`
  ],
  invalid: [
    tooLong(wide(40)),
    tooLong(`function build(${"argument, ".repeat(10)}last) {}`),
    tooLong(`const view = <Panel ${"title={a} ".repeat(10)}open={isOpen} size={size} />;`)
  ]
});
