# FoundryVTT Arms Reach

![Latest Release Download Count](https://img.shields.io/github/downloads/p4535992/foundryvtt-arms-reach/latest/module.zip?color=2b82fc&label=DOWNLOADS&style=for-the-badge)

[![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Farms-reach&colorB=006400&style=for-the-badge)](https://forge-vtt.com/bazaar#package=arms-reach)

![Minimum Foundry Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fp4535992%2Ffoundryvtt-arms-reach%2Fmain%2Fsrc%2Fmodule.json&label=Foundry%20Version&query=$.compatibility.minimum&colorB=orange&style=for-the-badge)

![Latest Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fp4535992%2Ffoundryvtt-arms-reach%2Fmain%2Fsrc%2Fmodule.json&label=Latest%20Release&prefix=v&query=$.version&colorB=red&style=for-the-badge)

[![Foundry Hub Endorsements](https://img.shields.io/endpoint?logoColor=white&url=https%3A%2F%2Fwww.foundryvtt-hub.com%2Fwp-json%2Fhubapi%2Fv1%2Fpackage%2Farms-reach%2Fshield%2Fendorsements&style=for-the-badge)](https://www.foundryvtt-hub.com/package/arms-reach/)

![GitHub all releases](https://img.shields.io/github/downloads/p4535992/foundryvtt-arms-reach/total?style=for-the-badge)

[![Translation status](https://weblate.foundryvtt-hub.com/widgets/arms-reach/-/287x66-black.png)](https://weblate.foundryvtt-hub.com/engage/arms-reach/)

Arms Reach checks how far a player’s token can reach when interacting with objects on the Foundry canvas. Doors work immediately after activation. A GM can turn on other object types, change their ranges and override the range of an individual object.

## Install and configure

1. In Foundry Setup, open **Add-on Modules → Install Module**. Search for **Arms Reach** or paste the [release manifest](https://github.com/p4535992/foundryvtt-arms-reach/releases/latest/download/module.json) into **Manifest URL**.
2. Launch the world, open **Manage Modules**, enable **Arms Reach** and reload.
3. In **Configure Settings → Arms Reach**, enable the interactions you want and choose their maximum distances. Reload clients after changing which integrations are active. Distances use the scene’s units, such as feet or metres.

This branch targets Foundry VTT 14. The installer uses the latest published release. A checkout of this branch can be built and linked to a local Foundry installation with the development tools below.

## Interactions and defaults

| Target            | Interaction checked                                                                                                                                                                                                     | Initially enabled        |      Default range |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -----------------: |
| Door              | Click its control to open or close it. Right-click uses Foundry’s lock or unlock action for GMs. The configurable **Open closest door** keybinding defaults to **E** and chooses the nearest visible door within range. | Yes                      |                0.5 |
| Stairway          | The optional Stairways module’s pre-teleport hook checks the departure point before moving a token.                                                                                                                     | No                       |                2.5 |
| Map note          | Double-click a note to open its journal. The integration also enables core note display when that setting is available.                                                                                                 | No                       |                2.5 |
| Token             | Double-click a target token to open its sheet, for example a loot actor. The source is the token controlled before the target was clicked.                                                                              | No                       |                  5 |
| Ambient light     | Right-click the light control. The optional light-switch integration also checks its switch.                                                                                                                            | No                       |                2.5 |
| Ambient sound     | Right-click the sound control.                                                                                                                                                                                          | No                       |                2.5 |
| Drawing           | Click the drawing on its canvas layer.                                                                                                                                                                                  | No                       |                  5 |
| Tile              | Click the tile on its canvas layer.                                                                                                                                                                                     | No                       |                  5 |
| Ordinary wall     | Macros can check the wall through the reach API. Doors have their own canvas control and settings.                                                                                                                      | Canvas click unavailable |                  0 |
| Measured template | Macros can use the universal distance API with an explicit range.                                                                                                                                                       | Canvas click unavailable | Supplied by caller |

Foundry and the game system determine which controls and sheets a player can use. A successful reach check forwards the original interaction. Foundry handles door permissions, pause, lock state and configured door sounds.

### Choose the source token

Select one token. With the owned-token fallback enabled (the default), a player with no selection uses their assigned character’s token on the scene or the first owned token available. Multiple selected player tokens cannot make a single-token reach check. The GM can require ownership of the source token, turn on reselection after interacting, and toggle failed-interaction notifications. A world setting controls the reach checks as a whole.

GMs bypass range checks by default. Each supported category has its own GM setting. To test a player’s limit as GM, enable the check for that category and control exactly one token. Deselecting all tokens restores the GM bypass. Foundry’s right-click door lock action remains available to the GM.

### Set a range on one object

Enable the placeable configuration setting under **Configure Settings → Arms Reach**, then open the object’s configuration. On a sheet with tabs, select **Arms Reach**. On a single-page sheet, look for the **Arms Reach** fieldset in the form body. Enter an **Interaction range** between 0 and 15 in increments of 0.5 and save the sheet. A positive value overrides the type’s default. A value of 0 restores that default. Turning off the sheet control hides the editor and preserves saved overrides.

For example, in a scene measured in feet, set one wall configured as a door to **10** and leave the world’s door range at **0.5**. Only that door gets the longer reach. Macros can read its numeric flag with `wall.document.getFlag("arms-reach", "range")`.

### Distance, elevation and optional integrations

- Reach uses the separation between object footprints in scene units. Touching edges have zero horizontal separation. Doors and walls use the nearest point of the wall segment, including on diagonal walls. A token’s facing direction does not change its footprint. Appearance scaling, movement costs and system-specific weapon reach are separate from this measurement.
- When both objects supply elevation, the distance calculation can include vertical separation. The optional elevation check also compares applicable height limits. Levels and Wall Height can supply additional ranges.
- With **Tagger** active, turn on the filter for the desired type and add the exact tag `armsreach` to the objects you want to check. Doors use the wall filter. Other objects of that type continue to use their normal canvas interaction. Named tag lookups in macros require Tagger.
- **libWrapper** is recommended when combining modules that wrap the same controls. Arms Reach includes a fallback. Remote queries use Foundry’s native transport.
- The module registers a per-client debug setting and a GM menu to reset its stored world settings. The reset asks for confirmation. English, German, French, Spanish, Brazilian Portuguese and Polish translations are included.

Earlier releases were used with Ambient Doors, Designer Door, Smart Doors, Door Color, Rideable and Lock & Key. Compatibility with a particular combination on Foundry 14 depends on the versions installed. A third-party trigger that opens a sheet or updates a document directly can bypass the canvas click. Macros implementing their own interaction can call the API below.

## Macro API

After Foundry is ready, use `game.modules.get("arms-reach").api`. For example, this checks a selected token against a door without opening it.

```js
const api = game.modules.get("arms-reach").api;
await api.whenReady;
const token = canvas.tokens.controlled[0];
const door = canvas.controls.doors.children.find((control) => control.visible);
if (token && door) console.log(api.isReachable(token, door, 10));
```

| Local methods                                                                                                     | Source and target                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isReachable`, `isReachableById`, `isReachableByIdOrName`, `isReachableByTag`                                     | Source token and a supported placeable or document, target object ID, name, or Tagger tag. These checks use the target type’s rules, GM settings and range overrides. |
| `isReachableUniversal`, `isReachableByIdUniversal`, `isReachableByIdOrNameUniversal`, `isReachableByTagUniversal` | Source placeable and target object, object ID, name or tag. Supply the desired maximum distance. These compare geometry without a type-specific range or GM bypass.   |

The argument order is `(source, target, maxDistance = 0, useGrid = false, userId)`. Type-specific checks fall back to their setting when the supplied range is zero. Universal checks with zero range require touching or overlapping footprints. With `useGrid`, the maximum counts grid intervals from the source, starting at one for touching objects. Name lookup is case-insensitive, prioritizes IDs and uses the first match. A tag lookup uses the first matched document. Use IDs when several objects share a label or tag.

### Remote queries and diagnostics

The native operations are `isReachable`, `isReachableById`, `isReachableByIdOrName`, `isReachableByTag`, `getStatus` and the GM-authorized `callHook`. For a reach query the requester and recipient must be viewing the same scene. The recipient evaluates the requesting user’s role. Foundry’s **Query User** permission applies when contacting another client.

```js
const api = game.modules.get("arms-reach").api;
await api.whenReady;
const result = await api.socket.executeAsGM("isReachableById", {
    sceneId: canvas.scene.id,
    tokenId: canvas.tokens.controlled[0].id,
    target: canvas.scene.walls.find((wall) => wall.door > 0).id,
    maxDistance: 10,
});
```

Use `executeAsUser`, `executeAsGM`, `executeForUsers`, `executeForOthers` or `executeForEveryone` to select recipients. Existing macros using positional arguments can use the compatibility adapter at `api.socket.compat`. Use `api.ready`, `api.status`, `api.error` or `api.getStatus()` to inspect initialization. `await api.openSettings()` (also `api.open()`) opens the module’s client diagnostics.

## Development

Use Node.js 24 and run `npm ci`. Run `npm run check` to validate the source, formatting, tests and installable distribution. The build writes to `dist/arms-reach/`. See [the build guide](build/README.md) for watch mode, local linking and release preparation.

This source targets Foundry VTT 14. The release workflow takes an explicit version with a matching dated entry in `CHANGELOG.md` and produces `module.zip` and `module.json`.

## [Changelog](./CHANGELOG.md)

## Issues

Any issues, bugs, or feature requests are always welcome to be reported directly to the [Issue Tracker](https://github.com/p4535992/foundryvtt-arms-reach/issues), or using the [Bug Reporter Module](https://foundryvtt.com/packages/bug-reporter/).

## License

This package is under an [MIT license](LICENSE) and the [Foundry Virtual Tabletop Limited License Agreement for module development](https://foundryvtt.com/article/license/).

## Credit

Thanks to anyone who helps me with this code! I appreciate the user community's feedback on this project!

- Foundry VTT discord community for always helping me out.

- [Arms Reach Original](https://github.com/psyny/FoundryVTT/tree/master/ArmsReach) ty to [psyny](https://github.com/psyny)
- [foundryvtt-stairways](https://gitlab.com/SWW13/foundryvtt-stairways) ty to [SWW13](https://gitlab.com/SWW13)
- [foundryvtt-rangefinder](https://github.com/manuelVo/foundryvtt-rangefinder/tree/master) ty to [manuelVo](https://github.com/manuelVo)
- [drag-ruler](https://github.com/manuelVo/foundryvtt-drag-ruler) ty to [manuelVo](https://github.com/manuelVo)
- [range-overlay](https://github.com/Nazrax/fvtt-combat-range-overlay) ty to [Nazrax](https://github.com/Nazrax/)
- [Rideable](https://github.com/Saibot393/Rideable) TY TO [Saibot393](https://github.com/Saibot393/)

A very big thanks to [manuelVo](https://github.com/manuelVo), because i was to stupid to understand thing like measurement of Foundry by myself.
A very big thanks to [Saibot393](https://github.com/Saibot393/), and his GeometricUtils class for token distance calculation.
