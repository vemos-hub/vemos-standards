---
name: code-style-web
description: Use before writing or editing TypeScript UI code in any Vemos repo (React, Next.js or React Native components, hooks, stores, forms, styles, data fetching, tests), and when reviewing it. Holds the Vemos UI style rules a reviewer flags.
---

# Vemos code style: UI (React, Next.js, React Native)

Applies to new code and to the code you edit; legacy code comes into line when touched. In every example pair, the first block is wrong and the second is right.

## Enforced by lint

A hook rejects these on every edit. Write them right the first time.

- **No comments.** No explanations, section headers, TODOs or "why" notes. Tool directives (`eslint-disable`, `@ts-expect-error`) pass. Context goes in the commit or PR.
- **One condition per `if`, ternary and `while`.** Two or more become a `const` named `is`/`has`/`should`/`can`, built with `.every(Boolean)` or `.some(Boolean)`. To narrow a type, nest a second `if`.
  ```ts
  if (isOpen && !items.length) close();
  ```
  ```ts
  const isOpenAndEmpty = [isOpen, !items.length].every(Boolean);
  if (isOpenAndEmpty) close();
  ```
- **Lines up to 100 columns.** Prettier formats to that width with the shared config (`"prettier": "vemos-standards/prettier"` in `package.json`; `npx prettier --write <file>`). A line that only overflows because of a string, template literal, regex or comment passes, since Prettier cannot break it.
- **Every object literal breaks lines**: `{` then one property per line, `}` on its own line, even with one property. Only exception: an object made only of `on*` callbacks in shorthand (`{ onSuccess, onError }`).
- **No object destructuring.** Read properties from the named object (`order.total`). Exception: the props in a component signature. Array destructuring is fine.
- **An object passed to a function or nested in another object goes into a named `const` first**, then the call or the outer object takes the name (`{ customer }`, not `{ customer: { ... } }`). Same `on*` callback exception.
- **An object type is a named `interface`**, one property per line, no inline nested `{ ... }`. `type` only for unions, literals and aliases.
  ```ts
  type Order = { customer: { name: string } };
  ```
  ```ts
  interface Customer {
    name: string;
  }

  interface Order {
    customer: Customer;
  }
  ```

## Types and absence

- Never `any` or `as any`. A boundary value is `unknown` and gets narrowed before use.
- Never write `undefined`: not in a union, a value or an argument. Omittable is `field?: T`; absent is `T | null`. Never `field?: T | null`, never `?? undefined`.
- No optional chaining `?.` and no non-null `!`. Type the value `T | null`, check the object once, then access directly.
- No empty-object branch and no conditional spread. Build the object, then an `if` sets the optional field.
  ```ts
  const payload = { name, ...(note ? { note } : {}) };
  ```
  ```ts
  const payload: OrderPayload = { name };
  if (note) payload.note = note;
  ```
- No fake values: never `''`, `?? ''`, `|| ''`, `useState('')`, `?? 0` or `|| []` to fill a gap. Absent is `T | null` and the caller handles it. Guaranteed means throw with the real cause. `''` is allowed only as a separator argument (`join('')`, `replace(x, '')`).
  ```ts
  const [pin, setPin] = useState('');
  const url = getCdnUrl(key) ?? '';
  ```
  ```ts
  const [pin, setPin] = useState<string | null>(null);
  const url = getCdnUrl(key);
  if (url === null) throw new Error('getCdnUrl received an empty key');
  ```
- `undefined` is not a behavior switch. An optional parameter whose absence skips a step becomes a required parameter or two functions.
- Truthy check, not comparison: `!!items.length`, not `items.length > 0`.
- Optional props live in their own interface and enter through `Partial<...>`, even for one prop.
  ```ts
  interface CardProps {
    title: string;
    subtitle?: string;
  }
  ```
  ```ts
  interface CardRequiredProps {
    title: string;
  }

  interface CardOptionalProps {
    subtitle: string;
  }

  type CardProps = CardRequiredProps & Partial<CardOptionalProps>;
  ```
- A status is a string enum or a named literal union, never a magic number or an inline union on a field.
- Model types are singular with no `Model` suffix (`Order`, not `Orders` or `OrderModel`). Hook types drop the `use` prefix (`SwipeParams`, not `UseSwipeParams`).

## Names

- No abbreviations: `message`, `error`, `conversation`, `attributes`. Accepted as words: `id`, `url`, `api`, `db`. A single letter only in a short callback, and the item's name is better.
- The same concept keeps the same name end to end: `search` in the component, hook, fetcher and query string.
- Name from the domain, not the first use: `contentItem` when it serves several types, not `postData`.
- Functions start with a verb: `get`, `list`, `create`, `update`, `delete`, `search`, `format`, `calculate`. Booleans and predicates: `is`, `has`, `should`, `can`.
- `UPPER_SNAKE_CASE` for a fixed business value (`MAX_ITEMS_PER_CART`); `camelCase` for supporting data (`labelByStatus`).
- Identifiers in English. No emojis in code.

## Formatting

- A call, signature or array fits on one line or has one item per line. Never half broken.
- An object argument goes through a named variable: hooks, emits, helpers, mutations. A literal used twice becomes one constant.
  ```ts
  const handles = useTrimHandles({ duration, maxDuration }, frames.length);
  ```
  ```ts
  const trimWindow = {
    duration,
    maxDuration,
  };

  const handles = useTrimHandles(trimWindow, frames.length);
  ```
- `await` followed by chained access goes into a variable first.
- No magic strings or numbers. Named constants live in the owning folder's constants file, not at the top of the implementation file.
- Imports use the path alias, never relative paths. Order: framework, UI library, external packages, internal aliases.

## Functions and control flow

