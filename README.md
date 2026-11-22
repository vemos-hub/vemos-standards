# aipensa-standards

Fonte única do padrão de código dos repos aipensa. Os arquivos ficam copiados dentro de cada repo, então build e deploy não dependem deste repo.

## Perfis

- `backend` (microsserviços Express): copia `common/` e `backend/tools/architecture/` para `tools/architecture/`, e `backend/.claude/rules/` para `.claude/rules/`.
- `frontend` (aipensa-web, marketplace_api, marketplace_front, aipensadelivery/app): copia as regras de `common/rules/` e `frontend/tools/standards/` para `tools/standards/`. O `eslint.config.mjs` do repo espalha `standardsConfig`.

Repos e perfis ficam em `repos.json`. Arquivos locais de cada repo (`modules.mjs`, `restrictions/backend.mjs`, `suppressions.json`, `jscpd-baseline.json`, `crowded-folders.json` e specs que dependem do manifesto) nunca são sobrescritos.

## Regras

- `no-comments`: sem comentário no código.
- `single-condition`: uma condição por `if`, ternário e laço; várias viram uma `const` `is`/`has`/`should`/`can` montada com `[a, b].every(Boolean)` ou `.some(Boolean)`.
- `object-as-interface`: formato de objeto é `interface` nomeada; `type` só para união, literal e alias.

O backend soma limites de tamanho, boundaries entre módulos, jscpd e o pre-commit.

## Mudar uma regra

1. Altere aqui, com spec, e rode `npm test` e `npm run lint`.
2. Para cada repo, a partir da `develop`: `node scripts/sync.mjs --repo <nome> --into <checkout>`.
3. Regra nova gera violação no código antigo: congele no baseline do próprio commit.
   - backend: `eslint --config tools/architecture/eslint.config.mjs --suppressions-location tools/architecture/suppressions.json --suppress-rule architecture/<regra> src scripts tools/architecture`
   - frontend: `eslint <alvos do lint> --suppressions-location tools/standards/suppressions.json --suppress-rule standards/<regra>`
4. Abra o PR para a `develop` de cada repo.

`node scripts/sync.mjs --repo <nome> --into <checkout> --check` lista o que divergiu do padrão.
