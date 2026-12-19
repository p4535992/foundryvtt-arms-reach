# Arms Reach API and sockets

Use the local API to decide whether a token can reach something on the viewed scene. A socket query asks another Foundry client to evaluate an action. Use the returned boolean to decide whether to open a sheet, toggle a door or run another interaction. Foundry still enforces the user's permissions when a macro opens a sheet or updates a document.

Other modules should start with the [unified reach queries](#unified-reach-queries): `api.canReach`, `api.checkReach` and `api.findTarget`. The `isReachable*` methods remain available for compatibility.

- [Get the API](#get-the-api) and [use its types in an editor](#type-information-for-macros)
- [Module status and settings](#module-status-and-settings)
- [Unified reach queries](#unified-reach-queries) for other modules
- [Local distance checks](#local-distance-checks), [universal measurements](#universal-measurements) and [asynchronous positional methods](#asynchronous-positional-methods)
- [Native socket queries](#native-socket-queries) and [built-in actions](#built-in-actions)
- [Register an integration action](#register-an-integration-action), [compatibility adapter](#compatibility-adapter), [service lifecycle](#service-lifecycle) and [internal helpers](#internal-helpers)

## Get the API

In a Foundry script macro, start with this block. It provides the three names used in the examples below. Run one example at a time after the block.

```js
const installed = game.modules.get("arms-reach");
if (!installed?.active) return ui.notifications.warn("Enable Arms Reach in this world.");
const api = await installed.api.whenReady;
const socket = api.socket;
const compat = socket.compat;
```

For examples that use `source` and `target`, control one token and target a second visible token, then add these lines. Use a scene with both tokens for remote reach examples and have the receiving client view the same scene. Tag examples use a target tagged `lever` with the optional Tagger integration.

```js
const [source] = canvas.tokens.controlled;
const [target] = game.user.targets;
if (!source || !target) return ui.notifications.warn("Control one token and target a second token.");
```

Arms Reach installs the API during `init`. Its `whenReady` property is a promise that resolves to the same API instance or rejects with the startup error. Integration modules that load before the world is ready can subscribe to the hook once per client. After the hook has fired, use `whenReady` directly.

```js
Hooks.once("arms-reach.ready", (api) => console.log(api.title, api.version, api.socket.provider));
```

## Type information for macros

From a development checkout, run `npm ci` and `npm run types`. This writes declarations to `.generated/types/`. In a macro source file at the root of that checkout, give the editor the following type-only reference.

```js
/** @type {typeof import("./.generated/types/src/scripts/api.js").moduleApi} */
const armsReach = game.modules.get("arms-reach").api;
const status = (await armsReach.whenReady).getStatus();
console.log(status.version);
```

Run `npm run docs` to generate the searchable TypeDoc reference at `.generated/reference/index.html`. The [build guide](https://github.com/p4535992/foundryvtt-arms-reach/blob/main/build/README.md#javascript-types-and-developer-reference) describes declaration checks.

## Module status and settings

These are properties on `api`. Read them without parentheses.

| Property                   | Value                                                                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `id`, `title`, `version`   | Strings identifying the installed module.                                                                                    |
| `ready`, `status`, `error` | Readiness boolean, lifecycle state (`"initializing"`, `"ready"`, `"failed"`), and the startup `Error` or `null`.             |
| `whenReady`                | Promise for the initialized API.                                                                                             |
| `socket`                   | Shared native query service. After readiness, the same service is also available on `game.modules.get("arms-reach").socket`. |

### `api.getStatus`

**Signature** · `api.getStatus()`

Read a snapshot of this client’s module state.

**Arguments** · None.

**Returns** · An object containing string fields `id`, `title`, `version`, and `status`, boolean fields `ready` and `socketActive`, and `socketProvider` (`"foundry"` while active, otherwise `null`).

```js
const { version, ready, socketActive } = api.getStatus();
console.log(version, ready, socketActive);
```

### `api.open`

**Signature** · `api.open()`

Open the Arms Reach settings application on this client. Concurrent calls share a pending render.

**Arguments** · None.

**Returns** · `Promise<Application>` resolving to the rendered window. Startup or rendering failures reject the promise.

```js
const settingsWindow = await api.open();
console.log(settingsWindow.rendered);
```

### `api.openSettings`

**Signature** · `api.openSettings()`

Named settings shortcut that calls `open()` and opens the same application.

**Arguments** · None.

**Returns** · `Promise<Application>` resolving to the rendered settings window.

```js
const settingsWindow = await api.openSettings();
console.log(settingsWindow.id);
```

## Unified reach queries

These three methods are the recommended entry point for other modules. They accept an options object, resolve lookup descriptors, stay silent unless notifications are requested and apply the same rules as the interactive integrations. The older `isReachable*` methods remain available for compatibility.

### `api.canReach`

**Signature** · `api.canReach(source, target, options = {})`

Return whether `source` can reach `target` on the viewed scene.

| Argument  | Type and meaning                                                                                                               |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `source`  | Rendered token, token document or token ID. `null` uses the configured selection and owned-token fallback.                     |
| `target`  | Rendered placeable, embedded document, door control, lookup string (ID or name) or descriptor `{ id }`, `{ name }`, `{ tag }`. |
| `options` | Optional object described in [query options](#query-options).                                                                  |

**Returns** · Synchronous `boolean`. Unresolved targets, foreign scenes and disabled integrations give `false`.

```js
if (api.canReach(source, { name: "Lever" }, { maxDistance: 10 })) await target.actor?.sheet.render({ force: true });
```

### `api.checkReach`

**Signature** · `api.checkReach(source, target, options = {})`

Evaluate the same query and return the decision with its reason and measured separation.

**Returns** · An object with these fields.

| Field         | Value                                                                                                                                                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `reachable`   | Boolean decision.                                                                                                                                                                                                                            |
| `mode`        | `"rules"` or `"geometry"`.                                                                                                                                                                                                                   |
| `reason`      | `"reachable"`, `"gm-bypass"`, `"out-of-range"`, `"elevation"`, `"no-token"`, `"multiple-selected"`, `"target-not-found"`, `"source-not-found"`, `"scene-mismatch"`, `"unsupported-target"`, `"tagging-unavailable"` or `"canvas-not-ready"`. |
| `distance`    | Measured separation in scene units, or in grid intervals when `useGrid` is true. Omitted when no measurement ran.                                                                                                                            |
| `maxDistance` | Effective range applied by the evaluation. Omitted for GM bypass and unresolved selections.                                                                                                                                                  |
| `useGrid`     | Whether grid intervals were measured.                                                                                                                                                                                                        |
| `targetType`  | Document type of the resolved target, such as `"Token"` or `"Wall"`.                                                                                                                                                                         |
| `tokenId`     | Embedded ID of the resolved source token.                                                                                                                                                                                                    |

```js
const result = api.checkReach(source, { tag: "lever" });
if (!result.reachable) console.log(result.reason, result.distance, result.maxDistance);
```

### `api.findTarget`

**Signature** · `api.findTarget(query, options = {})`

Resolve a lookup string or descriptor to the embedded document and rendered object used by the reach rules.

| Argument  | Type and meaning                                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `query`   | Lookup string (ID, name, label, text or journal entry ID), descriptor `{ id }`, `{ name }`, `{ tag }`, or an existing object. |
| `options` | Optional object. `scene` selects the scene whose embedded documents are searched; defaults to the viewed scene.               |

**Returns** · `{ document, placeable, type }`, or `undefined` when the target cannot be resolved.

```js
const lever = api.findTarget({ tag: "lever" });
console.log(lever?.type, lever?.placeable?.id);
```

### Query options

| Option        | Type and meaning                                                                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `maxDistance` | Optional number, default `0`. A positive value overrides the configured range; a positive per-target flag still takes precedence in `"rules"` mode.        |
| `useGrid`     | Optional boolean, default `false`. Measure grid intervals instead of scene units.                                                                          |
| `userId`      | Optional string, default current user. Foundry user whose selection and GM rules apply in `"rules"` mode.                                                  |
| `mode`        | Optional string, default `"rules"`. `"rules"` applies the target rules and world settings; `"geometry"` measures raw geometry like `isReachableUniversal`. |
| `notify`      | Optional boolean, default `false`. Set to `true` to show the interactive failure message.                                                                  |
| `silent`      | Optional boolean, default `true`. Set to `false` to show the interactive failure message.                                                                  |

## Local distance checks

These four methods apply the target type's rules. Supported types are token, map note, ambient light, ambient sound, drawing, tile, wall and stairway. A wall with a rendered door control uses the door rules. The target must belong to the viewed scene and be available on its canvas layer. Macros can call these methods independently of the automatic click-integration toggles.

A positive per-target `flags.arms-reach.range` takes precedence. Without that flag, a positive `maxDistance` argument applies. When neither supplies a positive value, the method uses the world's range for that target type. Selection, GM exemptions and enabled elevation rules also apply. A GM normally bypasses distance limits. To exercise a GM range check, enable the GM check for that target type and control exactly one token.

With `useGrid = false`, distance is in scene units. With `true`, the count is `Math.floor(distanceInSceneUnits / scene.grid.distance) + 1`. On a five-foot grid, touching edges count as one and a five-foot gap counts as two. Wall geometry uses its line segment and tiles use the scene-aligned bounds of their anchored shape.

### `api.canReachToken`

Use `api.canReachToken(source, target, maxDistance = 0, useGrid = false)` to preview a token interaction in a picker or overlay. Pass two rendered tokens on the viewed scene. The result uses the same range, elevation, selection and GM rules as `isReachable` for tokens. Repeated calls return a boolean without posting interaction warnings. `api.canReach` accepts the same query for every supported target type.

### `api.isReachable`

**Signature** · `api.isReachable(token, placeableObject, maxDistance = 0, useGrid = false, userId = undefined)`

Evaluate the target directly.

| Argument          | Type and meaning                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`           | Rendered source Token on the canvas.                                                                                 |
| `placeableObject` | Rendered target, embedded scene document or door control.                                                            |
| `maxDistance`     | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`         | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`          | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · Synchronous `boolean`. An unavailable target or failed reach check gives `false`.

```js
if (api.isReachable(source, target)) await target.actor?.sheet.render({ force: true });
```

### `api.isReachableById`

**Signature** · `api.isReachableById(token, placeableObjectId, maxDistance = 0, useGrid = false, userId = undefined)`

Look up a target by its embedded ID.

| Argument            | Type and meaning                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`             | Rendered source Token on the canvas.                                                                                 |
| `placeableObjectId` | String. Exact embedded document ID on the viewed scene.                                                              |
| `maxDistance`       | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`           | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`            | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · Synchronous `boolean`. An unavailable target or failed reach check gives `false`.

```js
const wall = canvas.scene.walls.find((document) => !document.door);
if (wall) console.log(api.isReachableById(source, wall.id));
```

### `api.isReachableByIdOrName`

**Signature** · `api.isReachableByIdOrName(token, placeableObjectIdOrName, maxDistance = 0, useGrid = false, userId = undefined)`

Search those fields in order, case-insensitively, and use the first match.

| Argument                  | Type and meaning                                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`                   | Rendered source Token on the canvas.                                                                                 |
| `placeableObjectIdOrName` | String. ID, name, label, text or journal entry ID.                                                                   |
| `maxDistance`             | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`                 | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`                  | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · Synchronous `boolean`. An unavailable target or failed reach check gives `false`.

```js
console.log(api.isReachableByIdOrName(source, target.name, 10, false, game.user.id));
```

### `api.isReachableByTag`

**Signature** · `api.isReachableByTag(token, tag, maxDistance = 0, useGrid = false, userId = undefined)`

Look up the first case-insensitive match from Tagger.

| Argument      | Type and meaning                                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`       | Rendered source Token on the canvas.                                                                                 |
| `tag`         | String. Tag assigned to a target by Tagger.                                                                          |
| `maxDistance` | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`     | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`      | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · Synchronous `boolean`. A missing tag, disabled Tagger integration or failed reach check gives `false`.

```js
console.log(api.isReachableByTag(source, "lever", 2, true));
```

## Universal measurements

Use these methods for geometric reach between two objects, including ordinary walls and measured templates. They measure the closest points, include vertical distance when available, and honor the optional elevation check. The supplied range applies directly, regardless of type-specific range flags, world limits or GM exemptions. A zero range in scene units requires a measured separation of zero, including any vertical separation.

Foundry 14 exposes legacy measured templates through compatibility documents for Regions. The universal API compares position and dimensions. Checking membership in a drawn spell area is a separate operation.

### `api.isReachableUniversal`

**Signature** · `api.isReachableUniversal(placeableObjectSource, placeableObjectTarget, maxDistance = 0, useGrid = false, userId = undefined)`

Evaluate the target directly. Compare its distance to the source against the supplied maximum.

| Argument                | Type and meaning                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `placeableObjectSource` | Source placeable, embedded document or door control. A token is optional.                                     |
| `placeableObjectTarget` | Rendered target, embedded scene document or door control.                                                     |
| `maxDistance`           | Optional number, default `0`. Maximum measured separation, inclusive. Supply a positive value to allow a gap. |
| `useGrid`               | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.              |
| `userId`                | Optional string, default `undefined`. Accepted for compatibility and ignored by universal checks.             |

**Returns** · Synchronous `boolean`. An unresolved target, failed elevation check or distance above the maximum gives `false`.

```js
const wall = canvas.scene.walls.contents[0];
if (wall) console.log(api.isReachableUniversal(source.document, wall, 10));
```

### `api.isReachableByIdUniversal`

**Signature** · `api.isReachableByIdUniversal(placeableObjectSource, placeableObjectId, maxDistance = 0, useGrid = false, userId = undefined)`

Look up a target by its embedded ID. Compare its distance to the source against the supplied maximum.

| Argument                | Type and meaning                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `placeableObjectSource` | Source placeable, embedded document or door control. A token is optional.                                     |
| `placeableObjectId`     | String. Exact embedded document ID on the viewed scene.                                                       |
| `maxDistance`           | Optional number, default `0`. Maximum measured separation, inclusive. Supply a positive value to allow a gap. |
| `useGrid`               | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.              |
| `userId`                | Optional string, default `undefined`. Accepted for compatibility and ignored by universal checks.             |

**Returns** · Synchronous `boolean`. An unresolved target, failed elevation check or distance above the maximum gives `false`.

```js
console.log(api.isReachableByIdUniversal(source.document, target.id, 2, true));
```

### `api.isReachableByIdOrNameUniversal`

**Signature** · `api.isReachableByIdOrNameUniversal(placeableObjectSource, placeableObjectIdOrName, maxDistance = 0, useGrid = false, userId = undefined)`

Search those fields in order, case-insensitively, and use the first match. Compare its distance to the source against the supplied maximum.

| Argument                  | Type and meaning                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `placeableObjectSource`   | Source placeable, embedded document or door control. A token is optional.                                     |
| `placeableObjectIdOrName` | String. ID, name, label, text or journal entry ID.                                                            |
| `maxDistance`             | Optional number, default `0`. Maximum measured separation, inclusive. Supply a positive value to allow a gap. |
| `useGrid`                 | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.              |
| `userId`                  | Optional string, default `undefined`. Accepted for compatibility and ignored by universal checks.             |

**Returns** · Synchronous `boolean`. An unresolved target, failed elevation check or distance above the maximum gives `false`.

```js
console.log(api.isReachableByIdOrNameUniversal(source, target.name, 15));
```

### `api.isReachableByTagUniversal`

**Signature** · `api.isReachableByTagUniversal(placeableObjectSource, tag, maxDistance = 0, useGrid = false, userId = undefined)`

Look up the first case-insensitive match from Tagger. Compare its distance to the source against the supplied maximum.

| Argument                | Type and meaning                                                                                              |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `placeableObjectSource` | Source placeable, embedded document or door control. A token is optional.                                     |
| `tag`                   | String. Tag assigned to a target by Tagger.                                                                   |
| `maxDistance`           | Optional number, default `0`. Maximum measured separation, inclusive. Supply a positive value to allow a gap. |
| `useGrid`               | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.              |
| `userId`                | Optional string, default `undefined`. Accepted for compatibility and ignored by universal checks.             |

**Returns** · Synchronous `boolean`. An unresolved target, failed elevation check or distance above the maximum gives `false`. The tag integration must be active.

```js
console.log(api.isReachableByTagUniversal(source, "lever", 5));
```

## Asynchronous positional methods

These four legacy methods wrap the corresponding local checks in a promise. Supply the individual arguments in the listed order. If a calling integration stores them in an array, spread the array with `...args`.

### `api.isReachableArr`

**Signature** · `api.isReachableArr(token, placeableObject, maxDistance = 0, useGrid = false, userId = undefined)`

Evaluate the target directly. Applies the same rules as `isReachable()`.

| Argument          | Type and meaning                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`           | Rendered source Token on the canvas.                                                                                 |
| `placeableObject` | Rendered target, embedded scene document or door control.                                                            |
| `maxDistance`     | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`         | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`          | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · `Promise<boolean>`. Await the resolved reach decision before using it as a condition.

```js
const args = [source, target, 5, false, game.user.id];
console.log(await api.isReachableArr(...args));
```

### `api.isReachableByIdArr`

**Signature** · `api.isReachableByIdArr(token, placeableObjectId, maxDistance = 0, useGrid = false, userId = undefined)`

Look up a target by its embedded ID. Applies the same rules as `isReachableById()`.

| Argument            | Type and meaning                                                                                                     |
| ------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`             | Rendered source Token on the canvas.                                                                                 |
| `placeableObjectId` | String. Exact embedded document ID on the viewed scene.                                                              |
| `maxDistance`       | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`           | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`            | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · `Promise<boolean>`. Await the resolved reach decision before using it as a condition.

```js
console.log(await api.isReachableByIdArr(source, target.id, 5));
```

### `api.isReachableByIdOrNameArr`

**Signature** · `api.isReachableByIdOrNameArr(token, placeableObjectIdOrName, maxDistance = 0, useGrid = false, userId = undefined)`

Search those fields in order, case-insensitively, and use the first match. Applies the same rules as `isReachableByIdOrName()`.

| Argument                  | Type and meaning                                                                                                     |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`                   | Rendered source Token on the canvas.                                                                                 |
| `placeableObjectIdOrName` | String. ID, name, label, text or journal entry ID.                                                                   |
| `maxDistance`             | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`                 | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`                  | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · `Promise<boolean>`. Await the resolved reach decision before using it as a condition.

```js
console.log(await api.isReachableByIdOrNameArr(source, target.name, 5));
```

### `api.isReachableByTagArr`

**Signature** · `api.isReachableByTagArr(token, tag, maxDistance = 0, useGrid = false, userId = undefined)`

Look up the first case-insensitive match from Tagger. Applies the same rules as `isReachableByTag()`.

| Argument      | Type and meaning                                                                                                     |
| ------------- | -------------------------------------------------------------------------------------------------------------------- |
| `token`       | Rendered source Token on the canvas.                                                                                 |
| `tag`         | String. Tag assigned to a target by Tagger.                                                                          |
| `maxDistance` | Optional number, default `0`. A positive value overrides the world range when the target has no positive range flag. |
| `useGrid`     | Optional boolean, default `false`. Use grid counts when true and scene distance units otherwise.                     |
| `userId`      | Optional string, default current user. Foundry user ID whose selection and GM rules apply.                           |

**Returns** · `Promise<boolean>`. Await the resolved reach decision before using it as a condition.

```js
console.log(await api.isReachableByTagArr(source, "lever", 5));
```

## Native socket queries

`socket.active` reports whether the service is running. `socket.provider` is `"foundry"`. On the wire, Foundry prefixes the action with `arms-reach.`. Pass the short name to the API.

The sender must be an active user with Foundry's `QUERY_USER` permission, even for a self-query. The same action must be registered on the caller and each receiving client. The receiver authorizes the sender that Foundry identified. Routing to a GM does not grant the sender GM authority.

Payloads are plain JSON objects or arrays. Use document IDs or UUID strings as required by the action. Nested values and handler results must be JSON values, with finite numbers and no cycles. The native API rejects `undefined` results. A timeout ends the caller's wait. A running handler can still finish.

For multi-user calls the result is a `Map` keyed by Foundry **User objects**. Each value is either `{ status: "fulfilled", value }` or `{ status: "rejected", reason }`. Invalid input or an unavailable transport can reject the overall promise before a map is returned.

### `socket.executeAsGM`

**Signature** · `socket.executeAsGM(action, payload = {}, options = {})`

Send to the primary active GM. The promise rejects if no active primary GM is available.

| Argument  | Type and meaning                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Short registered action name, such as `"getStatus"` or `"isReachableById"`.                                                                     |
| `payload` | Optional JSON object or array, default `{}`. Supply the fields required by the chosen action.                                                           |
| `options` | Optional object, default `{}`. Its `timeout` is a positive finite number in milliseconds, at most `2147483647`. The shared service defaults to `10000`. |

**Returns** · A promise for the action result, such as a status object or a reach boolean.

```js
const gmStatus = await socket.executeAsGM("getStatus", {}, { timeout: 5000 });
console.log(gmStatus.version);
```

**Positional reach overload** · `socket.executeAsGM(action, token, target, maxDistance = 0, useGrid = false)` also returns a `Promise<boolean>`. The four reach actions accept this form. `token` is a rendered token, token document or token ID. For an ID-based check, `target` is a placeable, document or ID. For name or tag lookup, pass the lookup string. `maxDistance` is a number and `useGrid` is a boolean. The adapter converts objects to IDs and includes the source scene. To specify a timeout, use the payload form.

```js
console.log(await socket.executeAsGM("isReachableById", source, target.document, 5, false));
```

### `socket.executeAsUser`

**Signature** · `socket.executeAsUser(action, userId, payload = {}, options = {})`

Send to one active user. An unknown or inactive ID rejects the call.

| Argument  | Type and meaning                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Short registered action name, such as `"getStatus"` or `"isReachableById"`.                                                                     |
| `userId`  | String. ID of one active Foundry User, including the caller if desired.                                                                                 |
| `payload` | Optional JSON object or array, default `{}`. Supply the fields required by the chosen action.                                                           |
| `options` | Optional object, default `{}`. Its `timeout` is a positive finite number in milliseconds, at most `2147483647`. The shared service defaults to `10000`. |

**Returns** · A promise for that receiver’s action result.

```js
const ownStatus = await socket.executeAsUser("getStatus", game.user.id);
console.log(ownStatus.ready);
```

### `socket.executeForUsers`

**Signature** · `socket.executeForUsers(action, userIds, payload = {}, options = {})`

Query a chosen group. An empty iterable resolves to an empty map.

| Argument  | Type and meaning                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Short registered action name, such as `"getStatus"` or `"isReachableById"`.                                                                     |
| `userIds` | Iterable of active user ID strings, e.g. an array or Set. Duplicates are queried once. An invalid or inactive ID rejects the entire selection.          |
| `payload` | Optional JSON object or array, default `{}`. Supply the fields required by the chosen action.                                                           |
| `options` | Optional object, default `{}`. Its `timeout` is a positive finite number in milliseconds, at most `2147483647`. The shared service defaults to `10000`. |

**Returns** · A promise resolving to the per-user settled-results map described above.

```js
const ids = game.users.filter((user) => user.active && user.isGM).map((user) => user.id);
const results = await socket.executeForUsers("getStatus", ids);
for (const [user, outcome] of results) console.log(user.name, outcome);
```

### `socket.executeForEveryone`

**Signature** · `socket.executeForEveryone(action, payload = {}, options = {})`

Query every active client, including the caller.

| Argument  | Type and meaning                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Short registered action name, such as `"getStatus"` or `"isReachableById"`.                                                                     |
| `payload` | Optional JSON object or array, default `{}`. Supply the fields required by the chosen action.                                                           |
| `options` | Optional object, default `{}`. Its `timeout` is a positive finite number in milliseconds, at most `2147483647`. The shared service defaults to `10000`. |

**Returns** · A promise resolving to the per-user settled-results map described above.

```js
const results = await socket.executeForEveryone("getStatus");
for (const [user, outcome] of results) {
    if (outcome.status === "fulfilled") console.log(user.name, outcome.value.version);
}
```

### `socket.executeForOthers`

**Signature** · `socket.executeForOthers(action, payload = {}, options = {})`

Query every active client except the caller. A world with only the caller online yields an empty map.

| Argument  | Type and meaning                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Short registered action name, such as `"getStatus"` or `"isReachableById"`.                                                                     |
| `payload` | Optional JSON object or array, default `{}`. Supply the fields required by the chosen action.                                                           |
| `options` | Optional object, default `{}`. Its `timeout` is a positive finite number in milliseconds, at most `2147483647`. The shared service defaults to `10000`. |

**Returns** · A promise resolving to the per-user settled-results map described above.

```js
const results = await socket.executeForOthers("getStatus", {}, { timeout: 5000 });
console.log([...results.keys()].map((user) => user.name));
```

## Built-in actions

These action names can be passed to any native query method above. For remote reach, the receiver evaluates its own viewed scene using the authenticated sender's reach rules. The receiving client needs the source token, target and applicable integration. All four reach actions and `getStatus` allow active senders with query permission. `callHook` additionally requires a GM sender.

| Reach payload field | Meaning                                                                                                                                               |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tokenId`           | Required string. Embedded ID of the source token on the receiver's canvas.                                                                            |
| `target`            | Required string. Interpretation depends on the action below.                                                                                          |
| `sceneId`           | Optional string or `null`. A supplied ID must match the receiver's viewed scene. Omit it or use `null` to use whatever scene the receiver is viewing. |
| `maxDistance`       | Optional finite number, default `0`. Same range precedence as a local type-specific check.                                                            |
| `useGrid`           | Optional boolean, default `false`. Choose scene units or grid counts.                                                                                 |

A reach query returns `false` for a mismatched scene, missing token or target, or invalid distance or grid options that reach the handler. An unauthorized query or a payload rejected by the transport rejects the promise. Universal measurements run locally.

### `getStatus (action)`

**Signature** · `"getStatus", {}`

Ask the receiving client for its module status.

| Argument  | Type and meaning                                            |
| --------- | ----------------------------------------------------------- |
| `payload` | Optional empty JSON object. The handler takes no arguments. |

**Returns** · The same status object as the receiver’s `api.getStatus()`.

```js
console.log((await socket.executeAsGM("getStatus")).socketProvider);
```

### `isReachable (action)`

**Signature** · `"isReachable", { tokenId, target, sceneId?, maxDistance?, useGrid? }`

Evaluate a remote type-specific reach check.

| Argument  | Type and meaning                                                                                                                                                              |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `payload` | JSON object containing the [reach fields above](#built-in-actions). For this action, `target` is the target embedded document ID. Strings are resolved by ID on the receiver. |

**Returns** · A boolean reach decision from the recipient. The example awaits the primary GM’s decision.

```js
const reachable = await socket.executeAsGM("isReachable", {
    sceneId: canvas.scene.id,
    tokenId: source.id,
    target: target.id,
    maxDistance: 5,
});
console.log(reachable);
```

### `isReachableById (action)`

**Signature** · `"isReachableById", { tokenId, target, sceneId?, maxDistance?, useGrid? }`

Evaluate a remote type-specific reach check.

| Argument  | Type and meaning                                                                                                                 |
| --------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `payload` | JSON object containing the [reach fields above](#built-in-actions). For this action, `target` is the exact embedded document ID. |

**Returns** · A boolean reach decision from the recipient. The example awaits the primary GM’s decision.

```js
const reachable = await socket.executeAsGM("isReachableById", {
    sceneId: canvas.scene.id,
    tokenId: source.id,
    target: target.id,
    maxDistance: 5,
});
console.log(reachable);
```

### `isReachableByIdOrName (action)`

**Signature** · `"isReachableByIdOrName", { tokenId, target, sceneId?, maxDistance?, useGrid? }`

Evaluate a remote type-specific reach check.

| Argument  | Type and meaning                                                                                                                               |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `payload` | JSON object containing the [reach fields above](#built-in-actions). For this action, `target` is an ID, name, label, text or journal entry ID. |

**Returns** · A boolean reach decision from the recipient. The example awaits the primary GM’s decision.

```js
const reachable = await socket.executeAsGM("isReachableByIdOrName", {
    sceneId: canvas.scene.id,
    tokenId: source.id,
    target: target.name,
    maxDistance: 5,
});
console.log(reachable);
```

### `isReachableByTag (action)`

**Signature** · `"isReachableByTag", { tokenId, target, sceneId?, maxDistance?, useGrid? }`

Evaluate a remote type-specific reach check.

| Argument  | Type and meaning                                                                                                                                                     |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `payload` | JSON object containing the [reach fields above](#built-in-actions). For this action, `target` is the tag to search for on the receiver, where Tagger must be active. |

**Returns** · A boolean reach decision from the recipient. The example awaits the primary GM’s decision.

```js
const reachable = await socket.executeAsGM("isReachableByTag", {
    sceneId: canvas.scene.id,
    tokenId: source.id,
    target: "lever",
    maxDistance: 5,
});
console.log(reachable);
```

### `callHook (action)`

**Signature** · `"callHook", { hook, args = [] }`

GM senders can dispatch a named Foundry hook on a recipient. Each top-level string argument is looked up as a UUID and replaced with the document if it resolves. Other arguments and unresolved strings pass through.

| Argument | Type and meaning                                                                         |
| -------- | ---------------------------------------------------------------------------------------- |
| `hook`   | Required nonempty string. Name of the hook to call.                                      |
| `args`   | Optional JSON array, default `[]`. Positional arguments passed to listeners of the hook. |

**Returns** · The JSON-compatible return of `Hooks.callAll`, or `true` if it is nullish.

```js
// Run as a GM. The listener and the query both target this client.
Hooks.once("reachGuideInspect", (document) => console.log(document.name));
await socket.executeAsUser("callHook", game.user.id, { hook: "reachGuideInspect", args: [source.document.uuid] });
```

## Register an integration action

For a persistent integration, use the same registration code on every participating client, for example in an `arms-reach.ready` listener. Prefix a custom action with your module's name to avoid collisions. Leave the `compat-` and `compat_` prefixes to the adapter. The examples below use short-lived actions on the current client.

### `socket.register`

**Signature** · `socket.register(action, handler, options = {})`

Install a receiver on this client. Re-registering the same name, handler and policy references is idempotent while the service owns the registration. A conflicting name or replacement throws.

| Argument  | Type and meaning                                                                                                                                         |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Unique short action name beginning with a letter, followed by letters, digits, underscores or hyphens.                                           |
| `handler` | Function `(payload, { user }) => result`. The user is the sender resolved by Foundry. Return a JSON value or a promise for one, e.g. `null` for no data. |
| `options` | Optional object. `authorize(user, payload)` must return or resolve to exactly `true`. Default allows GM senders.                                         |

**Returns** · The native socket service itself, synchronously.

```js
const describeScene = (_payload, { user }) => ({ scene: canvas.scene?.name ?? null, requestedBy: user.id });
socket.register("reachGuideDescribeScene", describeScene, { authorize: (user) => user.active });
try {
    console.log(await socket.executeAsUser("reachGuideDescribeScene", game.user.id));
} finally {
    socket.unregister("reachGuideDescribeScene");
}
```

### `socket.ownsRegistration`

**Signature** · `socket.ownsRegistration(action, handler)`

Check both the original handler reference and the current Foundry registry entry.

| Argument  | Type and meaning                                                                                               |
| --------- | -------------------------------------------------------------------------------------------------------------- |
| `action`  | String. Unique short action name beginning with a letter, followed by letters, digits, underscores or hyphens. |
| `handler` | The exact function object originally supplied to `register`.                                                   |

**Returns** · A boolean. It is false if the name is unknown, the function differs or another registration replaced the receiver.

```js
const readSceneId = () => canvas.scene?.id ?? null;
socket.register("reachGuideReadScene", readSceneId);
try {
    console.log(socket.ownsRegistration("reachGuideReadScene", readSceneId));
} finally {
    socket.unregister("reachGuideReadScene");
}
```

### `socket.unregister`

**Signature** · `socket.unregister(action)`

Forget one locally tracked action. The service deletes the Foundry receiver only if it still owns it.

| Argument | Type and meaning                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------- |
| `action` | String. Unique short action name beginning with a letter, followed by letters, digits, underscores or hyphens. |

**Returns** · A boolean. True means the service had a tracked record and removed it, even if a replacement receiver was preserved. An unknown action yields false.

```js
socket.register("reachGuideTemporary", () => null);
console.log(socket.unregister("reachGuideTemporary")); // true
console.log(socket.unregister("reachGuideTemporary")); // false
```

## Compatibility adapter

`compat` is the cached `socket.compat` adapter. Its `active` and `provider` properties reflect the native transport. Each call accepts a locally registered action name or the exact handler function registered on that client.

Built-in positional actions accept `"getStatus"` with no arguments, any of the four reach names with `(tokenId, targetString, maxDistance = 0, useGrid = false)`, or `"callHook"` with `(hookName, ...hookArgs)` for a GM sender. Send reach IDs as strings and keep both clients on the same scene. The proxy packages each argument as JSON. It uses the service's timeout.

The two `executeAs…` methods wait for one handler's result and propagate its errors. The five `executeFor…` methods start a broadcast and resolve to `undefined` after dispatch. The adapter reports later dispatch or recipient failures to its error reporter (the module logger by default). For a per-user results map, use the [native multi-user methods](#native-socket-queries).

**Setup for the five broadcast examples**

Register this handler once on each participating client after the API is ready. Run the five broadcast examples as a GM. Each recipient prints its own scene name in its browser console, so you can see which clients received the call. At the end, run `compat.unregister("reachGuideReport")` on those clients.

```js
compat.register("reachGuideReport", function (label) {
    console.info(label, canvas.scene?.name, this.socketdata.userId);
});
```

### `compat.register`

**Signature** · `compat.register(name, handler, options = {})`

Register a positional handler locally. Install it on every participating client for remote use. Native registrations and compatibility registrations have distinct names on the wire.

| Argument  | Type and meaning                                                                                                                                                                  |
| --------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | Nonempty string identifying the action on the compatibility adapter.                                                                                                              |
| `handler` | Regular or async function `(...args) => value`. A regular function can read `this.socketdata.userId`, the authenticated sender ID. The result can be a JSON value or `undefined`. |
| `options` | Optional object. `authorize(user, ...args)` must return or resolve to exactly `true`. The default permits GM senders.                                                             |

**Returns** · `undefined` synchronously. A conflicting registration throws.

```js
function describe(label) {
    return { label, sender: this.socketdata.userId };
}
compat.register("reachGuideDescribe", describe, { authorize: (user) => user.active });
try {
    console.log(await compat.executeAsUser(describe, game.user.id, "inspection"));
} finally {
    compat.unregister("reachGuideDescribe");
}
```

### `compat.unregister`

**Signature** · `compat.unregister(name)`

Remove a local adapter registration and its native receiver if the adapter still owns it.

| Argument | Type and meaning                                                     |
| -------- | -------------------------------------------------------------------- |
| `name`   | Nonempty string identifying the action on the compatibility adapter. |

**Returns** · A boolean. True means an owned registration was removed. False means it was absent or the receiver had already been replaced.

```js
compat.register("reachGuideTemporary", () => null);
console.log(compat.unregister("reachGuideTemporary")); // true
```

### `compat.executeAsGM`

**Signature** · `compat.executeAsGM(nameOrHandler, ...args)`

For a GM caller, run the query on that same GM client. For a player caller, route to the primary active GM.

| Argument        | Type and meaning                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.      |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately. |

**Returns** · A promise for the handler’s JSON result or `undefined`.

```js
const allowed = await compat.executeAsGM("isReachableById", source.id, target.id, 5, false);
console.log(allowed);
```

### `compat.executeAsUser`

**Signature** · `compat.executeAsUser(nameOrHandler, userId, ...args)`

Query one active user, including the caller.

| Argument        | Type and meaning                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.      |
| `userId`        | String. ID of one active Foundry User, including the caller if desired.           |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately. |

**Returns** · A promise for the handler’s JSON result or `undefined`.

```js
const status = await compat.executeAsUser("getStatus", game.user.id);
console.log(status.ready);
```

### `compat.executeForUsers`

**Signature** · `compat.executeForUsers(nameOrHandler, userIds, ...args)`

Dispatch to a selected set of active users.

| Argument        | Type and meaning                                                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.                                             |
| `userIds`       | Array of user ID strings. The adapter deduplicates entries and skips unknown or inactive recipients. A non-array throws. |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately.                                        |

**Returns** · `Promise<void>`. Awaiting it gives `undefined` after dispatch. Recipient outcomes are reported asynchronously.

```js
const ids = game.users.filter((user) => user.active && !user.isGM).map((user) => user.id);
await compat.executeForUsers("reachGuideReport", ids, "Player scene check");
```

### `compat.executeForEveryone`

**Signature** · `compat.executeForEveryone(nameOrHandler, ...args)`

Dispatch to all active users, including the caller.

| Argument        | Type and meaning                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.      |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately. |

**Returns** · `Promise<void>`. Awaiting it gives `undefined` after dispatch. Recipient outcomes are reported asynchronously.

```js
await compat.executeForEveryone("reachGuideReport", "World scene check");
```

### `compat.executeForOthers`

**Signature** · `compat.executeForOthers(nameOrHandler, ...args)`

Dispatch to all active users except the caller.

| Argument        | Type and meaning                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.      |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately. |

**Returns** · `Promise<void>`. Awaiting it gives `undefined` after dispatch. Recipient outcomes are reported asynchronously.

```js
await compat.executeForOthers("reachGuideReport", "Other clients");
```

### `compat.executeForAllGMs`

**Signature** · `compat.executeForAllGMs(nameOrHandler, ...args)`

Dispatch to all active GMs, including the caller if the caller is a GM.

| Argument        | Type and meaning                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.      |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately. |

**Returns** · `Promise<void>`. Awaiting it gives `undefined` after dispatch. Recipient outcomes are reported asynchronously.

```js
await compat.executeForAllGMs("reachGuideReport", "GM scene check");
```

### `compat.executeForOtherGMs`

**Signature** · `compat.executeForOtherGMs(nameOrHandler, ...args)`

Dispatch to active GMs other than the caller. A player caller reaches every active GM.

| Argument        | Type and meaning                                                                  |
| --------------- | --------------------------------------------------------------------------------- |
| `nameOrHandler` | Registered action name (string) or the original registered handler function.      |
| `...args`       | Zero or more positional JSON values required by the action. Pass them separately. |

**Returns** · `Promise<void>`. Awaiting it gives `undefined` after dispatch. Recipient outcomes are reported asynchronously.

```js
await compat.executeForOtherGMs("reachGuideReport", "Other GM scenes");
```

## Service lifecycle

Arms Reach manages startup and shutdown of its shared socket. These examples create a separate service instance with its own namespace. They can be used to explore lifecycle behavior without interrupting other macros. Each example starts with the `socket` variable from [Get the API](#get-the-api).

### `socket.activate`

**Signature** · `socket.activate()`

Enable query dispatch and receipt for this service. A newly constructed service starts inactive.

**Arguments** · None.

**Returns** · The same socket service, synchronously.

```js
const service = new socket.constructor({ moduleId: "reach-guide-example" });
service.activate();
console.log(service.active); // true
```

### `socket.deactivate`

**Signature** · `socket.deactivate()`

Suspend query dispatch and receipt. Registrations are retained and can be used again after activation.

**Arguments** · None.

**Returns** · The same socket service, synchronously.

```js
const service = new socket.constructor({ moduleId: "reach-guide-example" });
service.activate();
service.deactivate();
console.log(service.active); // false
```

### `socket.dispose`

**Signature** · `socket.dispose()`

Release the attached adapter registrations, deactivate the service and clear its tracked native registrations. A receiver replaced by another owner is preserved.

**Arguments** · None.

**Returns** · `undefined` synchronously.

```js
const service = new socket.constructor({ moduleId: "reach-guide-example" });
const probe = () => true;
service.register("probe", probe).activate();
service.dispose();
console.log(service.active, service.ownsRegistration("probe", probe)); // false, false
```

### `compat.dispose`

**Signature** · `compat.dispose()`

Clear registrations owned by this adapter. On the shared adapter this includes built-in positional actions. Integration teardown can use `compat.unregister(name)` to target its own action.

**Arguments** · None.

**Returns** · `undefined` synchronously. The underlying service keeps its activation state.

```js
const service = new socket.constructor({ moduleId: "reach-guide-example" });
const adapter = service.compat;
adapter.register("probe", () => true);
adapter.dispose();
console.log(adapter.unregister("probe")); // false
```

## Internal helpers

The installed API also exposes four underscore-prefixed methods. These are implementation details for maintainers. Startup examples below use a fresh instance, so they do not alter the running module.

### `api._getObjectsFromScene`

**Signature** · `api._getObjectsFromScene(scene)`

Collect the embedded tokens, lights, sounds, templates, tiles, walls, drawings, notes and stairways used in name and ID lookups.

| Argument | Type and meaning                                             |
| -------- | ------------------------------------------------------------ |
| `scene`  | Foundry Scene whose embedded collections should be searched. |

**Returns** · An array of embedded documents. Missing collections contribute no entries.

```js
const documents = api._getObjectsFromScene(canvas.scene);
console.log(documents.length);
```

### `api._retrieveFromIdOrName`

**Signature** · `api._retrieveFromIdOrName(placeables, idOrName)`

Match by ID, name, label, text and journal entry ID in that order. String comparisons ignore case.

| Argument     | Type and meaning                       |
| ------------ | -------------------------------------- |
| `placeables` | Array of embedded documents to search. |
| `idOrName`   | Nonempty lookup string.                |

**Returns** · First matching document or `undefined` if there is no match.

```js
const match = api._retrieveFromIdOrName([target.document], target.id);
console.log(match?.id);
```

### `api._markReady`

**Signature** · `api._markReady()`

Complete a fresh API instance’s initialization and resolve its readiness promise. Only the initializing state is changed.

**Arguments** · None.

**Returns** · `undefined` synchronously.

```js
const instance = new api.constructor();
instance._markReady();
console.log((await instance.whenReady).status); // ready
```

### `api._failInitialization`

**Signature** · `api._failInitialization(error)`

Record an initialization failure on a fresh instance. Its readiness promise rejects with the recorded error. Only the initializing state is changed.

| Argument | Type and meaning                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------- |
| `error`  | An Error or other value. Other values are converted to an Error using their string representation. |

**Returns** · `undefined` synchronously.

```js
const instance = new api.constructor();
instance._failInitialization(new Error("Example startup failure"));
await instance.whenReady.catch((error) => console.log(instance.status, error.message));
```
