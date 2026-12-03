const escapeRegex = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const restrictedSpecifier = (regex, message, allowTypeImports) => ({
  regex,
  message,
  allowTypeImports,
  caseSensitive: true
});

export const packages = (names, message, allowTypeImports = false) =>
  names.map(name => restrictedSpecifier(`^${escapeRegex(name)}(/.*)?$`, message, allowTypeImports));

export const packageScopes = (scopes, message, allowTypeImports = false) =>
  scopes.map(scope => restrictedSpecifier(`^${escapeRegex(scope)}/`, message, allowTypeImports));

export const syntax = (selector, message) => ({
  selector,
  message
});

export const readEnv = syntax(
  "MemberExpression[object.name='process'][property.name='env']",
  "process.env only in the module's config.ts (back) or in shared/config (front), read once and typed."
);

export const explicitExports = syntax(
  "ExportAllDeclaration",
  "List the exports: export * hides what the public API is."
);

export const pureCode = [
  syntax(
    ":function[async=true]",
    "A pure rule does no I/O: the use case (back) or the hook (front) fetches data."
  ),
  syntax(
    "NewExpression[callee.name='Date'][arguments.length=0]",
    "Time comes in as a parameter (now: Date), so the rule is testable."
  )
];

export const merge = (...parts) => ({
  packages: parts.flatMap(part => part.packages ?? []),
  syntax: parts.flatMap(part => part.syntax ?? [])
});

export const withoutEnvRule = part => ({
  ...part,
  syntax: part.syntax.filter(entry => entry !== readEnv)
});

export const unitLayerGlobs = (unitsRoot, layer) => [
  `${unitsRoot}/*/${layer}/**`,
  `${unitsRoot}/*/*/${layer}/**`
];

export const restrictionSet = (files, rule) => {
  const rules = {
    "@typescript-eslint/no-restricted-imports": [
      "error",
      {
        patterns: rule.packages
      }
    ],
    "no-restricted-syntax": ["error", ...rule.syntax]
  };
  return {
    files,
    rules
  };
};
