# Arms Reach API and sockets

A reach check answers a question about distance. Use its result in a macro before opening a sheet, moving a token or updating a document. Foundry still applies the current user's permissions to the interaction.

## Type information for macros

The JavaScript sources carry their public types in JSDoc. From a development checkout, run `npm ci` and `npm run types` to emit declarations under `.generated/types/`. In an editor, a type-only JSDoc import can identify the object that Foundry installs on the module record. This example assumes a macro source file at the root of the checkout.

```js
/** @type {typeof import("./.generated/types/src/scripts/api.js").moduleApi} */
const armsReach = game.modules.get("arms-reach").api;
const status = (await armsReach.whenReady).getStatus();
console.log(status.version);
```

Run `npm run docs` to read the generated TypeDoc reference at `.generated/reference/index.html`. The [build guide](https://github.com/p4535992/foundryvtt-arms-reach/blob/main/build/README.md) describes the checks used before release.

## Get the API

In a world with Arms Reach active, run this script macro with one token selected and a second token targeted.

```js
const module = game.modules.get("arms-reach");
if (!module?.active) return ui.notifications.warn("Enable Arms Reach in this world.");
const api = await module.api.whenReady;
const [source] = canvas.tokens.controlled;
const [target] = game.user.targets;
if (!source || !target) return ui.notifications.warn("Select a token and target another token.");
if (api.isReachable(source, target)) await target.actor?.sheet.render({ force: true });
```

The module registers its API during `init`. `whenReady` resolves to the same API after startup, or rejects with the initialization error. Module authors can also listen for `Hooks.once("arms-reach.ready", api => { … })` before the world finishes loading. A macro run after that hook can always await `whenReady`.

| Member                                 | Result                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `id`, `title`, `version`               | Module identity and installed version.                                                            |
| `ready`, `status`, `error`             | Boolean readiness, one of `initializing`, `ready`, `failed`, and the startup error or `null`.     |
| `getStatus()`                          | Object with `id`, `title`, `version`, `ready`, `status`, `socketActive` and `socketProvider`.     |
| `await open()`, `await openSettings()` | Open the module settings application and return the rendered application.                         |
| `socket`                               | Native query service. After readiness, `game.modules.get("arms-reach").socket` is also available. |

## Local distance checks

All methods in this table return a synchronous boolean. The first four apply the target's Arms Reach rules. The four universal methods measure between two scene objects using the supplied distance.

| Method                           | Source                | Second argument                                     |
| -------------------------------- | --------------------- | --------------------------------------------------- |
| `isReachable`                    | Rendered token        | Target placeable, embedded document or door control |
| `isReachableById`                | Rendered token        | Exact embedded document ID on the viewed scene      |
| `isReachableByIdOrName`          | Rendered token        | ID, name, label, text or journal entry ID           |
| `isReachableByTag`               | Rendered token        | Tag                                                 |
| `isReachableUniversal`           | Placeable or document | Target placeable or document                        |
| `isReachableByIdUniversal`       | Placeable or document | Exact embedded document ID on the viewed scene      |
| `isReachableByIdOrNameUniversal` | Placeable or document | ID, name, label, text or journal entry ID           |
| `isReachableByTagUniversal`      | Placeable or document | Tag                                                 |

All eight take `(source, targetOrLookup, maxDistance = 0, useGrid = false, userId = undefined)`.

- **Target rules.** Supported targets are tokens, map notes, ambient lights and sounds, drawings, tiles, walls and stairways. A wall with a rendered door control uses the door rules. The target must be on the viewed scene and available on its canvas layer. The order of precedence is a positive target flag (`flags.arms-reach.range`), a positive `maxDistance` argument, then the world range for the target type. A zero flag restores the normal range. Click-integration toggles control automatic canvas handling. Macros can call the distance methods independently.
- **Source user.** Type-specific checks apply the current user's selection and GM settings by default. Pass an explicit source token for predictable results. An optional local `userId` evaluates the check for that user. A remote query always uses the sender supplied by Foundry. GMs bypass a type's check by default. Enabling its GM check and controlling one token applies the range.
- **Measurement.** With `useGrid = false`, the maximum uses scene units. Touching edges have zero horizontal separation. Walls use their line segment. Tiles use the scene-aligned bounding rectangle of their Foundry shape, which accounts for the texture anchor. The universal methods use the supplied range directly, with no per-object flag, world range or GM exemption. They include elevation when available and honor the optional elevation check. The universal `userId` argument is accepted for compatibility and has no effect.
- **Grid counts.** With `useGrid = true`, the calculated count is `Math.floor(distanceInSceneUnits / scene.grid.distance) + 1`. On a five-foot grid, touching objects count as one, and objects five feet apart count as two.
- **Lookup.** ID lookup is exact. ID-or-name checks the fields in the table from left to right, case-insensitively, and returns the first match. A note's `entryId` is the linked journal ID. Tag lookup requires the active Tagger integration, uses case-insensitive matching, and checks its first match. A missing target or tag returns `false`.
- **Measured templates.** Use a universal method and an explicit range for a legacy measured-template document. Foundry 14 stores these templates as Regions and exposes a compatibility document. The check measures the document's position and dimensions. It does not test whether a token is inside the drawn spell area. Ordinary walls and measured templates have no dedicated click interaction in Arms Reach.

For example, the following macro checks contact with an ordinary wall and separately checks a ten-unit geometric range, regardless of the wall's range flag.

```js
const api = await game.modules.get("arms-reach").api.whenReady;
const [token] = canvas.tokens.controlled;
const wall = canvas.scene.walls.find((document) => !document.door);
if (token && wall) {
    console.log("Within the wall's configured reach", api.isReachableById(token, wall.id));
    console.log("Within ten scene units", api.isReachableUniversal(token, wall, 10));
}
```

Four older local methods return a `Promise<boolean>`: `isReachableArr`, `isReachableByIdArr`, `isReachableByIdOrNameArr`, and `isReachableByTagArr`. Pass the same positional arguments as their synchronous counterparts, or spread an argument array with `...args`.

## Native socket queries

Use `api.socket` after readiness. Its `active` getter reports availability and `provider` returns `"foundry"`. Query actions are registered as `arms-reach.<action>` in Foundry. Pass the short action name to these methods.

| Method                                                 | Recipient and return value                                                                            |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `executeAsGM(action, payload?, options?)`              | The active primary GM. Resolves to the handler result. Rejects if no GM is available.                 |
| `executeAsUser(action, userId, payload?, options?)`    | One active user, including the caller. Resolves to the handler result.                                |
| `executeForUsers(action, userIds, payload?, options?)` | An iterable of active user IDs. Duplicates are queried once. An empty selection returns an empty map. |
| `executeForEveryone(action, payload?, options?)`       | All active users, including the caller.                                                               |
| `executeForOthers(action, payload?, options?)`         | All active users except the caller.                                                                   |

The three multi-user methods resolve to a `Map` keyed by Foundry **User objects**. Each value has either `{ status: "fulfilled", value }` or `{ status: "rejected", reason }`. Setup or recipient validation can reject the overall call before dispatch.

The sender must be active and have Foundry's `QUERY_USER` permission, including for self-queries. Send a plain JSON object or array (default `{}`). Use IDs or UUID strings for documents. Results must also be JSON values. Options accept `{ timeout }` in milliseconds, default `10000`, greater than zero and at most `2147483647`. A timeout means the caller stopped waiting. A handler that already started can still finish.

### Built-in actions

| Action                           | Payload                                 | Result and authorization                                                                                                                                                                                           |
| -------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getStatus`                      | `{}`                                    | The receiving client's `getStatus()` object. Any active caller with query permission.                                                                                                                              |
| `isReachable`, `isReachableById` | Reach payload with a target document ID | Boolean using the sender's reach rules. Any active caller with query permission.                                                                                                                                   |
| `isReachableByIdOrName`          | Reach payload with a target ID or name  | Same lookup as the local method.                                                                                                                                                                                   |
| `isReachableByTag`               | Reach payload with a tag                | Checks the first match on the receiver, where Tagger must be active.                                                                                                                                               |
| `callHook`                       | `{ hook, args: [] }`                    | GM callers only. Runs `Hooks.callAll` on the recipient, tries to resolve each top-level string argument as a UUID, and passes unresolved strings through. Returns the hook call result or `true` if it is nullish. |

A reach payload has `{ sceneId, tokenId, target, maxDistance = 0, useGrid = false }`. Use the source token's embedded ID and a string target. Supply `sceneId` to prevent identically named objects on another viewed scene from matching. The receiver returns `false` for a different scene, an unavailable token or target, or invalid distance or grid options. Remote reach actions cover the four type-specific methods. Run universal checks locally.

```js
const { socket } = await game.modules.get("arms-reach").api.whenReady;
const [token] = canvas.tokens.controlled;
const wall = canvas.scene.walls.contents[0];
if (token && wall) {
    const reachable = await socket.executeAsGM("isReachableById", {
        sceneId: canvas.scene.id,
        tokenId: token.id,
        target: wall.id,
    });
    console.log("Within reach on the GM's viewed scene", reachable);
}
const statuses = await socket.executeForEveryone("getStatus", {}, { timeout: 5000 });
for (const [user, result] of statuses) console.log(user.name, result);
```

For existing reach macros, the native service also accepts `executeAsGM(action, token, target, maxDistance?, useGrid?)` for the four reach actions only. It converts document arguments to IDs before sending. Use the payload form when passing options.

### Register an integration action

Install the same registration on every participating client. The receiver calls `handler(payload, { user })` with the sender resolved from Foundry's query context. By default only a GM may call a custom action. An optional `authorize(user, payload)` policy must return or resolve to exactly `true`.

```js
Hooks.once("arms-reach.ready", ({ socket }) => {
    socket.register("myModuleSceneName", () => canvas.scene?.name ?? null, {
        authorize: (user) => user.active,
    });
});
```

Call `await api.socket.executeAsGM("myModuleSceneName")` from a macro after registration. Action names start with a letter and contain only letters, digits, hyphens and underscores. Choose a unique name and leave the `compat-` and `compat_` prefixes to the adapter. `ownsRegistration(action, handler)` checks ownership. `unregister(action)` removes the service's tracked registration and preserves a replacement owned by another integration. Arms Reach manages the shared service's activation and disposal.

### Compatibility adapter

`api.socket.compat` provides a cached socketlib-style interface over the same native transport. For custom actions, call `compat.register(name, handler, { authorize })` on every client. The receiver takes positional arguments. A regular function can read the sender ID from `this.socketdata.userId`. Authorization receives `(user, ...args)` and defaults to GM callers. Supply JSON arguments, including token and target IDs for reach queries.

- `await compat.executeAsGM(nameOrHandler, ...args)` and `await compat.executeAsUser(nameOrHandler, userId, ...args)` return the handler's value, including `undefined`. A GM using the adapter's `executeAsGM` runs the query on their own client.
- `executeForUsers(nameOrHandler, userIds, ...args)`, `executeForEveryone`, `executeForOthers`, `executeForAllGMs` and `executeForOtherGMs` start broadcasts. Awaiting these calls yields `undefined` after dispatch. The adapter reports later recipient failures separately. Use the native multi-user methods when the results matter.
- A function reference must be the same handler registered on that client. Built-in actions can be called by name, for example `await api.socket.compat.executeAsGM("getStatus")`. For reach actions use `(tokenId, target, maxDistance?, useGrid?)` and keep both clients on the same scene. For `callHook` use `(hookName, ...hookArgs)`.
- `compat.unregister(name)` removes a proxy-owned registration. The proxy also exposes `active` and `provider`. Its `dispose()` clears its registrations, including shared built-ins, so integrations should unregister only their own names.
