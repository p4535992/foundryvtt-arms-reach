/**
 * Structural contracts for the Foundry objects that cross the Arms Reach API boundary.
 * Real scene documents and canvas objects satisfy these contracts directly.
 * @module
 */

/**
 * Horizontal position in the coordinate system of its caller.
 * @typedef {{x: number, y: number}} Point
 */
/**
 * Bounds in scene units, with the origin at the horizontal center.
 * @typedef {Point & {width: number, height: number, segment?: number[]}} Footprint
 */
/**
 * Optional vertical extent in scene units.
 * @typedef {{z: number, bottom: number, top: number, depth: number}} HeightRange
 */
/**
 * Switches for closest-edge, vertical and grid-interval measurements.
 * @typedef {{closestPoint?: boolean, includez?: boolean, useGrid?: boolean}} DistanceOptions
 */

/**
 * Identity and geometry read from an embedded scene document. Each placeable type contributes its own dimensions.
 * @typedef {object} ReachDocument
 * @property {string | null} id
 * @property {string} documentName
 * @property {{id: string | null} | null} [parent]
 * @property {string | null} [name]
 * @property {number} [x]
 * @property {number} [y]
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [elevation]
 */

/**
 * A rendered placeable and its underlying scene document.
 * @typedef {{document: ReachDocument, id: string | null}} Placeable
 */
/**
 * A door control resolves to the wall on which the door is configured.
 * @typedef {{wall: Placeable}} DoorControl
 */
/**
 * Input accepted by local geometry and target lookups.
 * @typedef {ReachDocument | Placeable | DoorControl} ReachTarget
 */
/**
 * A selected token on the canvas.
 * @typedef {Placeable & {actor?: {name?: string | null} | null}} ReachToken
 */
/**
 * Snapshot used by legacy pixel-to-grid distance helpers.
 * @typedef {import("./arms-reach-models.js").ArmsreachData} ReachSnapshot
 */
/**
 * Rule set applied to a reach query.
 * @typedef {"rules" | "geometry"} ReachMode
 */
/**
 * Rule that produced a reach decision.
 * @typedef {"reachable" | "gm-bypass" | "out-of-range" | "elevation" | "no-token" | "multiple-selected" | "target-not-found" | "source-not-found" | "scene-mismatch" | "unsupported-target" | "tagging-unavailable" | "canvas-not-ready"} ReachReason
 */
/**
 * Settings and messages used by one target policy.
 * @typedef {object} ReachPolicy
 * @property {string} settingKey - World setting holding the default range.
 * @property {string} gmSettingKey - World setting enabling the check for GMs.
 * @property {string} notInReachKey - Localization key for a failed check without a token name.
 * @property {string} notInReachForKey - Localization key for a failed check with a token name.
 * @property {(target: ReachTarget) => number | undefined} rangeOf - Read the per-target range flag.
 */
/**
 * Evaluation produced by a target policy.
 * @typedef {object} ReachEvaluation
 * @property {boolean} reachable - Whether the interaction is within reach.
 * @property {ReachReason} reason - Rule that produced the decision.
 * @property {number} [range] - Effective range applied in scene units or grid intervals.
 * @property {number} [distance] - Measured separation in scene units or grid intervals.
 * @property {ReachToken | ReachDocument | null} token - Resolved source token.
 */
/**
 * Options accepted by canReach and checkReach.
 * @typedef {object} ReachOptions
 * @property {number} [maxDistance] - Positive range override; zero uses the configured range.
 * @property {boolean} [useGrid] - Measure grid intervals instead of scene units.
 * @property {string} [userId] - Foundry user whose selection and GM rules apply.
 * @property {ReachMode} [mode] - "rules" applies target rules; "geometry" measures raw geometry.
 * @property {boolean} [notify] - Show the interactive failure feedback.
 * @property {boolean} [silent] - Set to false to show the interactive failure feedback.
 */
/**
 * Public result returned by checkReach.
 * @typedef {object} ReachResult
 * @property {boolean} reachable - Whether the interaction is within reach.
 * @property {ReachMode} mode - Rule set used for the evaluation.
 * @property {ReachReason} reason - Rule that produced the decision.
 * @property {number} [distance] - Measured separation in scene units or grid intervals.
 * @property {number} [maxDistance] - Effective range applied by the evaluation.
 * @property {boolean} useGrid - Whether grid intervals were measured.
 * @property {string} [targetType] - Document type of the resolved target.
 * @property {string} [tokenId] - Embedded ID of the resolved source token.
 */
