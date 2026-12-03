import { serviceModules } from "./modules.mjs";

const camelFile = /^[a-z][A-Za-z0-9]*\.ts$/;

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
  entries: {
    "index.ts": {
      imports: "all",
      importedBy: "anyone"
    },
    "module.ts": {
      imports: "all",
      importedBy: "composition"
    },
    "models.ts": {
      imports: ["data"],
      importedBy: "data"
    },
    "events.ts": {
      imports: ["domain"]
    },
    "realtime.ts": {
      imports: ["domain"]
    },
    "queues.ts": {
      imports: ["domain"]
    },
    "config.ts": {
      imports: []
    }
  },
  layers: {
    http: {
      imports: ["http", "use-cases", "domain"],
      entries: [],
      reachesClients: true,
      fileNames: [
        /^[a-z][A-Za-z0-9]*\.(routes|schema)\.ts$/,
        /^(is|require|with)[A-Z][A-Za-z0-9]*\.ts$/
      ]
    },
    "use-cases": {
      imports: ["use-cases", "domain", "data", "adapters"],
      entries: ["events.ts", "realtime.ts", "queues.ts", "config.ts"],
      reachesClients: true,
      fileNames: [camelFile]
    },
    domain: {
      imports: ["domain"],
      entries: [],
      reachesClients: false,
      fileNames: [/^[A-Za-z][A-Za-z0-9]*\.ts$/]
    },
    data: {
      imports: ["data", "domain"],
      entries: [],
      reachesClients: false,
      fileNames: [
        /^[A-Z][A-Za-z0-9]*\.ts$/,
        /^[a-z][A-Za-z0-9]*(Queries|TenantResolvers|Sweeps)\.ts$/
      ]
    },
    adapters: {
      imports: ["adapters", "domain"],
      entries: ["config.ts"],
      reachesClients: true,
      fileNames: [camelFile],
      allowsProviderFolder: true
    },
    jobs: {
      imports: ["jobs", "use-cases"],
      entries: ["events.ts", "queues.ts"],
      reachesClients: true,
      fileNames: [/^[a-z][A-Za-z0-9]*\.(job|cron|subscriber)\.ts$/]
    },
    "ai-tools": {
      imports: ["use-cases", "domain"],
      entries: [],
      reachesClients: true,
      fileNames: [/^[a-z][A-Za-z0-9]*\.tool\.ts$/]
    }
  }
};

export const clientFileName = camelFile;

export const testFileSuffix = /\.(spec|ispec|test)(?=\.[jt]sx?$)/;

export const coreSubdomain = "core";

export const sharedSubdomainsByUnit = {
  "ai-attendance": ["agent-loop"]
};

export const vagueFileStem =
  /^(utils|helpers|common|misc|manager)$|(Utils|Helpers|Common|Misc|Manager|Service)$/;
