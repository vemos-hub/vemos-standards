import noDestructuring from "./no-destructuring.mjs";
import { createRuleTester } from "../testing.mjs";

const destructured = code => ({
  code,
  errors: [
    {
      messageId: "objectPattern"
    }
  ]
});

const cases = {
  valid: [
    "const total = order.total;",
    "const sum = (left, right) => left.width + right.width;",
    'import { value } from "./values";',
    "export { value };",
    "const order = {\n  id\n};",
    "const [open, setOpen] = useState(false);",
    "function Card({ title }: CardProps) { return title; }",
    "const Card = ({ title }: CardProps) => title;",
    "const Card = memo(({ title }: CardProps) => title);",
    "export default function Page({ params }: PageProps) { return params; }"
  ],
  invalid: [
    destructured("const { total } = order;"),
    destructured("const { total: amount } = order;"),
    destructured("const { id, ...rest } = order;"),
    destructured("const sum = ({ width }) => width;"),
    destructured("function render({ title }) { return title; }"),
    destructured("for (const { id } of orders) save(id);"),
    destructured("try { run(); } catch ({ message }) { log(message); }"),
    destructured("function Card(props: CardProps) { const { title } = props; return title; }"),
    destructured("const Card = ({ user: { name } }: CardProps) => name;"),
    destructured("const render = ({ title }) => title;")
  ]
};

createRuleTester().run("standards/no-destructuring", noDestructuring, cases);
