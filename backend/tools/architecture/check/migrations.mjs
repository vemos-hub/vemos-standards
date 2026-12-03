const migrationPath = /^src\/database\/migrations\/.+\.(ts|js)$/;
const destructive = ["removeColumn", "renameColumn", "changeColumn", "dropTable", "renameTable"];

const downBoundary = /export\s+(const|function|async\s+function)\s+down\b|\bdown\s*:|\bdown\s*\(/;

const upSectionOf = source => {
  const downStart = source.search(downBoundary);
  return downStart === -1 ? source : source.slice(0, downStart);
};

const operationsIn = source =>
  destructive.filter(operation => new RegExp(`\\b${operation}\\s*\\(`).test(upSectionOf(source)));

export const findDestructiveMigrations = (files, readFile) =>
  files
    .filter(file => migrationPath.test(file) && !file.includes("-contract-"))
    .flatMap(file =>
      operationsIn(readFile(file)).map(operation => ({
        file,
        operation
      }))
    );
