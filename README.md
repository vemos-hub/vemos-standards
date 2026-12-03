# vemos-standards

Single source of the Vemos coding standard. It is also the `vemos-standards` Claude Code plugin.

## Claude Code plugin

Distributed through the private marketplace [vemos-hub/claude-plugins](https://github.com/vemos-hub/claude-plugins):

```
claude plugin marketplace add vemos-hub/claude-plugins
claude plugin install vemos-standards@vemos
```

- `skills/code-style-web` and `skills/code-style-backend`: general UI and Node service conventions.
- `hooks/hooks.json`: before every Edit/Write is applied, `scripts/checkEdit.mjs` builds the resulting file, runs `no-comments`, `single-condition`, `object-as-interface`, `line-width`, `expanded-object`, `no-destructuring` and `named-object` on the text the edit writes, and refuses the edit when it violates them (PreToolUse, exit 2), so a violating file is never written. A PostToolUse pass on Edit re-checks the written file for edits the pre-check could not rebuild (for example CRLF files). It only runs in repos whose `origin` is under vemos-hub. In repos that ship `tools/architecture/check.mjs`, which already enforces `no-comments` in its own hook, it checks only the other rules.
- The hook uses the plugin's own `eslint` and `typescript-eslint`, which Claude Code installs from `package-lock.json` with the plugin, so it never touches the repo.

The marketplace installs from `main`; a change reaches developers after the `develop -> main` PR.

## Enabling it in a repo

A repo only needs a `.claude/settings.json` that registers the marketplace and enables the plugin:

```json
{
  "extraKnownMarketplaces": {
    "vemos": { "source": { "source": "github", "repo": "vemos-hub/claude-plugins" } }
  },
  "enabledPlugins": { "vemos-standards@vemos": true }
}
```

## Profiles (optional)

To also enforce the rules in a repo's own lint and pre-commit, for commits made without Claude, sync a profile. Repos and profiles live in `repos.json`. `scripts/sync.mjs` copies the files into each repo, so builds and deploys do not depend on this repo.

- `backend` (aipensa Express services): copies `common/` and `backend/tools/architecture/` to `tools/architecture/`, and `backend/.claude/rules/` to `.claude/rules/`.
- `frontend` (aipensa-web, aipensadelivery/app): copies the rules in `common/rules/` and `frontend/tools/standards/` to `tools/standards/`. The repo's `eslint.config.mjs` spreads `standardsConfig`, and `npm install` installs the pre-commit hook through `prepare`.

Local files of each repo (`modules.mjs`, `restrictions/backend.mjs`, `suppressions.json`, `jscpd-baseline.json`, `crowded-folders.json` and specs that depend on the module manifest) are never overwritten.

## Rules

- `no-comments`: no comments in code. On the backend it is part of the full lint, with its baseline; on the frontend it is a changed-line rule like the other two.
- `single-condition`: one condition per `if`, ternary and loop; several conditions become a `const` named `is`/`has`/`should`/`can`, built with `[a, b].every(Boolean)` or `.some(Boolean)`.
- `object-as-interface`: an object shape is a named `interface`; `type` only for unions, literals and aliases.
- `expanded-object`: every non-empty object literal has one property per line and its braces on lines of their own. Only exception: an object made only of `on*` callbacks in shorthand. It has an autofix (`eslint --fix`).
- `no-destructuring`: no object destructuring; read properties from the named object. Exceptions: the props in a component signature (a PascalCase function) and array destructuring.
- `named-object`: an object passed to a function or constructor, or used as a property value inside another object, goes into a named `const` first. Same exception as `expanded-object`: an object made only of `on*` callbacks in shorthand.
- `line-width`: a line has at most 100 columns, the `printWidth` of `formatting/prettier.config.mjs`. A line that overflows only because of a string, template literal, regex or comment passes, since Prettier cannot break it.

Both profiles copy `formatting/prettier.config.mjs` to the package root. Prettier formats; `line-width` is the gate. Formatting a whole legacy file rewrites about a third of its lines, so format new files and the code you change, not untouched legacy. Each repo adds `prettier` (pinned) to its `devDependencies` by hand, because sync does not edit `package.json`.

New rules have no baseline. They are listed in `changedLineRules` and enforced only on the lines a branch or commit changes, so legacy code does not block anyone.

The backend profile adds size limits, module boundaries, jscpd and its pre-commit.

## Changing a rule

1. Change it here, with a spec, and run `npm test` and `npm run lint`.
2. For each repo, from `develop`: `node scripts/sync.mjs --repo <name> --into <checkout>`.
3. A new rule goes into `changedLineRules` (`backend/tools/architecture/rules.mjs` or `frontend/tools/standards/config.mjs`).
4. Open the PR to each repo's `develop`.

`node scripts/sync.mjs --repo <name> --into <checkout> --check` lists what drifted from the standard.
