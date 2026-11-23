import standards from "./plugin.mjs";

export const changedLineRules = {
  "standards/no-comments": "error",
  "standards/single-condition": "error",
  "standards/object-as-interface": "error"
};

export const standardsConfig = [
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs,cjs}"],
    plugins: { standards }
  }
];
