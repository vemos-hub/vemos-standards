---
paths:
  - "src/**"
  - "scripts/**"
  - "tools/architecture/**"
---

# Code quality

The numbers below are not suggestions: the Claude Code hook runs `tools/architecture/check.mjs` on every Edit/Write, and the pre-commit (installed by `npm install`) runs the same checker on every commit. Code that already exceeded the limits when it came from the monolith is frozen in `tools/architecture/suppressions.json`, `tools/architecture/jscpd-baseline.json` and, for folders past 20 code files, `tools/architecture/crowded-folders.json` (the folder keeps the count it arrived with and never takes one more file). These files only shrink, and the pre-commit blocks a commit that grows them.

## Limits

| What | Limit |
|---|---|
| File | 300 lines of code (excluding blank lines and comments) |
| Function | 50 lines |
| Cognitive complexity per function | 15 |
| Nested blocks | 3 |
| Parameters | 3 (beyond that, an object) |
| Nested callbacks | 3 |
| Modules imported per file | 15 |
| Classes per file | 1 |
| `*.routes.ts` / inline handler | 150 lines / 8 lines |
| Module `index.ts` | 40 lines |
| Code files per folder (excluding tests) | 20 - a new file in a folder past that is blocked |

Tests (`*.spec`, `*.ispec`, `__tests__/`, `src/testing/`) have no size limit. The values live in `tools/architecture/limits.mjs`; to change a limit, change it only there.

## How to write

- One file, one responsibility. If the file name needs "And" or "Utils" to fit what it does, it is two files.
- Early return instead of `else` after `return`/`throw`. A condition that needs three levels of `if` becomes a named function.
- No nested ternaries: use a lookup object (`const labelByStatus = { ... }`) or a function with early returns.
- The name carries the why: `const isPastGracePeriod = ...` instead of a comment explaining the calculation. Comments are blocked by the `architecture/no-comments` rule; only tool directives pass (`eslint-disable`, `@ts-expect-error`, `/// <reference>`).
- Named exports only in `modules/`, `platform/`, `shared/`, `clients/`, `composition/` and the root files.
- `eslint-disable` does not turn off an architecture rule: the config runs with `noInlineConfig`. A real exception goes into `tools/architecture/`, reviewed in the PR.

## Readable by people

- The folder fits on the screen: past 20 code files, it is two subjects. Split by business subject (subdomain), never by technical type beyond the layers.
- The path from the route to the database is route -> use case -> query, three files whose names say what they do. Events, queues and injection are for what happens afterwards.
- One way to do each thing: one HTTP client per service in `clients/`, one logger, one queue helper. Found two versions, one remains.
- A new file outside the known areas of `src/` is blocked by the checker (`backend-architecture.md` has the map). Migrations, seeds, `src/scripts/` and `src/testing/` stay open.

## No redundancy

- Before writing a helper, check whether it already exists (`rg "export (const|function) format" src`). Found two similar ones, use one and delete the other.
- The second copy of a snippet is already the signal to extract. A new clone (6+ lines and 70+ tokens) written on your branch is blocked by jscpd; touching a line of an old clone is not.
- No layer that only forwards a call, and no interface with a single implementation.

## Frozen code

- A frozen file above 300 lines of code does not receive new functionality: the new code is born in its own file in the owning module, and the old file only calls it. The checker blocks net growth above 10 lines per branch (measured against the merge-base with `develop`).
- Touched a frozen file and it now fits within some limit? Run `npm run arch:prune` and commit the baselines with it. This is how the ratchet tightens.
- `git mv` of a frozen file carries its suppressions along: the pre-commit moves the key in `suppressions.json` and adds it to the commit.
- Conflict in `suppressions.json` or `jscpd-baseline.json` after a merge: `git checkout --theirs tools/architecture/suppressions.json tools/architecture/jscpd-baseline.json && npm run arch:prune`. Both sides only shrink, so the prune converges.
- Never regenerate the baseline (`--suppress-all`, `--suppress-rule`, `--update-baseline` with a new clone) to pass the check.

## Commands

- `npm install` - installs the tools and the pre-commit.
- `npm run arch:files -- <files>` - checks the given files, against the merge-base with `develop` (the same as the hook does).
- `npm run arch` - checks everything (~5s).
- `npm run arch:dup` - list of clones.
- `npm run arch:prune` - tightens the baselines after an improvement.
- `npm run arch:test` - tests for the rules themselves, after touching `tools/architecture/`.
