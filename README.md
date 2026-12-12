# FoundryVTT Arms Reach

![Latest Release Download Count](https://img.shields.io/github/downloads/p4535992/foundryvtt-arms-reach/latest/module.zip?color=2b82fc&label=DOWNLOADS&style=for-the-badge)

![Minimum Foundry Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fp4535992%2Ffoundryvtt-arms-reach%2Fmain%2Fsrc%2Fmodule.json&label=Foundry%20Version&query=$.compatibility.minimum&colorB=orange&style=for-the-badge)

![Latest Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fp4535992%2Ffoundryvtt-arms-reach%2Fmain%2Fsrc%2Fmodule.json&label=Latest%20Release&prefix=v&query=$.version&colorB=red&style=for-the-badge)

![GitHub all releases](https://img.shields.io/github/downloads/p4535992/foundryvtt-arms-reach/total?style=for-the-badge)

### If you want to buy me a coffee [![alt-text](https://img.shields.io/badge/-Patreon-%23ff424d?style=for-the-badge)](https://www.patreon.com/p4535992)

## Summary

Arms Reach adds configurable proximity checks to interactions on the Foundry VTT canvas, allowing GMs to prevent characters from interacting with objects beyond their reach while preserving Foundry's native permissions and behavior. Door checks are enabled by default; other object types can be enabled individually to suit the world's needs.

For the complete and most up-to-date guide, including installation, configuration, usage and API documentation, see the [official project README on GitHub](https://github.com/p4535992/foundryvtt-arms-reach/blob/main/README.md).

## Features

- **Distance-based interactions:** Restrict interactions with doors, tokens, map notes, drawings, tiles, ambient lights and ambient sounds.
- **Configurable reach:** Set default distances for each supported object type and override them on individual objects.
- **Quick door interaction:** Open or close the nearest visible door within reach using a configurable keybinding (default: E).
- **Token selection and ownership:** Support controlled tokens, owned-token fallback, optional ownership checks and token reselection.
- **GM controls:** Configure per-category GM bypasses, failed-interaction notifications and a world-wide reach toggle.
- **Geometry and elevation:** Measure distances between object footprints and wall segments in scene units, with vertical separation and optional elevation checks.
- **Optional integrations:** Support Stairways, Tagger-based object filtering, elevation data from Levels and Wall Height, and libWrapper compatibility.
- **Macro and socket API:** Perform local or remote reach checks, including checks against ordinary walls and legacy measured templates.
- **Localization and diagnostics:** Includes six translations, client debug settings and a GM settings reset menu.

## How to use it and Documentation

For the complete and most up-to-date guide, see the [official README on GitHub](https://github.com/p4535992/foundryvtt-arms-reach/blob/main/README.md).

## API

All information about the API can be found here: [API](https://github.com/p4535992/foundryvtt-arms-reach/blob/main/wiki/api/api.md).

## Issues

To report a bug or request a feature, visit the project’s [GitHub Issues page](https://github.com/p4535992/foundryvtt-arms-reach/issues) and search for similar issues. If you don’t find a match, select **New issue**.

## Install and configure

1. In Foundry Setup, open **Add-on Modules → Install Module**. Search for **Arms Reach** or paste the [release manifest](https://github.com/p4535992/foundryvtt-arms-reach/releases/latest/download/module.json) into **Manifest URL**.
2. Launch the world, open **Manage Modules**, enable **Arms Reach** and reload.
3. In **Configure Settings → Arms Reach**, enable the interactions you want and choose their maximum distances. Reload clients after changing which integrations are active. Distances use the scene’s units, such as feet or metres.

The installer uses the latest published release. A checkout of this branch can be built and linked to a local Foundry installation with the development tools below.

## Interactions and defaults

| Target            | Interaction checked                                                                                                                                                                                                     | Initially enabled        |      Default range |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | -----------------: |
| Door              | Click its control to open or close it. Right-click uses Foundry’s lock or unlock action for GMs. The configurable **Open closest door** keybinding defaults to **E** and chooses the nearest visible door within range. | Yes                      |                0.5 |
| Stairway          | The optional Stairways module’s pre-teleport hook checks the departure point before moving a token.                                                                                                                     | No                       |                2.5 |
| Map note          | Double-click a note to open its journal. The integration also enables core note display when that setting is available.                                                                                                 | No                       |                2.5 |
| Token             | Double-click a target token to open its sheet, for example a loot actor. The source is the token controlled before the target was clicked.                                                                              | No                       |                  5 |
| Ambient light     | Right-click the control on the GM lighting layer to toggle the light. The optional light-switch integration also checks its switch.                                                                                     | No                       |                2.5 |
| Ambient sound     | Right-click the control on the GM sound layer to toggle the ambient sound.                                                                                                                                              | No                       |                2.5 |
| Drawing           | Click to select an editable drawing on the drawings layer.                                                                                                                                                              | No                       |                  5 |
| Tile              | Click to select a tile on the GM tiles layer.                                                                                                                                                                           | No                       |                  5 |
| Ordinary wall     | Macros can check the wall through the reach API. Doors have their own canvas control and settings.                                                                                                                      | Canvas click unavailable |                  0 |
| Measured template | Use the universal API with an explicit range for a legacy measured-template document on v14.                                                                                                                            | Canvas click unavailable | Supplied by caller |

Foundry and the game system determine which controls and sheets a player can use. A successful reach check forwards the original interaction. Foundry handles door permissions, pause, lock state and configured door sounds.

### Choose the source token

Select one token. With the owned-token fallback enabled (the default), a player with no selection uses their assigned character’s token on the scene or the first owned token available. Multiple selected player tokens cannot make a single-token reach check. The GM can require ownership of the source token, turn on reselection after interacting, and toggle failed-interaction notifications. A world setting controls the reach checks as a whole.

GMs bypass range checks by default. Each supported category has its own GM setting. To test a player’s limit as GM, enable the check for that category and control exactly one token. Deselecting all tokens restores the GM bypass. Foundry 14 also clears token selection when you switch to the lighting, sound, drawing or tile editing layer. On those layers a player with editing permission can use the owned-token fallback. Foundry’s right-click door lock action remains available to the GM.

### Set a range on one object

Enable the placeable configuration setting under **Configure Settings → Arms Reach**, then open the object’s configuration. On a sheet with tabs, select **Arms Reach**. On a single-page sheet, look for the **Arms Reach** fieldset in the form body. Enter an **Interaction range** between 0 and 15 in increments of 0.5 and save the sheet. A positive value overrides the type’s default. Measured templates take their range from the calling macro and have no range field. A value of 0 restores that default. Turning off the sheet control hides the editor and preserves saved overrides.

For example, in a scene measured in feet, set one wall configured as a door to **10** and leave the world’s door range at **0.5**. Only that door gets the longer reach. Macros can read its numeric flag with `wall.document.getFlag("arms-reach", "range")`.

### Distance, elevation and optional integrations

- Reach uses the separation between object footprints in scene units. Touching edges have zero horizontal separation. Doors and walls use the nearest point of the wall segment, including on diagonal walls. Tiles use the scene-aligned bounds of their Foundry shape, including its texture anchor. A token’s facing direction does not change its footprint. Appearance scaling, movement costs and system-specific weapon reach are separate from this measurement.
- When both objects supply elevation, the distance calculation can include vertical separation. The optional elevation check also compares applicable height limits. Levels and Wall Height can supply additional ranges.
- For **Stairways**, enable both modules in the world and turn on the stairway integration in Arms Reach settings. Set the default range or open a departure stairway’s **Arms Reach** tab to override it. A value of 0 restores the world setting. In a test with Stairways 0.12.2 on Foundry 14.371 and D&D5e 6.1.2, a player could teleport at 5 feet with a 7.5-foot override and was blocked at 15 feet. [Stairways project](https://gitlab.com/SWW13/foundryvtt-stairways)
- With **Tagger** active, turn on the filter for the desired type and add the exact tag `armsreach` to the objects you want to check. Doors use the wall filter. Other objects of that type continue to use their normal canvas interaction. Named tag lookups in macros require Tagger.
- **libWrapper** is recommended when combining modules that wrap the same controls. Arms Reach includes a fallback. Remote queries use Foundry’s native transport.
- The module registers a per-client debug setting and a GM menu to reset its stored world settings. The reset asks for confirmation. English, German, French, Spanish, Brazilian Portuguese and Polish translations are included.

Earlier releases were used with Ambient Doors, Designer Door, Smart Doors, Door Color, Rideable and Lock & Key. Compatibility with a particular combination on Foundry 14 depends on the versions installed. A third-party trigger that opens a sheet or updates a document directly can bypass the canvas click. Macros implementing their own interaction can call the API below.

## Verified interactions on Foundry 14

These checks used Foundry 14.371, D&D5e 6.1.2 and separate GM and player clients on a five-foot grid.

| Scenario                                   | Observed result                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Player opens and closes a door             | Each permitted click changed the wall state and played the configured sound. An out-of-range click left the door closed and produced no audio.                                                                                                                                                                   |
| Player double-clicks a map note or a token | The journal or actor sheet opened in range and stayed closed out of range.                                                                                                                                                                                                                                       |
| Player clicks their editable drawing       | The drawing was selected in range and remained unselected out of range.                                                                                                                                                                                                                                          |
| GM edits a tile, light or sound            | The tile could be selected and right-click toggled each ambient control. Switching to these GM-only editing layers cleared token selection and applied the GM bypass. With one token selected and GM checks enabled, each object's click handler forwarded the interaction in range and refused it out of range. |
| Player calls the macro API                 | Checks by document and ID passed nearby and failed farther away for notes, tokens, lights, sounds, drawings, tiles, ordinary walls and measured templates. The template checks used an explicit range.                                                                                                           |
| GM saves an object override                | The range reopened at its saved value on token, light, drawing and tile tabs and on the single-page note, sound and wall forms. Stairways also exposed its own tab.                                                                                                                                              |
| Player queries the GM                      | A wall query and its compatibility call agreed with local results. A different scene ID returned `false`. A status broadcast returned a result for each connected user.                                                                                                                                          |

## Macro and socket API

Use `game.modules.get("arms-reach").api` for local checks and `api.socket` for queries to other Foundry clients. The [API and socket reference](wiki/api/api.md) includes signatures, supported targets, return values, permissions and examples.

## Development

Use Node.js 24 and run `npm ci` to install dependencies and enable Prettier on staged files before each local commit. Run `npm run check` to validate the source, formatting, tests and installable distribution. Generate TypeScript declarations with `npm run types` or the searchable HTML developer reference with `npm run docs`. The build writes to `dist/arms-reach/`. See [the build guide](https://github.com/p4535992/foundryvtt-arms-reach/blob/main/build/README.md) for watch mode, local linking and release preparation.

The release workflow takes an explicit version with a matching dated entry in `CHANGELOG.md` and produces `module.zip` and `module.json`.

### Source and API conventions

The runtime uses JavaScript ES modules under `src/`, with `module.js` as its entry point. Keep `module.json`, `lang/`, `styles/`, `templates/`, `assets/` and `scripts/` under `src/`. Keep the Node development, build and release scripts in `build/`. Use typed JSDoc with type-only JSDoc imports for public contracts. Run the declaration consumer and TypeDoc checks before a release. Write documentation, comments, workflow labels and source translations in English.

The three authored sources of module identity are `src/module.json`, `package.json` and `src/scripts/constants.js`. Export `MODULE_ID`, `MODULE_TITLE` and `MODULE_VERSION` as literals consistent with the metadata. Derive paths and keys from those constants. During build, watch and hot reload, transform only the translation root `__MODULE_ID__` and inject the Sass variable `$module-id`. A rename preserves translation values, styles and unrelated source files.

Keep application classes and template filenames generic. Use `ModuleSettingsApplication` with the registered client debug setting and register Handlebars helpers through the module-scoped registry during `init`. Keep lifecycle handlers short and expose asynchronous readiness through `ModuleApi`. Keep libWrapper optional for the module’s own wrappers and leave demonstration patches disabled. Keep the [Arms Reach API reference](wiki/api.md) linked from this README. Its macro and socket declarations must work for strict TypeScript consumers. The initial module version was `14.0.0`.

The public service is `game.modules.get(MODULE_ID).api.socket`. After `api.whenReady` resolves, `game.modules.get(MODULE_ID).socket` exposes the same instance. Preserve the core boolean socket flag in the source manifest and after serialization. Install the alias only on a recognized property shape and verify its behavior in a running Foundry world.

`ModuleSocket` uses native Foundry 14 queries without a socketlib dependency or fallback. Actions default to GM callers. Broader authorization must be explicit, use the caller supplied by core and respect `QUERY_USER`. Keep payloads and results JSON-compatible, including individual settled results for multi-user calls. A timeout ends the wait. Treat delivery and cancellation as unknown, and leave retries of mutations to the caller.

The optional cached `SocketlibProxy` at `.compat` accepts variadic arguments and leaves the native payload/options signatures intact. `executeAsGM` and `executeAsUser` return results. `executeFor*` starts broadcasts and reports later failures through `onError`. Retain the GM default, explicit `true` policy results, frozen canonical sender context and ownership checks on cleanup. Reserve `compat-` and `compat_` for adapter actions. Compatibility is limited to the documented instance methods. It introduces no socketlib globals, readiness events, factories or wire protocol.

### Release and maintenance

Keep source metadata and `MODULE_VERSION` synchronized. Record changes in English under `Unreleased` in `CHANGELOG.md` and prepare a dated, human-written entry for the version selected in **Create Release**. Use an unprefixed semantic version for source metadata and tags, such as `14.0.0` for stable or `14.0.1-rc.1` for prerelease. The workflow stamps the requested version into generated artifacts only. Generate the English installation section from `.github/RELEASE_TEMPLATE.md`.

Build the installable module in `dist/<module-id>/`. Prepare a release in a clean staging directory to protect live compendium data. Attach `module.json` and `module.zip`, with `<module-id>/` as the archive root and byte-identical copies of the manifest inside and outside the ZIP. Point `download` to the exact tag. Stable releases use the stable manifest feed. Prerelease manifests point to their own tags.

Publication validates the selected commit, creates its tag or verifies the existing tag already points there, then verifies both uploaded assets before publishing the draft. Published releases are immutable. Retain all upstream licenses and credits in the source and distribution. The package declares `main: "module.js"` and `license: "SEE LICENSE IN LICENSE"`. The license files contain the applicable terms.

When adopting upstream changes, preserve local architectural decisions and record the reviewed template file hashes in `upstream.json`. Lock dependencies, pin workflow actions to reviewed revisions and keep EditorConfig indentation consistent with Prettier. Test build or release changes with behavioral tests and package validation. Record the results of a real Foundry smoke test separately from source checks.

## [Changelog](./CHANGELOG.md)

## License

- **Project license.** [MIT License](LICENSE).
- **Bundled libWrapper shim.** The compatibility shim in [`src/scripts/lib/libwrapper-shim.js`](src/scripts/lib/libwrapper-shim.js) uses the [MIT License](https://github.com/ruipin/fvtt-lib-wrapper/blob/master/shim/LICENSE). Copyright © 2021 fvtt-lib-wrapper Rui Pinheiro.
- **Optional libWrapper module.** The separately installed [libWrapper module](https://github.com/ruipin/fvtt-lib-wrapper) uses the [GNU Lesser General Public License, version 3](https://github.com/ruipin/fvtt-lib-wrapper/blob/master/LICENSE).
- **Foundry Virtual Tabletop.** The platform’s [End User License Agreement](https://foundryvtt.com/article/license/) includes the Limited License for Package Development.

See **[Third-party notices](THIRD_PARTY_NOTICES.md)** for the bundled shim’s copyright and permission notice and the upstream license references.

## Credits

- psyny created the [original Arms Reach](https://github.com/psyny/FoundryVTT/tree/master/ArmsReach). Thanks to the Foundry VTT community for testing and feedback.
- SWW13 maintains [Stairways](https://gitlab.com/SWW13/foundryvtt-stairways). Rui Pinheiro wrote the MIT-licensed libWrapper compatibility shim. The copyright and permission notice are included in [LICENSE](LICENSE).
- manuelVo contributed measurement work through Rangefinder and Drag Ruler. Saibot393 contributed GeometricUtils and Rideable integration feedback. Token Attacher, Haxxer’s Item Piles and the community’s [grid distance discussion](https://stackoverflow.com/questions/30368632/calculate-distance-on-a-grid-between-2-points) informed earlier geometry work.
- Historical features drew on Nazrax’s Range Overlay, EndlesNights’ Ambient Doors, Exitalterego’s Designer Doors and Designer Windows, matthewswar’s Sound Previewer, and wsaunders1014’s ShowDoorIcons. The League of Extraordinary FoundryVTT Developers provided type definitions for earlier versions.
