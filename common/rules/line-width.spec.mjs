import lineWidth from "./line-width.mjs";
import { createRuleTester } from "../testing.mjs";

const wide = length => `const values = [${"1, ".repeat(length)}1];`;

const tooLong = code => ({
  code,
  errors: [
    {
      messageId: "tooLong"
    }
  ]
});

const cases = {
  valid: [
    "const total = 1;",
    `const values = [${"1, ".repeat(27)}1];`,
    `const message = "${"a".repeat(120)}";`,
    `const message = \`${"a".repeat(120)}\`;`,
    `const message = \`start\n${"a".repeat(120)}\nend\`;`,
    `const pattern = /${"a".repeat(120)}/;`,
    `// @ts-expect-error ${"a".repeat(120)}\nconst total = 1;`,
    `import { value } from "${"a/".repeat(60)}";`,
    `notify("${"a".repeat(90)}", companyId, orderId);`,
    `const text = \`${"a".repeat(60)} \${count > limit ? "frozen" : ""} ${"b".repeat(50)}\`;`,
    `const text = \`${"a".repeat(60)} \${\`inner ${"c".repeat(20)}\`} ${"b".repeat(30)}\`;`
  ],
  invalid: [
    tooLong(wide(40)),
    tooLong(`function build(${"argument, ".repeat(10)}last) {}`),
    tooLong(`const view = <Panel ${"title={a} ".repeat(10)}open={isOpen} size={size} />;`),
    tooLong(`import { ${"valueName, ".repeat(12)}last } from "./values";`),
    tooLong(`notify("saved", ${"companyIdentifier, ".repeat(6)}orderId);`),
    tooLong(`const message = \`start ${"a".repeat(20)}\`; build(${"argument, ".repeat(10)}last);`)
  ]
};

createRuleTester().run("standards/line-width", lineWidth, cases);
