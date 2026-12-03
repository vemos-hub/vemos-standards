import path from "node:path";
import { classify } from "../boundaries/classify.mjs";
import { checkImport } from "../boundaries/policy.mjs";
import { resolveImport } from "../boundaries/resolveImport.mjs";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

const messages = {
  kernelIsolation:
    "platform/, shared/ and src/config.ts are the technical kernel: they import only the kernel and packages. Code that knows the business or another service registers its implementation in it from composition/.",
  schemaIsolation:
    "schema/ imports only schema/, the kernel and types from a module's domain/: a model does not know business rules.",
  clientsIsolation:
    "clients/ talks to other services and imports only clients/ and the kernel: it does not know this service's modules, models or composition.",
  clientsLayer:
    "The {{layer}} layer does not call another service: domain/ stays pure and data/ only queries this service's database. Call clients/ from a use case, job, adapter, AI tool or route.",
  private:
    "This is internal to {{target}}. Use the public API ({{target}}/index.ts); if something is missing there, export it through the index.",
  entryAudience: "{{entry}} is not for this file to import.",
  undeclared:
    "{{from}} does not declare a dependency on {{to}} in tools/architecture/modules.mjs. Declare it there if it makes sense (reviewed in the PR); if it creates a cycle, use an event or an extension point.",
  compositionOnly:
    "{{unit}} does not import composition/ or the process entry (app.ts, server.ts); that layer assembles the modules.",
  supportOnly:
    "testing/, scripts/, database/ and @types/ serve tests, scripts and composition; production code does not import them.",
  entryScope: "{{entry}} does not import {{target}} from its own module.",
  layerEntry: "The {{layer}} layer does not use {{entry}} from its own module.",
  layer: "The {{from}} layer does not import {{to}}. {{from}} may use: {{allowed}}.",
  subdomain:
    "The {{from}} subdomain does not import {{to}}. What two subdomains use moves up to core/."
};

const sourceOf = node => {
  if (node.type === "CallExpression") return node.arguments[0];
  return node.source;
};

const isRequireCall = node => node.callee.type === "Identifier" && node.callee.name === "require";

const docs = {
  description: "Boundaries between modules, layers, kernel, clients, schema and composition"
};

const meta = {
  type: "problem",
  docs,
  schema: [],
  messages
};

export default {
  meta,
  create(context) {
    const importer = classify(repoRoot, context.physicalFilename);
    if (!importer) return {};
    const check = node => {
      const source = sourceOf(node);
      const isStaticSource = [source?.type === "Literal", typeof source?.value === "string"].every(
        Boolean
      );
      if (!isStaticSource) return;
      const target = resolveImport(context.physicalFilename, source.value);
      const violation = target && checkImport(importer, classify(repoRoot, target));
      if (!violation) return;
      const problem = {
        node: source,
        ...violation
      };
      context.report(problem);
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
      CallExpression: node => isRequireCall(node) && check(node)
    };
  }
};