- No helper that only slices a function into pieces. Extract when a second caller exists or the piece owns something: a side effect, a name that explains a calculation. When a size limit forces a cut, cut by business step and name the step, never `part1` or `handleRest`.
- Required parameters are positional, optional ones go in an object. More than 3 parameters: everything in an object.
- Early return, no `else` after `return`. No nested ternary: use a lookup object or a function with early returns.
- A one-line `if` has no braces: `if (!order) return null;`.
- A single expression per branch uses a ternary instead of an `if`/`else` pair (outside JSX).
- Assign, then check: `const order = findOrder(id);` and then `if (!order) ...`, never the lookup inside the condition.
- No redundant guard: check whether a later line already handles the case. No guard against a state the types rule out.
- No object destructuring outside a component signature (lint: `no-destructuring`); array destructuring is fine.
  ```ts
  const { id, status } = order;
  sendReceipt(id, status);
  ```
  ```ts
  sendReceipt(order.id, order.status);
  ```
- Pure helpers: no I/O, no state, no `new Date()`. A helper that needs translated text receives `t` as a parameter.

## Components

- A function declaration whose name matches its file or folder. One component per file.
- Props destructured in the signature, never `props.x`.
- Body order: variables, hooks, functions, `return`.
- A value used by a single child is declared in that child.
- Helper functions go inside the component, not above it. Pure utilities go in their own file.
- No `renderX()` functions and no JSX stored in a variable: inline it or extract a component.
- `<Show>` for every conditional in JSX, never a ternary or `&&`. The child receives the narrowed value; `fallback` is the else.
  ```tsx
  {order.note ? <Note text={order.note} /> : <EmptyNote />}
  ```
  ```tsx
  <Show when={order.note} fallback={<EmptyNote />}>
    {note => <Note text={note} />}
  </Show>
  ```
- 3 or more exclusive states (loading, empty, content) use the repo's state-map component. An early return for loading or error at the top of a screen is fine.
- Event handlers are named functions, never inline arrows. List render callbacks, trivial transforms and React hook callbacks stay arrows.
  ```tsx
  <Button onPress={() => closeTab(tab.id)} />
  ```
  ```tsx
  function handleClose() {
    closeTab(tab.id);
  }

  <Button onPress={handleClose} />
  ```
- No object literal in a prop, style props included. Spread `{...{ a, b }}` only when every prop name matches its variable.
- No preventive `memo`, `useMemo` or `useCallback`. Only for a measured problem.
- No `forwardRef`; pass `ref` as a prop. An object or function ref starts as `{} as T`, not `null`. Element refs may start as `null`.
- Interactive elements carry a test id named `component-action`.

## Hooks and data fetching

- Never destructure a hook's return. A query is named after the data, without `use`/`get`. A mutation keeps the verb. Other hooks drop `use`.
  ```ts
  const { data, isLoading } = useGetUser();
  const { t } = useTranslation('profile');
  ```
  ```ts
  const user = useGetUser();
  const translation = useTranslation('profile');
  ```
- Mutation callbacks are named functions `onSuccess`/`onError`, both in the hook declaration and at the call. At the call they go by shorthand on one line, the only object allowed on one line. Parameters go in a variable.
  ```ts
  createPost.mutate(params, { onSuccess: post => navigate(post.id) });
  ```
  ```ts
  function onSuccess(post: Post) {
    navigate(post.id);
  }

  createPost.mutate(params, { onSuccess, onError });
  ```
- Prefixed callback names (`onCloseSuccess`) only when one component fires several mutations. Better: give each mutation its own component.
- The fetcher is thin: one typed call, no `try/catch`. Errors are handled in `onError`, typed with the repo's request-error type, never `any` or `Error`.
- Query keys come from the keys enum or file, never an inline string array. `queryFn` receives the function itself, which reads its params from `queryKey`.
- Server state lives only in the query cache. A realtime event invalidates a query key and holds no data.
- Every subscription in `useEffect` returns its cleanup.
- A hook with no domain goes to shared code. A hook that knows a feature concept stays in that feature, whatever the consumer count. Check the shared hooks before writing local state.

## Stores

- State and actions in one interface. Actions are verbs (`setTable`, `addItem`, `clear`).
- Read through a field selector, never the whole store.
- Access outside React through an exported function that calls `getState()`.

## Forms

- Validation through a schema in its own file. Messages come from i18n keys.
- The form hook is not destructured: `const tabForm = useTabForm();`.
- Submit through named functions (`onValid`/`onInvalid`, or `onSubmit`). Never revalidate by hand what the form library already validated.

## Styles

- Colors, font sizes and spacing come from theme tokens, never a loose hex or raw number.
- Sizes and spacing are multiples of 4.
- No inline style object: a named constant or the styles file.
- No uppercase labels: no `textTransform: 'uppercase'`, no `.toUpperCase()` on a title or button, no caps baked into translations. Acronyms stay as written.

## Text and i18n

- No literal UI text in JSX. Every string comes from i18n.
- A new key goes into every locale file of the repo in the same commit.
- A feature reads only its own keys. Identical text in another feature is duplicated, never imported. Shared components receive translated strings through props.
- User-facing messages are friendly: never "Error", "Failed" or technical jargon.

## Size and duplication

- Limits: 200 lines per file, 50 per function, cognitive complexity 15, 3 nested blocks.
- A new section or flow starts in its own component, hook or file. Never grow a file because the neighbouring code sits there.
- Search for an existing helper before writing one. The second copy is the signal to extract, inside the domain that owns it. Domain code never moves to shared because many features consume it.

## Tests

- Every pure rule with a branch has a test.
- A class receives its dependencies through the constructor, so a test passes a fake instead of mocking a module path.

Repo-specific `.claude/rules` win over this skill when they conflict.
