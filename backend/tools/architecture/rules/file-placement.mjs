import path from "node:path";
import { classify } from "../boundaries/classify.mjs";
import { clientFileName, testFileSuffix, vagueFileStem } from "../structure.mjs";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

const namedAreas = ["unit", "kernel", "clients", "composition", "schema"];

const kebabCase = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

const stemOf = fileName => fileName.replace(testFileSuffix, "").split(".")[0];

const withoutTestSuffix = fileName => fileName.replace(testFileSuffix, "");

const entryProblem = element => (element.app.entries[element.entry] ? null : "unknownEntry");

const layerProblem = element => {
  const layerRule = element.app.layers[element.layer];
  const maxDepth = layerRule.allowsProviderFolder ? 2 : 1;
  if (element.rest.length > maxDepth) return "nestedLayer";
  const hasInvalidSubName = [element.sub !== null, !kebabCase.test(element.sub ?? "")].every(
    Boolean
  );
  if (hasInvalidSubName) return "subName";
  const fileName = withoutTestSuffix(element.rest.at(-1));
  return layerRule.fileNames.some(pattern => pattern.test(fileName)) ? null : "fileName";
};

const unitProblem = element => {
  if (!element.app.units[element.unit]) return "unknownUnit";
  if (element.misplaced) return "misplaced";
  return element.entry ? entryProblem(element) : layerProblem(element);
};

const compositionFolders = ["shared"];

const compositionProblem = element => {
  if (element.segments.length === 1) return null;
  const [, folder, ...rest] = element.segments;
  if (rest.length === 0) return "flatComposition";
  const isKnownFolder = [
    Boolean(element.app.units[folder]),
    compositionFolders.includes(folder)
  ].some(Boolean);
  return isKnownFolder ? null : "unknownCompositionFolder";
};

const clientsProblem = element => {
  const [, , ...rest] = element.segments;
  const folders = rest.slice(0, -1);
  const isKnownFolder = [
    rest.length >= 1,
    folders.length <= 1,
    [element.segments[1], ...folders].every(folder => kebabCase.test(folder))
  ].every(Boolean);
  if (!isKnownFolder) return "clientsFolder";
  return clientFileName.test(withoutTestSuffix(rest.at(-1))) ? null : "clientsFileName";
};

const schemaModelFile = /^[A-Z][A-Za-z0-9]*\.ts$/;

const schemaRegistryFile = /^index\.ts$/;

const schemaProblem = element => {
  const isRegistry = [
    element.segments.length === 2,
    schemaRegistryFile.test(withoutTestSuffix(element.segments[1] ?? ""))
  ].every(Boolean);
  if (isRegistry) return null;
  const [, moduleName, ...rest] = element.segments;
  const folders = rest.slice(0, -1);
  const isKnownFolder = [
    Boolean(element.app.units[moduleName]),
    rest.length >= 1,
    folders.length <= 1,
    folders.every(folder => kebabCase.test(folder))
  ].every(Boolean);
  if (!isKnownFolder) return "schemaFolder";
  const fileName = withoutTestSuffix(rest.at(-1));
  return schemaModelFile.test(fileName) ? null : "schemaFileName";
};

const problemByArea = {
  unit: unitProblem,
  clients: clientsProblem,
  composition: compositionProblem,
  schema: schemaProblem
};

const findProblem = element => {
  if (element.area === "unknown") return "unknownArea";
  if (!namedAreas.includes(element.area)) return null;
  if (vagueFileStem.test(stemOf(element.segments.at(-1)))) return "vagueName";
  return problemByArea[element.area]?.(element) ?? null;
};

const describe = element => ({
  unit: element.unit,
  unitsDir: element.app.unitsDir,
  layer: element.layer,
  entries: Object.keys(element.app.entries).join(", "),
  layers: Object.keys(element.app.layers).join(", "),
  patterns: (element.app.layers[element.layer]?.fileNames ?? []).join("  ")
});

export default {
  meta: {
    type: "problem",
    docs: {
      description: "A new file is born in the right place with the right name"
    },
    schema: [],
    messages: {
      unknownArea:
        "src/ holds only modules/, composition/, clients/, schema/, platform/, shared/, testing/, scripts/, database/ and @types/, plus app.ts, server.ts and config.ts at the root.",
      vagueName:
        "Vague name (utils, helpers, common, misc, manager, *Service). Name the file after what it does.",
      unknownUnit:
        "{{unitsDir}}/{{unit}} is not in tools/architecture/modules.mjs. A new module only with its own table or external integration; otherwise it is a subdomain of an existing one.",
      misplaced:
        "File outside a layer. {{unitsDir}}/<name>/ holds only the entry files ({{entries}}) and the layers ({{layers}}), directly or inside a subdomain.",
      flatComposition:
        "Nothing loose at the root of composition/: each module's composition lives in composition/<module>/ (entry at composition/<module>/index.ts).",
      unknownCompositionFolder:
        "A composition/ folder is named after a module in tools/architecture/modules.mjs (or shared, for what several modules use).",
      unknownEntry: "The root of {{unitsDir}}/{{unit}} holds only: {{entries}}.",
      nestedLayer:
        "A layer has no subfolder (only adapters/ accepts one folder per provider). A subdomain sits above the layer: {{unitsDir}}/{{unit}}/<subdomain>/{{layer}}/.",
      clientsFolder:
        "A client lives in clients/<service>/ or clients/<service>/<topic>/, in kebab-case, named after the service it calls.",
      clientsFileName: "A clients/ file is named in camelCase after what it calls.",
      schemaFolder:
        "A model lives in schema/<module>/ or schema/<module>/<topic>/, named after the module in modules.mjs.",
      schemaFileName: "A schema/ file is named after the model in PascalCase.",
      subName: "Subdomain name in kebab-case, in English.",
      fileName: "File name outside the {{layer}} layer pattern: {{patterns}}"
    }
  },
  create(context) {
    const element = classify(repoRoot, context.physicalFilename);
    const messageId = element && findProblem(element);
    if (!messageId) return {};
    return {
      Program: node => {
        const problem = {
          node,
          loc: {
            line: 1,
            column: 0
          },
          messageId,
          data: describe(element)
        };
        context.report(problem);
      }
    };
  }
};
