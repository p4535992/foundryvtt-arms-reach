# Developing Arms Reach

## Local setup

Use Node.js from `.nvmrc` and the npm version in the `packageManager` field of `package.json`. Run `npm ci` to install dependencies and enable Prettier on staged files before each local commit. Run `npm run check` to validate the source, formatting, tests and installable distribution. Generate TypeScript declarations with `npm run types` or the searchable HTML developer reference with `npm run docs`. The build writes to `dist/arms-reach/`. See [the build guide](../build/README.md) for watch mode, local linking and release preparation.

The release workflow takes an explicit version with a matching dated entry in `CHANGELOG.md` and produces `module.zip` and `module.json`.

## Source and API conventions

The runtime uses JavaScript ES modules under `src/`, with `module.js` as its entry point. Keep `module.json`, `lang/`, `styles/`, `templates/`, `assets/` and `scripts/` under `src/`. Keep the Node development, build and release scripts in `build/`. Use typed JSDoc with type-only JSDoc imports for public contracts. Run the declaration consumer and TypeDoc checks before a release. Write documentation, comments, workflow labels and source translations in English.

The three authored sources of module identity are `src/module.json`, `package.json` and `src/scripts/constants.js`. Export `MODULE_ID`, `MODULE_TITLE` and `MODULE_VERSION` as literals consistent with the metadata. Derive paths and keys from those constants. Use `arms-reach` as the root key in every `src/lang/*.json` file. Build, watch and hot reload validate the root and copy each file unchanged. Vite injects the Sass variable `$module-id`.

Keep application classes and template filenames generic. Use `ModuleSettingsApplication` with the registered client debug setting and register Handlebars helpers through the module-scoped registry during `init`. Keep lifecycle handlers short and expose asynchronous readiness through `ModuleApi`. Keep libWrapper optional for the module’s own wrappers and leave demonstration patches disabled. Keep the [Arms Reach API reference](api.md) linked from the project README. Its macro and socket declarations must work for strict TypeScript consumers. The initial module version was `14.0.0`.

The public service is `game.modules.get(MODULE_ID).api.socket`. After `api.whenReady` resolves, `game.modules.get(MODULE_ID).socket` exposes the same instance. Preserve the core boolean socket flag in the source manifest and after serialization. Install the alias only on a recognized property shape and verify its behavior in a running Foundry world.

`ModuleSocket` uses native Foundry 14 queries without a socketlib dependency or fallback. Actions default to GM callers. Broader authorization must be explicit, use the caller supplied by core and respect `QUERY_USER`. Keep payloads and results JSON-compatible, including individual settled results for multi-user calls. A timeout ends the wait. Treat delivery and cancellation as unknown, and leave retries of mutations to the caller.

The optional cached `SocketlibProxy` at `.compat` accepts variadic arguments and leaves the native payload/options signatures intact. `executeAsGM` and `executeAsUser` return results. `executeFor*` starts broadcasts and reports later failures through `onError`. Retain the GM default, explicit `true` policy results, frozen canonical sender context and ownership checks on cleanup. Reserve `compat-` and `compat_` for adapter actions. Compatibility is limited to the documented instance methods. It introduces no socketlib globals, readiness events, factories or wire protocol.

## Release and maintenance

Keep source metadata and `MODULE_VERSION` synchronized. Record changes in English under `Unreleased` in `CHANGELOG.md` and prepare a dated, human-written entry for the version selected in **Create Release**. Use an unprefixed semantic version for source metadata and tags, such as `14.0.0` for stable or `14.0.1-rc.1` for prerelease. The workflow stamps the requested version into generated artifacts only. Generate the English installation section from `.github/RELEASE_TEMPLATE.md`.

Build the installable module in `dist/<module-id>/`. Prepare a release in a clean staging directory to protect live compendium data. Attach `module.json` and `module.zip`, with `<module-id>/` as the archive root and byte-identical copies of the manifest inside and outside the ZIP. Point `download` to the exact tag. Stable releases use the stable manifest feed. Prerelease manifests point to their own tags.

Publication validates the selected commit, creates its tag or verifies the existing tag already points there, then verifies both uploaded assets before publishing the draft. Published releases are immutable. Retain all upstream licenses and credits in the source and distribution. The package declares `main: "module.js"` and `license: "SEE LICENSE IN LICENSE"`. The license files contain the applicable terms.

When adopting upstream changes, preserve local architectural decisions and record the reviewed template file hashes in `upstream.json`. Lock dependencies, pin workflow actions to reviewed revisions and keep EditorConfig indentation consistent with Prettier. Test build or release changes with behavioral tests and package validation. Record the results of a real Foundry smoke test separately from source checks.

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

## README guidelines

Write the [README](../README.md) for GMs and players. Keep installation, configuration, examples, compatibility, support and credits there. When updating the project or importing template changes, keep the source layout, internal implementation, build commands, checks and release instructions in this guide. Record release history in [CHANGELOG.md](../CHANGELOG.md).
