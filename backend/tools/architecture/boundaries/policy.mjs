import { coreSubdomain, sharedSubdomainsByUnit } from "../structure.mjs";

const allow = null;

const deny = (messageId, data = {}) => ({
  messageId,
  data
});

const unitPath = element => `${element.app.unitsDir}/${element.unit}`;

const importersByAudience = {
  anyone: () => true,
  composition: from => ["composition", "support"].includes(from.area),
  data: from => from.area === "unit" && from.layer === "data"
};

const canEntryReach = (entryRule, target) => {
  if (entryRule.imports === "all") return true;
  if (target.entry) return false;
  return entryRule.imports.includes(target.layer);
};

const fromEntryOfSameUnit = (from, to) => {
  const entryRule = from.app.entries[from.entry];
  if (!entryRule) return allow;
  if (canEntryReach(entryRule, to)) return allow;
  const entryScope = {
    entry: from.entry,
    target: to.layer ?? to.entry
  };
  return deny("entryScope", entryScope);
};

const isSharedSubdomain = to => (sharedSubdomainsByUnit[to.unit] ?? []).includes(to.sub);

const isReachableSubdomain = (from, to) =>
  [to.sub === from.sub, to.sub === coreSubdomain, isSharedSubdomain(to)].some(Boolean);

const fromLayerOfSameUnit = (from, to) => {
  const layerRule = from.app.layers[from.layer];
  if (to.entry) {
    const layerEntry = {
      layer: from.layer,
      entry: to.entry
    };
    return layerRule.entries.includes(to.entry) ? allow : deny("layerEntry", layerEntry);
  }
  if (!isReachableSubdomain(from, to)) {
    const subdomainCrossing = {
      from: from.sub,
      to: to.sub
    };
    return deny("subdomain", subdomainCrossing);
  }
  const layerCrossing = {
    from: from.layer,
    to: to.layer,
    allowed: layerRule.imports.join(", ")
  };
  return layerRule.imports.includes(to.layer) ? allow : deny("layer", layerCrossing);
};

const withinUnit = (from, to) => {
  const isOutsideLayering = [from.isTest, from.misplaced, to.misplaced].some(Boolean);
  if (isOutsideLayering) return allow;
  return from.entry ? fromEntryOfSameUnit(from, to) : fromLayerOfSameUnit(from, to);
};

const denyPrivate = to => {
  const privateTarget = {
    target: unitPath(to)
  };
  return deny("private", privateTarget);
};

const declaresDependency = (from, to) => from.app.units[from.unit]?.includes(to.unit);

const intoUnitEntryFromOutside = (from, to) => {
  const audience = to.app.entries[to.entry]?.importedBy;
  if (!audience) return denyPrivate(to);
  if (!importersByAudience[audience](from)) {
    const audienceEntry = {
      entry: `${unitPath(to)}/${to.entry}`
    };
    return deny("entryAudience", audienceEntry);
  }
  const isUndeclaredUnitImport = [from.area === "unit", !declaresDependency(from, to)].every(
    Boolean
  );
  if (isUndeclaredUnitImport) {
    const undeclaredDependency = {
      from: from.unit,
      to: to.unit
    };
    return deny("undeclared", undeclaredDependency);
  }
  return allow;
};

const intoUnitFromOutside = (from, to) => {
  if (to.misplaced) return allow;
  return to.layer ? denyPrivate(to) : intoUnitEntryFromOutside(from, to);
};

const intoUnit = (from, to) => {
  const isSameUnit = [from.area === "unit", from.unit === to.unit].every(Boolean);
  return isSameUnit ? withinUnit(from, to) : intoUnitFromOutside(from, to);
};

const isProductionUnitCode = from => from.area === "unit" && !from.isTest;

const intoComposition = from => {
  const importingUnit = {
    unit: unitPath(from)
  };
  return isProductionUnitCode(from) ? deny("compositionOnly", importingUnit) : allow;
};

const intoClients = from => {
  const isOutsideClientsRule = [!isProductionUnitCode(from), !from.layer].some(Boolean);
  if (isOutsideClientsRule) return allow;
  const importingLayer = {
    layer: from.layer
  };
  return from.app.layers[from.layer].reachesClients ? allow : deny("clientsLayer", importingLayer);
};

const intoSupport = from => {
  const canUseSupport = [from.isTest, ["composition", "support"].includes(from.area)].some(Boolean);
  return canUseSupport ? allow : deny("supportOnly");
};

const isDomainOfUnit = to => to.area === "unit" && to.layer === "domain";

const fromSchema = to => {
  const canSchemaReach = [["schema", "kernel"].includes(to.area), isDomainOfUnit(to)].some(Boolean);
  return canSchemaReach ? allow : deny("schemaIsolation");
};

const fromClients = to =>
  ["clients", "kernel"].includes(to.area) ? allow : deny("clientsIsolation");

const policyByTargetArea = {
  schema: () => allow,
  unit: intoUnit,
  kernel: () => allow,
  clients: intoClients,
  composition: intoComposition,
  support: intoSupport,
  unknown: () => allow
};

const isolatedSources = {
  schema: fromSchema,
  clients: fromClients
};

const testScaffolding = ["support", "composition"];

const leavesKernel = (from, to) =>
  from.area === "kernel" &&
  to.area !== "kernel" &&
  !(from.isTest && testScaffolding.includes(to.area));

export const checkImport = (from, to) => {
  const isUnclassified = [!from, !to].some(Boolean);
  if (isUnclassified) return allow;
  if (leavesKernel(from, to)) return deny("kernelIsolation");
  const isolated = isolatedSources[from.area];
  const isIsolatedSource = [Boolean(isolated), !from.isTest].every(Boolean);
  if (isIsolatedSource) return isolated(to);
  return policyByTargetArea[to.area](from, to);
};
