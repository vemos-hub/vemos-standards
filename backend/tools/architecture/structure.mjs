import { serviceModules } from "./modules.mjs";

const camelFile = /^[a-z][A-Za-z0-9]*\.ts$/;

const indexEntry = {
  imports: "all",
  importedBy: "anyone"
};

const moduleEntry = {
  imports: "all",
  importedBy: "composition"
};

const modelsEntry = {
  imports: ["data"],
  importedBy: "data"
};

const domainOnlyEntry = {
  imports: ["domain"]
};

const configEntry = {
  imports: []
};

const entries = {
  "index.ts": indexEntry,
  "module.ts": moduleEntry,
  "models.ts": modelsEntry,
  "events.ts": domainOnlyEntry,
  "realtime.ts": domainOnlyEntry,
  "queues.ts": domainOnlyEntry,
  "config.ts": configEntry
};

const httpLayer = {
  imports: ["http", "use-cases", "domain"],
  entries: [],
  reachesClients: true,
  fileNames: [
    /^[a-z][A-Za-z0-9]*\.(routes|schema)\.ts$/,
    /^(is|require|with)[A-Z][A-Za-z0-9]*\.ts$/
  ]
};

const useCasesLayer = {
  imports: ["use-cases", "domain", "data", "adapters"],
  entries: ["events.ts", "realtime.ts", "queues.ts", "config.ts"],
  reachesClients: true,
  fileNames: [camelFile]
};

const domainLayer = {
  imports: ["domain"],
  entries: [],
  reachesClients: false,
  fileNames: [/^[A-Za-z][A-Za-z0-9]*\.ts$/]
};

const dataLayer = {
  imports: ["data", "domain"],
  entries: [],
  reachesClients: false,
  fileNames: [/^[A-Z][A-Za-z0-9]*\.ts$/, /^[a-z][A-Za-z0-9]*(Queries|TenantResolvers|Sweeps)\.ts$/]
};

const adaptersLayer = {
  imports: ["adapters", "domain"],
  entries: ["config.ts"],
  reachesClients: true,
  fileNames: [camelFile],
  allowsProviderFolder: true
};

const jobsLayer = {
  imports: ["jobs", "use-cases"],
  entries: ["events.ts", "queues.ts"],
  reachesClients: true,
  fileNames: [/^[a-z][A-Za-z0-9]*\.(job|cron|subscriber)\.ts$/]
};

const aiToolsLayer = {
  imports: ["use-cases", "domain"],
  entries: [],
  reachesClients: true,
  fileNames: [/^[a-z][A-Za-z0-9]*\.tool\.ts$/]
};

const layers = {
  http: httpLayer,
  "use-cases": useCasesLayer,
  domain: domainLayer,
  data: dataLayer,
  adapters: adaptersLayer,
  jobs: jobsLayer,
  "ai-tools": aiToolsLayer
};

export const service = {
  srcDir: "src",
  unitsDir: "modules",
  kernelDirs: ["platform", "shared"],
  kernelRootFiles: ["config.ts"],
  clientsDir: "clients",
  schemaDir: "schema",
  compositionDirs: ["composition"],
  compositionRootFiles: ["app.ts", "server.ts"],
  supportDirs: ["testing", "scripts", "database", "@types"],
  units: serviceModules,
  entries,
  layers
};

export const clientFileName = camelFile;

export const testFileSuffix = /\.(spec|ispec|test)(?=\.[jt]sx?$)/;

export const coreSubdomain = "core";

export const sharedSubdomainsByUnit = {
  "ai-attendance": ["agent-loop"]
};

export const vagueFileStem =
  /^(utils|helpers|common|misc|manager)$|(Utils|Helpers|Common|Misc|Manager|Service)$/;
