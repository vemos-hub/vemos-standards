import objectAsInterface from "./object-as-interface.mjs";
import { createRuleTester } from "../testing.mjs";

const typeAlias = code => ({
  code,
  errors: [
    {
      messageId: "typeAlias"
    }
  ]
});

const inlineObject = code => ({
  code,
  errors: [
    {
      messageId: "inlineObject"
    }
  ]
});

const cases = {
  valid: [
    "interface Order {\n  id: string;\n}",
    "interface Payload {\n  url: string;\n}\ninterface Attachment {\n  payload: Payload;\n}",
    "type Status = 'open' | 'paid';",
    "type OrderId = string;",
    "type Handler = (order: Order) => void;",
    "type Flags = Record<string, boolean>;",
    "type ReadonlyOrder = Readonly<Order>;",
    "type Prices = { [Key in Size]: number };",
    "const send = (order: Order): Receipt => receipt;"
  ],
  invalid: [
    typeAlias("type Order = { id: string };"),
    inlineObject("interface Attachment {\n  payload: { url: string };\n}"),
    inlineObject("const send = (order: { id: string }) => order;"),
    inlineObject("const load = (): { id: string } => order;"),
    inlineObject("const orders = list<{ id: string }>();"),
    inlineObject("type Paid = Order & { paidAt: Date };"),
    {
      code: "type Attachment = { payload: { url: string } };",
      errors: [
        {
          messageId: "typeAlias"
        },
        {
          messageId: "inlineObject"
        }
      ]
    }
  ]
};

createRuleTester().run("architecture/object-as-interface", objectAsInterface, cases);
