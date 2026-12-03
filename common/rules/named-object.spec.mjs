import namedObject from "./named-object.mjs";
import { createRuleTester } from "../testing.mjs";

const reported = messageId => code => ({
  code,
  errors: [
    {
      messageId
    }
  ]
});

const inline = reported("inlineArgument");

const nested = reported("inlineProperty");

const cases = {
  valid: [
    'const event = {\n  action: "create"\n};\nnotify(companyId, event);',
    "const sizes = orders.map(order => ({\n  id: order.id\n}));",
    "createPost.mutate(params, { onSuccess, onError });",
    "const mutation = useCreatePost({ onSuccess });",
    "const customer = {\n  name\n};\nconst order = {\n  customer\n};",
    "const order = {\n  items: [first, second],\n  total: sum(items)\n};",
    "const order = {\n  build() {\n    return 1;\n  }\n};",
    "const view = <Box sx={{\n  padding: 2\n}} />;",
    "const empty = build();"
  ],
  invalid: [
    inline('notify(companyId, {\n  action: "create"\n});'),
    inline("const range = Array.from({\n  length: size\n}, toLine);"),
    inline("const map = new Map({\n  id\n});"),
    inline("send({\n  id\n} as Payload);"),
    inline("const total = items.reduce(sum, {});"),
    inline("createPost.mutate(params, {\n  onSuccess: post => navigate(post.id)\n});"),
    inline("run({ onSuccess, id });"),
    nested("const order = {\n  customer: {\n    name\n  }\n};"),
    nested("const order = {\n  customer: {} as Customer\n};"),
    nested("const order = {\n  callbacks: {\n    onSuccess,\n    id\n  }\n};")
  ]
};

createRuleTester().run("standards/named-object", namedObject, cases);
