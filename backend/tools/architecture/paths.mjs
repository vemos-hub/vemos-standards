export const sourceFiles = [
  "src/**/*.ts",
  "scripts/**/*.mjs",
  "tools/architecture/**/*.mjs"
];

export const testFiles = [
  "**/__tests__/**",
  "src/testing/**",
  "**/*.{spec,test,ispec}.{ts,js,mjs}"
];

export const routeFiles = ["src/modules/**/http/*.routes.ts"];

export const publicEntries = ["src/modules/*/index.ts"];

export const expressErrorHandlers = ["src/platform/http/errorHandler.ts"];

export const aggregatorFiles = [
  "src/composition/**",
  "src/{app,server}.ts",
  "src/schema/index.ts",
  ...publicEntries
];

export const newCodeAreas = [
  "src/{modules,platform,shared,clients,composition}/**",
  "src/{app,server,config}.ts"
];

export const ignoredPaths = [
  "src/database/migrations/**",
  "src/database/seeds/**",
  "**/*.d.ts"
];
