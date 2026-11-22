import standards from "./plugin.mjs";

export const standardsConfig = [
  {
    files: ["**/*.{ts,tsx,js,jsx,mjs}"],
    plugins: { standards },
    rules: {
      "standards/no-comments": "error",
      "standards/single-condition": "error",
      "standards/object-as-interface": "error"
    }
  }
];
