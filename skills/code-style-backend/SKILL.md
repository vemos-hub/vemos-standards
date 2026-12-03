---
name: code-style-backend
description: Use before writing or editing TypeScript code for a Node HTTP service in any Vemos repo (routes, controllers, use cases, services, data access, errors, validation, config, jobs, tests), and when reviewing it. Holds the Vemos backend style rules a reviewer flags.
---

# Vemos code style: Node/TypeScript services

Applies to new code and to the code you edit; legacy code comes into line when touched. In every example pair, the first block is wrong and the second is right.

## Enforced by lint

A hook rejects these on every edit. Write them right the first time.

- **No comments.** No explanations, section headers, TODOs or "why" notes. Tool directives (`eslint-disable`, `@ts-expect-error`) pass. Context goes in the commit or PR.
- **One condition per `if`, ternary and `while`.** Two or more become a `const` named `is`/`has`/`should`/`can`, built with `.every(Boolean)` or `.some(Boolean)`. To narrow a type, nest a second `if`.
  ```ts
  if (reason === "teamMessage" && !teamMessage) return refuse();
  ```
  ```ts
  const isMessageWithoutText = [reason === "teamMessage", !teamMessage].every(Boolean);
  if (isMessageWithoutText) return refuse();
  ```
- **Lines up to 100 columns.** Prettier formats to that width with the shared config (`"prettier": "vemos-standards/prettier"` in `package.json`; `npx prettier --write <file>`). A line that only overflows because of a string, template literal, regex or comment passes, since Prettier cannot break it.
- **Every object literal breaks lines**: `{` then one property per line, `}` on its own line, even with one property.
- **No object destructuring**, in declarations, parameters and loops. Read properties from the named object (`order.total`). Array destructuring is fine.
- **An object passed to a function or nested in another object goes into a named `const` first**, then the call or the outer object takes the name (`{ customer }`, not `{ customer: { ... } }`).
- **An object type is a named `interface`**, one property per line, no inline nested `{ ... }`. `type` only for unions, literals and aliases.
  ```ts
  type Attachment = { payload: { url: string } | null };
  ```
  ```ts
  interface AttachmentPayload {
    url: string;
  }

  interface Attachment {
    payload: AttachmentPayload | null;
  }
  ```

## Types and absence

- Never `any` or `as any`. A request body, parsed JSON or SDK payload is `unknown` until a schema narrows it.
- Never write `undefined`: not in a union, a value or an argument. Omittable is `field?: T`; absent is `T | null`. Never `field?: T | null`, never `?? undefined`.
- No empty-object branch and no conditional spread. Build the object, then an `if` sets the optional field.
  ```ts
  const messageData = { body, ...(sentByPage ? {} : { contactId: contact.id }) };
  ```
  ```ts
  const messageData: MessageData = { body };
  if (!sentByPage) messageData.contactId = contact.id;
  ```
- Honest return: never `|| ""`, `?? 0` or `|| []` to satisfy a return type. Absent means the return type says `T | null`. Guaranteed means throw, naming the real cause.
  ```ts
  function uploadBytes(key: string, data: Buffer): string {
    storage.put(key, data);
    return getCdnUrl(key) ?? "";
  }
  ```
  ```ts
  function uploadBytes(key: string, data: Buffer): string {
    storage.put(key, data);
    const url = getCdnUrl(key);
    if (url === null) throw new Error("uploadBytes requires a non-empty key");
    return url;
  }
  ```
- `undefined` is not a behavior switch. An optional parameter whose absence skips a step becomes a required parameter or two functions.
  ```ts
  async function enforce(windowLimit?: number) {}
  ```
  ```ts
  async function enforce(windowLimit: number) {}
  ```
- No optional chaining `?.` and no non-null `!` on domain values. Type it `T | null`, check once, access directly.
- A status is a string enum (`OPEN = "OPEN"`) or a named literal union, never a magic number or an inline union on a field.

## Names

- No abbreviations: `conversation`, `message`, `error`, `attributes`. Accepted as words: `id`, `url`, `db`, `api`. The logger's own keys (`err` in pino) are its contract. A single letter only in a short callback.
- The same concept keeps the same name end to end: `search` in the route, the use case and the query, not `searchTerm` in one of them.
- Name from the domain, not the first use: `contentItem`, not `postData`.
- Functions: `get`/`list`/`create`/`update`/`delete`/`search` + noun; `count` for counters. Booleans: `is`/`has`/`should`/`can`.
- Parameter order: domain hierarchy first (`companyId`, then `orderId`), then alphabetical.
- `UPPER_SNAKE_CASE` for a fixed business value (`MAX_WALLETS_PER_COMPANY`); `camelCase` for supporting data (`labelByStatus`).

## Formatting

- A call, signature or array fits on one line or has one item per line. Never half broken.
- An object argument goes through a named variable. A literal used twice becomes one constant.
  ```ts
  notify(companyId, { action: "create", record });
  ```
  ```ts
  const event = {
    action: "create",
    record,
  };

  notify(companyId, event);
  ```
- `await` followed by chained access goes into a variable.
  ```ts
  const helps = (await helpRepository.findAll(filter)).map(toHelp);
  ```
  ```ts
  const rows = await helpRepository.findAll(filter);
  const helps = rows.map(toHelp);
  ```
- A multi-line query is built into a variable before it runs.
- No magic strings or numbers: a business value, key or limit has a name in the owning module's constants file.

## Functions and control flow

