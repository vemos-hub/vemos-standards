import { limits } from "./limits.mjs";

const countingOnlyCode = {
  skipBlankLines: true,
  skipComments: true
};

const maxLines = max => [
  "error",
  {
    max,
    ...countingOnlyCode
  }
];

const maxFunctionLines = max => [
  "error",
  {
    max,
    ...countingOnlyCode,
    IIFEs: true
  }
];

export const readabilityRules = {
  "architecture/no-comments": "error",
  "no-nested-ternary": "error",
  "no-else-return": [
    "error",
    {
      allowElseIf: false
    }
  ],
  "no-lonely-if": "error",
  "no-unneeded-ternary": "error",
  "sonarjs/no-collapsible-if": "error",
  "sonarjs/no-redundant-boolean": "error",
  "sonarjs/no-inverted-boolean-check": "error",
  "sonarjs/prefer-single-boolean-return": "error",
  "sonarjs/prefer-immediate-return": "error"
};

export const changedLineRules = {
  "architecture/expanded-object": "error",
  "architecture/line-width": "error",
  "architecture/no-destructuring": "error",
  "architecture/object-argument": "error",
  "architecture/single-condition": "error",
  "architecture/object-as-interface": "error"
};

export const redundancyRules = {
  "no-useless-return": "error",
  "no-useless-rename": "error",
  "no-useless-concat": "error",
  "no-useless-catch": "error",
  "sonarjs/no-identical-functions": "error",
  "sonarjs/no-duplicated-branches": "error",
  "sonarjs/no-all-duplicated-branches": "error",
  "sonarjs/no-redundant-jump": "error",
  "import-x/no-duplicates": "error"
};

export const structureRules = {
  "architecture/boundaries": "error",
  "architecture/file-placement": "error"
};

export const sizeRules = {
  "max-lines": maxLines(limits.fileLines),
  "max-lines-per-function": maxFunctionLines(limits.functionLines),
  "sonarjs/cognitive-complexity": ["error", limits.cognitiveComplexity],
  "max-depth": ["error", limits.nestingDepth],
  "max-params": ["error", limits.params],
  "max-nested-callbacks": ["error", limits.nestedCallbacks],
  "max-classes-per-file": ["error", 1],
  "import-x/max-dependencies": [
    "error",
    {
      max: limits.importedModules,
      ignoreTypeImports: true
    }
  ]
};

export const routeFileRules = {
  "max-lines": maxLines(limits.routesFileLines),
  "max-lines-per-function": maxFunctionLines(limits.routeHandlerLines)
};

export const publicEntryRules = {
  "max-lines": maxLines(limits.publicEntryLines)
};

export const expressErrorHandlerRules = {
  "max-params": ["error", limits.params + 1]
};

export const aggregatorRules = {
  "import-x/max-dependencies": "off"
};

export const newCodeRules = {
  "import-x/no-default-export": "error"
};