/**
 * Target object, lookup string or descriptor accepted by findTarget and the reach queries.
 * @typedef {string | {id?: string, name?: string, tag?: string} | ReachTarget} TargetQuery
 */
/**
 * Target resolved on the viewed scene.
 * @typedef {object} ResolvedTarget
 * @property {ReachDocument} [document] - Embedded document of the target.
 * @property {ReachTarget} [placeable] - Rendered object evaluated by the target rules.
 * @property {string} [type] - Document type of the target.
 * @property {ReachReason} [reason] - Why the target could not be resolved.
 */

/**
 * Status of the module lifecycle.
 * @typedef {"initializing" | "ready" | "failed"} LifecycleStatus
 */
/**
 * Diagnostics reported by both local and remote getStatus.
 * @typedef {{id: string, title: string, version: string, ready: boolean, status: LifecycleStatus, socketActive: boolean, socketProvider: string | null}} ModuleStatus
 */
/**
 * Values accepted by the native Foundry query transport.
 * @typedef {null | boolean | number | string | JsonValue[] | {[key: string]: JsonValue}} JsonValue
 */
/**
 * Query payload at the transport boundary.
 * @typedef {{[key: string]: JsonValue} | JsonValue[]} JsonPayload
 */
/**
 * Client-side query timeout in milliseconds.
 * @typedef {{timeout?: number}} QueryOptions
 */
/**
 * User identity supplied by Foundry to an action receiver.
 * @typedef {{id: string, name?: string, isGM: boolean, active: boolean}} QueryUser
 */
/**
 * Canonical sender context supplied to a native action.
 * @typedef {{user: QueryUser}} QueryContext
 */
/**
 * Native reach actions exposed on every connected client.
 * @typedef {"isReachable" | "isReachableById" | "isReachableByIdOrName" | "isReachableByTag"} ReachAction
 */
/**
 * Identify the source token and target on the receiving canvas.
 * @typedef {{sceneId?: string | null, tokenId: string, target: string, maxDistance?: number, useGrid?: boolean}} ReachPayload
 */
/**
 * Select the result type of a built-in or custom action.
 * @template {string} A
 * @typedef {A extends ReachAction ? boolean : A extends "getStatus" ? ModuleStatus : JsonValue} QueryResult
 */
/**
 * Payload shape for an action's native call.
 * @template {string} A
 * @typedef {A extends ReachAction ? ReachPayload : A extends "callHook" ? {hook: string, args?: JsonValue[]} : JsonPayload} QueryPayload
 */
/**
 * Active recipients and individual outcomes returned by Foundry queryMany.
 * @template T
 * @typedef {Map<QueryUser, PromiseSettledResult<T>>} UserResults
 */
/**
 * @callback QueryHandler - Receive a validated JSON payload and the canonical sender.
 * @param {JsonPayload} payload - Action data.
 * @param {QueryContext} context - Sender supplied by Foundry.
 * @returns {JsonValue | Promise<JsonValue>}
 */
/**
 * @callback Authorize - Authorize a native request before its handler runs.
 * @param {QueryUser} user - Authenticated sender.
 * @param {JsonPayload} payload - Validated action data.
 * @returns {boolean | Promise<boolean>}
 */
/**
 * Receive positional arguments on the compatibility adapter.
 * @typedef {(this: {socketdata: {userId: string}}, ...args: JsonValue[]) => JsonValue | void | Promise<JsonValue | void>} CompatHandler - Invoke a positional handler with the authenticated sender ID.
 */
/**
 * Observer for a failed compatibility broadcast.
 * @typedef {{method: string, action: string, userId?: string}} BroadcastContext
 */
/**
 * Pointer event fields used by reach guards.
 * @typedef {object} ReachEvent
 * @property {() => void} [stopPropagation] - Stop the blocked interaction from reaching the canvas.
 * @property {number} [button] - Pointer button index.
 */

/**
 * Three-dimensional position in a single coordinate system.
 * @typedef {Point & {z: number}} Point3
 */
/**
 * Scene collections searched by the macro API.
 * @typedef {{id: string | null} & Partial<Record<"tokens" | "lights" | "sounds" | "templates" | "tiles" | "walls" | "drawings" | "notes" | "stairways", Iterable<ReachDocument>>>} ReachScene
 */
/**
 * Public operations of the rendered settings window.
 * @typedef {object} SettingsView
 * @property {string} id - Application identifier.
 * @property {boolean} rendered - Whether the window is open.
 * @property {(options?: {force?: boolean}) => Promise<unknown>} render - Render or refresh the application.
 * @property {() => Promise<unknown>} close - Close the application.
 */