- No helper that only slices a function into pieces. Extract when a second caller exists or the piece owns something: a transaction, a distinct side effect, a name that explains a calculation. When a limit forces a cut, cut by business step and name the step.
- Required parameters are positional, optional ones go in an object. More than 3 parameters: everything in an object.
- Early return, no `else` after `return` or `throw`. No nested ternary: a lookup object or a function with early returns.
- Assign, then check: `const order = await findOrder(id);` and then `if (!order) throw ...`.
- No redundant guard: check whether a later line already handles the case. No guard against a state the types or an invariant rule out.
- No object destructuring outside a function signature. Access `event.id` directly.
- In a file that defines a class, nothing stands above it except imports. Helpers go to a helpers file, types to a types file. One class per file.
- Domain rules are pure functions: no I/O, no `new Date()` inside; the caller passes the clock value.

## Layers

- The path is route, use case, data access: three files whose names say what they do. Events and queues are for what happens afterwards.
- A route handler validates input, calls one use case and maps the result to a response. No business logic and no data access. An inline handler stays under 8 lines.
- A use case decides: ownership (403), state checks, caps and quotas. Preconditions come first and throw, then the work. It never returns an HTTP response object.
- Data access runs the query, maps rows to domain objects and turns a database outcome into an app error: unique violation 409, zero affected rows 404, invalid typed input 400. It makes no decision from values already in hand.
- Identifier conversion (string to UUID, ObjectId or number) happens only in data access. Upper layers pass the id in the type they hold.
- No layer that only forwards a call. One way to do each thing: one HTTP client per external service, one logger, one queue helper.
- Avoid N+1: collect ids, fetch related rows in one batch, build a lookup map, then map.

## Dependency injection

- Dependencies arrive through the constructor, required and typed, in alphabetical order. Never optional, never a `null` fallback the class guards later.
  ```ts
  constructor(private readonly mailer: Mailer | null) {}
  ```
  ```ts
  constructor(private readonly mailer: Mailer) {}
  ```
- An integration that can be unavailable throws from its factory at boot.
- Each module wires its own factories. A class never calls `new` on a repository or service it depends on.
- Code depends on the port (interface) of an external integration, never on the concrete client. Internal classes with a single implementation get no interface.
- Remove an injected dependency that no method reads, and its factory argument.
- Tests pass fakes through the constructor instead of mocking module paths.

## Errors

- Expected failures throw the app error class with a stable code and a status, built by a factory per subject.
  ```ts
  throw new HttpException("Order not found", 404);
  ```
  ```ts
  throw orderErrors.notFound();
  ```
  The factory returns `new AppError("ERR_ORDER_NOT_FOUND", 404)`.
- Status codes: 400 validation, 403 permission, 404 not found, 409 conflict, 429 limit, 500 server.
- A broken programmer invariant throws a plain `Error` whose message names the real cause.
- No `try/catch` that only logs and rethrows. Catch only to translate or to recover.
- An integration client maps provider errors to app errors. Raw SDK errors never reach the caller.
- One error middleware builds the error response. An unhandled error answers 500 with a generic message and is logged.

## Validation and contract

- Every body, query and path parameter goes through a schema at the route, with bounds (length, min, max). Out of range answers 4xx, never a silent clamp.
- Request and response fields are camelCase. A snake_case provider payload is mapped in its client.
- A response is a typed DTO built by a mapper, never a raw row or ORM entity.
- A create answers 201; an action with no body answers 204.
- Paths: a collection is plural (`/orders/:orderId`); a section that groups others is singular (`/billing/plans`).
- A new listing uses a cursor. Query: `limit` and `cursor`, never `page`. Response: `{ items, nextCursor }`, with `nextCursor` null on the last page and no `total`.
- A cursor sorts only on a non-null column that never changes after insert, with `id` as tiebreaker. One index covers the filters, the sort column and `id`. The cursor is an opaque token.

## Async

- No blocking call in a request path: no `fs.*Sync`, `execSync` or `crypto.*Sync`, no heavy CPU loop. Move it to a worker or a queue.
- No `async` on a function that has no `await`.
- No floating promise: await it or hand it to the queue helper.

## Config

- Only the config module reads `process.env`. Everything else imports the typed config.
- A missing variable fails at boot. No default: never `process.env.X ?? "value"`.
  ```ts
  const apiUrl = process.env.BILLING_API_URL ?? "http://localhost:4000";
  ```
  ```ts
  const BILLING_API_URL = requireEnv("BILLING_API_URL");
  ```
- A secret whose empty value is dangerous (signing key, HMAC secret) is checked for emptiness where it is used, so the endpoint fails closed.
- A setting has the same name as the variable it reads. Code never reads an environment-prefixed name (`PROD_DATABASE_URL`).
- A value identical in every environment is a constant, not a variable. Prices and business thresholds are constants in code.
- A variable only a script reads stays in that script, not in the service config.

## Jobs and consumers

- A job or queue consumer is a thin entry point: validate the payload, build its own dependencies, call one use case.
- Jobs follow the same error and logging rules. Never swallow an error to mark the job done.

## Logging

- One structured logger for the service. No `console.log`.
- Log the error object under the logger's error key, with the request's correlation id.

## Size

- Limits: 200 lines per routes, use case or data-access file; 50 lines per function; cognitive complexity 15; 3 nested blocks; 3 nested callbacks; 3 parameters.
- A new endpoint or flow starts in its own folder. Never grow a file because the neighbouring code sits there; split by use case, never by technical step.
- Named exports only.
- Search for an existing helper before writing one. The second copy of a snippet is the signal to extract.

## Tests

- Every domain rule with a branch has a test.
- External services are faked behind their ports. No unit test calls a real provider.

Repo-specific `.claude/rules` win over this skill when they conflict.
