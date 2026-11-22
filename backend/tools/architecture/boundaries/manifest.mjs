const unknownDependencies = units =>
  Object.entries(units).flatMap(([unit, dependencies]) =>
    dependencies
      .filter(dependency => !units[dependency])
      .map(
        dependency => `${unit} depends on ${dependency}, which does not exist`
      )
  );

const findCycle = units => {
  const cleared = new Set();
  const visit = (unit, trail) => {
    if (trail.includes(unit)) return [...trail, unit];
    if (cleared.has(unit)) return null;
    const cycle =
      (units[unit] ?? [])
        .map(dependency => visit(dependency, [...trail, unit]))
        .find(Boolean) ?? null;
    if (!cycle) cleared.add(unit);
    return cycle;
  };
  return Object.keys(units)
    .map(unit => visit(unit, []))
    .find(Boolean);
};

export const findManifestProblems = units => {
  const cycle = findCycle(units);
  return [
    ...unknownDependencies(units),
    ...(cycle ? [`cycle: ${cycle.join(" -> ")}`] : [])
  ];
};

export const assertValidManifest = (name, units) => {
  const problems = findManifestProblems(units);
  if (problems.length) {
    throw new Error(`Invalid ${name} manifest:\n${problems.join("\n")}`);
  }
};
