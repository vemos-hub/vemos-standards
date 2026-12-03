import expandedObject from "./expanded-object.mjs";
import { createRuleTester } from "../testing.mjs";

const inline = (code, output) => ({
  code,
  output,
  errors: [
    {
      messageId: "inlineObject"
    }
  ]
});

const cases = {
  valid: [
    "const empty = {};",
    'const shared = {\n  attendance: ["agent-loop"]\n};',
    "const order = {\n  id,\n  total: 10\n};",
    "const { id, total } = order;",
    'import { value } from "./values";',
    "const nested = {\n  customer: {\n    name\n  }\n};",
    "createPost.mutate(params, { onSuccess, onError });",
    "const mutation = useCreatePost({ onSuccess });"
  ],
  invalid: [
    inline(
      'const shared = { attendance: ["agent-loop"] };',
      'const shared = {\n  attendance: ["agent-loop"]\n};'
    ),
    inline("const order = { id, total: 10 };", "const order = {\n  id,\n  total: 10\n};"),
    inline("const order = {\n  id, total: 10\n};", "const order = {\n  id,\n  total: 10\n};"),
    inline("const order = {\n  id,\n  total: 10 };", "const order = {\n  id,\n  total: 10\n};"),
    inline("const order = { id,\n  total: 10\n};", "const order = {\n  id,\n  total: 10\n};"),
    inline(
      "createPost.mutate(params, { onSuccess: post => navigate(post.id) });",
      "createPost.mutate(params, {\n  onSuccess: post => navigate(post.id)\n});"
    ),
    inline("run({ onSuccess, id });", "run({\n  onSuccess,\n  id\n});"),
    inline("const order = { ...base, id, };", "const order = {\n  ...base,\n  id,\n};"),
    inline(
      "const view = <Box sx={{ padding: 2 }} />;",
      "const view = <Box sx={{\n  padding: 2\n}} />;"
    ),
    {
      code: "if (ready) {\n  run({ id });\n}",
      output: "if (ready) {\n  run({\n    id\n  });\n}",
      errors: [
        {
          messageId: "inlineObject"
        }
      ]
    }
  ]
};

createRuleTester().run("standards/expanded-object", expandedObject, cases);
