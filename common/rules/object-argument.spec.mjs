import objectArgument from "./object-argument.mjs";
import { createRuleTester } from "../testing.mjs";

const inline = code => ({
  code,
  errors: [
    {
      messageId: "inlineArgument"
    }
  ]
});

const cases = {
  valid: [
    'const event = {\n  action: "create"\n};\nnotify(companyId, event);',
    "const sizes = orders.map(order => ({\n  id: order.id\n}));",
    "createPost.mutate(params, { onSuccess, onError });",
    "const mutation = useCreatePost({ onSuccess });",
    "const order = {\n  customer: {\n    name\n  }\n};",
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
    inline("run({ onSuccess, id });")
  ]
};

createRuleTester().run("standards/object-argument", objectArgument, cases);