/**
 * Data consumed by the diagnostics template.
 * @typedef {{moduleTitle: string, version: string, icon: string, enabled: boolean, labels: Record<string, string>}} SettingsContext
 */
/**
 * Form application data consumed by the range editor.
 * @typedef {{id: string, isEditable?: boolean, tabGroups?: Record<string, string>, document?: ReachDocument, object?: ReachTarget}} SheetView
 */
/**
 * Foundry module record with separate runtime aliases and serialized metadata.
 * @typedef {object} ModuleRecord
 * @property {string} id - Module identifier.
 * @property {string} version - Installed version.
 * @property {typeof import("./api.js").moduleApi} [api] - Macro API installed during init.
 * @property {boolean | import("./socket/module-socket.js").ModuleSocket} socket - Manifest flag before activation or runtime query service.
 * @property {(source?: boolean) => {socket: boolean}} toObject - Read serialized data, including the original socket flag.
 * @property {() => {socket: boolean}} toJSON - Return JSON-compatible manifest data.
 */
/**
 * @callback WrappedClick - Invoke the original canvas callback.
 * @param {...ReachEvent} args - Canvas event arguments.
 * @returns {unknown}
 */
/**
 * @callback ClickHandler - Guard a canvas interaction before invoking the bound original method.
 * @param {WrappedClick} wrapped - Original interaction.
 * @param {...ReachEvent} args - Pointer event arguments.
 * @returns {unknown}
 */
/**
 * Positional source, target, optional distance and grid flag used by older macros.
 * @typedef {[token: ReachToken | ReachDocument | string, target: ReachTarget | string, maxDistance?: number, useGrid?: boolean]} LegacyReachArgs
 */
/**
 * Active Foundry user targeted by a native query.
 * @typedef {object} TransportUser
 * @property {string} id - World user identifier.
 * @property {string} [name] - Display name.
 * @property {boolean} isGM - Whether the user is a GM.
 * @property {boolean} active - Whether the user is connected.
 * @property {(permission: string) => boolean} can - Check a named Foundry permission.
 * @property {(name: string, payload: JsonPayload, options: QueryOptions) => Promise<JsonValue>} query - Send a named query to this user.
 */
/**
 * Foundry world state used to select recipients.
 * @typedef {object} QueryGame
 * @property {TransportUser} user - Local caller.
 * @property {QueryUsers} users - World user collection.
 */
/**
 * Optional bindings for the native transport.
 * @typedef {object} SocketEnvironment
 * @property {string} [moduleId] - Namespace for registered actions.
 * @property {number} [timeout] - Default query timeout in milliseconds.
 * @property {() => QueryGame} [getGame] - Resolve the active world.
 * @property {() => {queries: Record<string, unknown>}} [getConfig] - Resolve the native query registry.
 * @property {() => UserQueryClass} [getUserClass] - Resolve the Foundry class implementing multi-user queries.
 */
/**
 * Query validated on the sending client.
 * @typedef {{game: QueryGame, name: string, options: QueryOptions}} PreparedQuery
 */
/**
 * Registry entry retained to verify ownership at removal.
 * @typedef {{name: string, handler: QueryHandler, authorize: Authorize, receiver: QueryHandler, registry: Record<string, unknown>, descriptor?: PropertyDescriptor}} QueryRegistration
 */
/**
 * Association between a positional handler and its native receiver.
 * @typedef {{name: string, action: string, handler: CompatHandler, receiver: QueryHandler}} CompatRegistration
 */

/**
 * User collection methods used for native query routing.
 * @typedef {object} QueryUsers
 * @property {TransportUser | null} [activeGM] - Primary active GM.
 * @property {(id: string) => TransportUser | undefined} get - Resolve a user by ID.
 * @property {(predicate: (user: TransportUser) => boolean) => TransportUser[]} filter - Select recipients.
 */

/**
 * Static native user query API provided by Foundry.
 * @typedef {object} UserQueryClass
 * @property {(users: TransportUser[], name: string, payload: JsonPayload, options: QueryOptions) => Promise<UserResults<JsonValue>>} queryMany - Dispatch one query to multiple users and collect their outcomes.
 */

/**
 * Settings application constructor returned by the Foundry Handlebars mixin.
 * @typedef {new (options?: Record<string, unknown>) => SettingsView} SettingsApplicationConstructor
 */

export {};
