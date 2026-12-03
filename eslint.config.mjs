import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import standards from "./scripts/standardsPlugin.mjs";

export default defineConfig([
  {
    files: ["**/*.mjs"],
    languageOptions: { parser: tseslint.parser },
    plugins: { standards },
    rules: {
      "standards/expanded-object": "error",
      "standards/line-width": "error",
      "standards/no-destructuring": "error",
      "standards/object-argument": "error",
      "standards/no-comments": "error",
      "standards/single-condition": "error",
      "standards/object-as-interface": "error"
    }
  }
]);
