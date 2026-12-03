import path from "node:path";
import { service, testFileSuffix } from "../structure.mjs";

const parseUnitPath = (layers, [unit, ...rest]) => {
  const [first, second] = rest;
  if (rest.length === 1)
    return {
      unit,
      entry: first.replace(testFileSuffix, "")
    };
  if (layers[first])
    return {
      unit,
      sub: null,
      layer: first,
      rest: rest.slice(1)
    };
  const hasSubdomainLayer = [rest.length >= 3, Boolean(layers[second])].every(Boolean);
  if (hasSubdomainLayer) {
    return {
      unit,
      sub: first,
      layer: second,
      rest: rest.slice(2)
    };
  }
  return {
    unit,
    misplaced: true
  };
};

const areasByDir = {
  [service.unitsDir]: "unit",
  [service.clientsDir]: "clients",
  [service.schemaDir]: "schema",
  ...Object.fromEntries(service.kernelDirs.map(dir => [dir, "kernel"])),
  ...Object.fromEntries(service.compositionDirs.map(dir => [dir, "composition"])),
  ...Object.fromEntries(service.supportDirs.map(dir => [dir, "support"]))
};

const rootAreaOf = fileName => {
  const stem = fileName.replace(testFileSuffix, "");
  if (service.kernelRootFiles.includes(stem)) return "kernel";
  const isRootTest = testFileSuffix.test(fileName);
  const isCompositionRoot = [service.compositionRootFiles.includes(stem), isRootTest].some(Boolean);
  if (isCompositionRoot) {
    return "composition";
  }
  return "unknown";
};

const areaOf = segments =>
  segments.length === 1 ? rootAreaOf(segments[0]) : (areasByDir[segments[0]] ?? "unknown");

const relativeToSrc = (repoRoot, filePath) => {
  const relative = path.relative(path.join(repoRoot, service.srcDir), filePath);
  const isInsideSrc = [Boolean(relative), !relative.startsWith("..")].every(Boolean);
  return isInsideSrc ? relative : null;
};

export const classify = (repoRoot, filePath) => {
  const relative = relativeToSrc(repoRoot, filePath);
  if (!relative) return null;
  const segments = relative.split(path.sep);
  const area = areaOf(segments);
  const isTest = testFileSuffix.test(segments.at(-1));
  const base = {
    app: service,
    area,
    segments,
    isTest
  };
  if (area !== "unit") return base;
  return {
    ...base,
    ...parseUnitPath(service.layers, segments.slice(1))
  };
};
