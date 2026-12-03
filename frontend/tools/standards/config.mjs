import standards from "./plugin.mjs";

export const changedLineRules = {
  "standards/expanded-object": "error",
  "standards/line-width": "error",
  "standards/no-destructuring": "error",
  "standards/object-argument": "error",
  "standards/no-comments": "error",
  "standards/single-condition": "error",
  "standards/object-as-interface": "error"
};

export const standardsConfig = [
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    plugins: {
      standards
    }
  }
];
