import standards from "../scripts/standardsPlugin.mjs";

export const changedLineRules = {
  "standards/expanded-object": "error",
  "standards/line-width": "error",
  "standards/no-destructuring": "error",
  "standards/named-object": "error",
  "standards/no-comments": "error",
  "standards/single-condition": "error",
  "standards/object-as-interface": "error"
};

const plugins = {
  standards
};

export const standardsConfig = [
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    plugins
  }
];
