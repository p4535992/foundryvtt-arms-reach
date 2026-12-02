# Build and development tools

This directory contains the Node.js scripts for local Foundry development, Vite builds, compendiums, and release packaging.

Prefer the npm aliases so the command interface remains independent of file placement:

| File              | Command                                                             | Purpose                                                                                       |
| ----------------- | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| clean.js          | `npm run clean`                                                     | Clean marked module output while preserving live compendiums                                  |
| packs.js          | `npm run pack` / `npm run unpack`                                   | Compile or extract declared compendiums                                                       |
| link.js           | `npm run link`                                                      | Link the built module to the configured Foundry Data directory                                |
| foundry.js        | `npm run foundry -- --version 14`                                   | Start the selected local Foundry installation                                                 |
| rename.js         | `npm run rename-module -- --help`                                   | Update three identity files and generated lockfile root metadata                              |
| upstream.js       | `npm run upstream:check`                                            | Validate file hashes offline, or compare with a repository using `-- --repository owner/name` |
| check-source.js   | `npm run lint:json`                                                 | Validate JSON, literal identity constants, three-way version equality, and translation source |
| build.js          | `npm run build` / `npm run dev` / `npm run watch` / `npm run stage` | Build the module using Vite                                                                   |
| release.js        | `npm run release:prepare`                                           | Build and package a release in isolated staging                                               |
| check-dist.js     | `npm run check`                                                     | Check the production distribution using freshly compiled packs in temporary storage           |
| verify-package.js | `npm run verify:package`                                            | Verify a built module or release archive                                                      |

## JavaScript types and developer reference

Run `npm ci` with Node.js 24 to install the pinned development tools.

| Command               | Result                                                                                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run types`       | Emit declarations in `.generated/types/` from the runtime, tooling, configuration and test JavaScript files.                                                             |
| `npm run types:check` | Rebuild declarations, check the emitted tree with TypeScript in strict mode and compile representative macro calls, including calls that must be rejected.               |
| `npm run docs`        | Generate TypeDoc HTML at `.generated/reference/index.html` and validate documentation for exported functions, classes, methods and accessors. Warnings fail the command. |

Use typed JSDoc parameters and return values for new callable interfaces. Shared runtime types live in `src/scripts/types.js` and packaging types in `build/types.js`. Import these with JSDoc `@import` so they introduce no runtime dependency. Like Foundry’s JavaScript sources, the project uses `allowJs`, `declaration` and `emitDeclarationOnly` for declaration generation. The normal module build and release ZIP contain executable JavaScript. The generated developer files stay in the checkout.

## Rename or version a module

```sh
npm run rename-module -- --id example-module --title "Example Module" --version 14.0.0 --repository your-account/example-module --dry-run
```

Remove `--dry-run` to apply the planned change. The authored targets are exactly `src/module.json`, `package.json`, and `src/scripts/constants.js`. The utility also refreshes generated root metadata in `package-lock.json`. Repository URLs change only when `--repository` is supplied.

Each of `MODULE_ID`, `MODULE_TITLE`, and `MODULE_VERSION` must have one exported string-literal declaration. Computed or missing declarations fail before writes. The tool updates structured metadata and those literal declarations; it does not rewrite language JSON, styles, assets, unrelated code, documentation, changelog history, or upstream provenance.

Build-time translation-root transformation and Sass injection carry the identity into generated resources. After a rename, rebuild and relink the module. Maintain the dated changelog entry separately before releasing a new version.

## Work with one compendium

Select a pack by its exact name in src/module.json:

```sh
npm run pack -- --pack example-items
npm run unpack -- --pack example-items
```

Without `--pack`, the command processes every declared pack. Unknown names fail before loading the compendium library. Existing output requires `--force`; close Foundry and preserve any edits before replacing it.

Pack sources live in packs-src/&lt;pack-name&gt;/ and compiled databases live in dist/&lt;module-id&gt;/packs/. The tools do not apply game-system-specific migrations, reset document ownership, or normalize authored item names.

## Shared implementation

The commands use `config.js` for project paths and module metadata. The build reuses `clean.js` to preserve development compendiums. Release preparation runs `packs.js` against its own staging directory.

The [project documentation](../README.md) covers setup, configuration, and use in Foundry. Build scripts are excluded from the installed module and its release ZIP.
