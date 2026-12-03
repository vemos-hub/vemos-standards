---
paths:
  - "src/**"
  - "scripts/**"
---

# Code style

Applies to new code and to the section you edit; frozen code comes into line
when it is touched. Size and boundaries live in `code-quality.md` and in the
`backend-architecture.md`. If anything here conflicts with the lint, the lint wins.

## Names

- **No abbreviations.** `conversation`, not `conv`; `message`, not `msg`;
  `attributes`, not `attrs`; `error`, not `err` (pino's `err` key is the
  exception, because it is the logger's contract). Terms the code already treats
  as words stay: `id`, `url`, `db`, `api`. A single letter only as the variable of a
  short callback (`items.map(item => ...)` is better still).
- **The same concept has the same name end to end.** A search filter is
  `search` in the route, in the use case and in the query — not `search` in the route and
  `searchTerm` in the query.
- **Name from the domain, not from the first use.** `contentItem` when it serves post,
  cause and listing; not `postData`.
- Functions: `get`/`list`/`create`/`update`/`delete`/`search` + noun.
  Booleans: `is`/`has`/`should`/`can`.
- A module constant in `UPPER_SNAKE_CASE` when it is a fixed business value
  (`MAX_WALLETS_PER_COMPANY`); `camelCase` when it is supporting data
  (`byTitle`, `labelByStatus`).

## Functions

- **No helper function that only slices a function into pieces.** A function that
  exists only to be called once, in sequence, by another forces the reader to
  jump back and forth. Keep the logic in the function that decides, and extract
  only when a second caller exists or when the piece owns something of its own
  (a transaction, a distinct side effect, a name that explains a calculation). Branching
  twice on the same value is not a reason to extract. When the 50-line or
  complexity limit forces a cut, cut by business step with a
  name that says the step, never `part1`/`handleRest`.
- **Required is positional, optional goes in an object** — and above 3
  parameters everything goes in an object (`code-quality.md`).
- **`undefined` is not a behavior switch.** An optional parameter whose
  `undefined` makes the function skip a step is a toggle hidden in the type. If
  every caller has a value, the parameter is required; if the step needs to be
  turned on and off, that is two functions.

  ```ts
  // Wrong
  const enforce = async (windowLimit?: number) => {
    if (windowLimit !== undefined) { ... }
  };
  enforce();

  // Right
  const enforce = async (windowLimit: number) => { ... };
  enforce(USER_DAILY_LIMIT);
  ```

## Types

- **Never `any`.** An unknown boundary value (JSON, body, SDK) is
  `unknown` and is narrowed before use. `as any` to silence the compiler is
  the same mistake.
- **One shape per field.** An always-present field that may be missing is
  `field: T | null`; a field the caller may omit is `field?: T`. Never
  `field?: T | null`, and never `?? undefined` to convert one into the other: at the
  call site, an `if` that omits the field.
- **No inline object type** in a signature or generic: give the type a name.
- **An object shape is an `interface`**, one property per line. `type` stays for
  unions, literals and aliases. A nested object gets its own named interface,
  never an inline `{ ... }` inside another type.

  ```ts
  // Wrong
  type MetaAttachment = { payload?: { url?: unknown } | null };

  // Right
  interface AttachmentPayload {
    url?: string;
  }

  interface MetaAttachment {
    payload?: AttachmentPayload;
  }
  ```
- **Never write `undefined`.** Not in a union (`T | undefined`,
  `T | null | undefined`), not as a value (`x ? undefined : y`, `?? undefined`),
  not as an argument (`fn(a, undefined)`). A value the caller may omit is
  `field?: T`; a value that is genuinely absent is `T | null`.
- **No empty object as a branch.** `...(isX ? {} : { field })` and
  `isX ? {} : { ... }` hide a missing field. Build the object, then an `if`
  sets the optional field: `if (!sentByPage) messageData.contactId = contact.id;`.
- Types and enums live in `domain/`;
  a status enum is a string (`enum OrderStatus { OPEN = "OPEN" }` or a union of
  literals), never a magic number.

## Honest return

Never disguise absence with a fake value that looks valid: `|| ""`, `?? 0`,
`|| []` to satisfy a non-optional return type. An empty string is not a
URL, `0` is not an id.

- The value can genuinely be missing → the return type says so (`string | null`) and
  the caller decides.
- The value is guaranteed → fail loudly if it is missing, with the real cause in the
  message. If `cdnUrl` only returns `null` for an empty key, the error is "empty
  key", not "CDN not configured".

## Guards

- **No redundant guard.** Before an `if (...) return`, check whether a line
  further on already handles the case. A guard that only saves a cheap operation on a
  rare path goes.
- **Do not defend against the impossible.** A state the type or an invariant already
  rules out gets no `if`.
- **Assign, then check.** `const order = await findOrder(...)` followed by
  `if (!order) throw ...`, never the lookup inside the condition.
- **One condition per `if`.** Two or more conditions become a `const` named with
  `is`/`has`/`should`/`can`, and the `if` reads only that name. The same goes for a
  ternary and for `while`. The `const` lists the conditions in an array with
  `.every(Boolean)` (all of them) or `.some(Boolean)` (any of them), never chained
  with `&&`/`||`.

  ```ts
  // Wrong
  if (reason === "teamMessage" && !teamMessage) return refuse();

  // Wrong
  const isMessageWithoutText = reason === "teamMessage" && !teamMessage;

  // Right
  const isMessageWithoutText = [reason === "teamMessage", !teamMessage].every(Boolean);
  if (isMessageWithoutText) return refuse();
  ```

## Formatting

Prettier breaks lines at 100 columns (`prettier.config.mjs` at the package root);
these rules decide the shape it does not decide. Lines a change touches may not
pass 100 columns, unless a string, template literal, regex or comment makes the
line impossible to break.

- **One line or fully expanded.** A call, signature and array fit on one
  line or have one item per line. Never half broken (`f(\n a, b\n)`).
- **Every object literal breaks lines**, even with one property: `{`, one
  property per line, `}` on its own line, including a literal passed as a
  value. Prettier preserves the break after the `{`, so it survives
  formatting. Lint: `expanded-object`.
- **No object destructuring**, in declarations, parameters and loops: read
  properties from the named object (`order.total`). Array destructuring is
  fine. Lint: `no-destructuring`.
- **An object as an argument or as a property value of another object goes
  through a named variable** (lint: `named-object`). Never
  `notify(companyId, { action: "create", record })`: declare
  `const event = { ... }` and pass `event`. A literal used twice with the same
  shape becomes a single constant.
- **`await` followed by chained access goes into a variable.**
  `(await Help.findAll(...)).map(toPlain)` becomes
  `const helps = await Help.findAll(...)` and then `helps.map(toPlain)`.
- **No magic string.** A fixed business value, key and limit have a name, in
  the module's `domain/`.

## Errors

`AppError("ERR_<MODULE>_<CASE>", status)` via a factory in
`domain/<subject>Errors.ts` (`backend-architecture.md`). Status: 400
validation, 403 permission, 404 not found, 409 conflict, 429 limit, 500
server. The response shape is the monolith's, `{ "error": "ERR_..." }`: the
dashboard reads both the same way.
