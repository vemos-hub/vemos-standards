import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import sonarjs from "eslint-plugin-sonarjs";
import importX from "eslint-plugin-import-x";
import architecture from "./plugin.mjs";
import { assertValidManifest } from "./boundaries/manifest.mjs";
import { serviceModules } from "./modules.mjs";
import { backendRestrictionSets } from "./restrictions/backend.mjs";
import * as paths from "./paths.mjs";
import * as rules from "./rules.mjs";

assertValidManifest("serviceModules", serviceModules);

const languageOptions = {
  parser: tseslint.parser
};

const linterOptions = {
  noInlineConfig: true,
  reportUnusedDisableDirectives: "off"
};

const plugins = {
  architecture,
  sonarjs,
  "import-x": importX,
  "@typescript-eslint": tseslint.plugin
};

const baseRules = {
  ...rules.readabilityRules,
  ...rules.redundancyRules,
  ...rules.structureRules
};

export default defineConfig([
  globalIgnores(paths.ignoredPaths),
  {
    files: paths.sourceFiles,
    languageOptions,
    linterOptions,
    plugins,
    rules: baseRules
  },
  {
    files: paths.sourceFiles,
    ignores: paths.testFiles,
    rules: rules.sizeRules
  },
  {
    files: paths.routeFiles,
    rules: rules.routeFileRules
  },
  {
    files: paths.publicEntries,
    rules: rules.publicEntryRules
  },
  {
    files: paths.aggregatorFiles,
    rules: rules.aggregatorRules
  },
  {
    files: paths.expressErrorHandlers,
    rules: rules.expressErrorHandlerRules
  },
  {
    files: paths.newCodeAreas,
    ignores: paths.testFiles,
    rules: rules.newCodeRules
  },
  ...backendRestrictionSets
]);
