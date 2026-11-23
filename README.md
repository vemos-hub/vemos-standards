# vemos-standards

Fonte única do padrão de código da Vemos. Os arquivos ficam copiados dentro de cada repo, então build e deploy não dependem deste repo.

## Plugin do Claude Code

Este repo também é o plugin `vemos-standards`, distribuído pelo marketplace [vemos-hub/claude-plugins](https://github.com/vemos-hub/claude-plugins):

```
claude plugin marketplace add vemos-hub/claude-plugins
claude plugin install vemos-standards@vemos
```

- `skills/code-style-web` e `skills/code-style-backend`: convenções gerais de UI e de serviço Node.
- `hooks/hooks.json`: a cada Edit/Write, `scripts/checkEdit.mjs` roda `no-comments`, `single-condition` e `object-as-interface` só nas linhas alteradas e devolve o erro ao Claude (exit 2). Repos com `tools/architecture/check.mjs` usam o próprio hook e são pulados.
- As dependências de lint do hook são instaladas em `${CLAUDE_PLUGIN_DATA}` no início da sessão, sem tocar no repo.

O marketplace aponta para a branch `main`; mudança chega aos devs depois do PR `develop -> main`.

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
