/**
 * Local and universal reach checks available to macros.
 * @module
 */

/** @import { ReachDocument, ReachEvaluation, ReachOptions, ReachResult, ReachScene, ReachTarget, ReachToken, ResolvedTarget, TargetQuery } from "./types.js" */

import { DoorsReach } from "./doors-reach.js";
import { DrawingsReach } from "./drawings-reach.js";
import { LightsReach } from "./lights-reach.js";
import { NotesReach } from "./notes-reach.js";
import { SoundsReach } from "./sounds-reach.js";
import { StairwaysReach } from "./stairways-reach.js";
import { TilesReach } from "./tiles-reach.js";
import { TokensReach } from "./tokens-reach.js";
import { WallsReach } from "./walls-reach.js";
import { interactionFailNotification } from "./arms-reach-helper.js";
import { checkElevation, getCharacterName } from "./lib/lib.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/reach-logger.js";
import DistanceTools from "./lib/distance-tools.js";

const reachByType = {
  Token: ["tokens", TokensReach],
  AmbientLight: ["lighting", LightsReach],
  AmbientSound: ["sounds", SoundsReach],
  Tile: ["tiles", TilesReach],
  Drawing: ["drawings", DrawingsReach],
  Wall: ["walls", WallsReach],
  Note: ["notes", NotesReach],
  Stairway: ["stairways", StairwaysReach],
};

/** Local macro queries. ID and name lookups operate on the viewed scene. */
const API = {
  /**
   * Preview token reach without emitting interaction warnings. Both tokens must belong to the viewed scene.
   * @param {ReachToken} source - Rendered source token.
   * @param {ReachToken} target - Rendered target token.
   * @param {number} [maxDistance] - Same optional override as isReachable.
   * @param {boolean} [useGrid] - Measure grid counts instead of scene units.
   * @returns {boolean} Whether the token interaction is within reach.
   */
  canReachToken(source, target, maxDistance = 0, useGrid = false) {
    if (!canvas.ready || !source?.document || !target?.document) return false;
    if (source.document.parent !== canvas.scene || target.document.parent !== canvas.scene) return false;
    if (source.document.documentName !== "Token" || target.document.documentName !== "Token") return false;
    return TokensReach.globalInteractionDistance(source, target, maxDistance, useGrid, undefined, true);
  },

  /**
   * Preview whether a source token can reach a target without interaction notifications.
   * @param {ReachToken | ReachDocument | string | null} source - Rendered token, token document or token ID. Null uses the configured selection fallback.
   * @param {TargetQuery} target - Target object, lookup string or descriptor on the viewed scene.
   * @param {ReachOptions} [options] - Range overrides, caller identity and evaluation mode.
   * @returns {boolean} Whether the target is within reach.
   */
  canReach(source, target, options = {}) {
    return this.checkReach(source, target, options).reachable;
  },

  /**
   * Evaluate reach and return the decision with its reason and measured distance. The check stays silent unless notifications are requested.
   * @param {ReachToken | ReachDocument | string | null} source - Rendered token, token document or token ID. Null uses the configured selection fallback.
   * @param {TargetQuery} target - Target object, lookup string or descriptor on the viewed scene.
   * @param {ReachOptions} [options] - Range overrides, caller identity and evaluation mode.
   * @returns {ReachResult} The reach decision, its reason and the measured separation.
   */
  checkReach(source, target, options = {}) {
    const { maxDistance = 0, useGrid = false, userId = undefined, mode = "rules", notify = false, silent } = options;
    const shouldNotify = notify === true || silent === false;
    const modeValue = mode === "geometry" ? "geometry" : "rules";
    const result = {
      reachable: false,
      mode: modeValue,
      reason: "canvas-not-ready",
      distance: undefined,
      maxDistance: undefined,
      useGrid: Boolean(useGrid),
      targetType: undefined,
      tokenId: undefined,
    };
    if (!globalThis.canvas?.ready || !globalThis.canvas?.scene) return result;
    const scene = globalThis.canvas.scene;

    let token = null;
    if (source != null) {
      token = this._resolveSourceToken(source);
      if (!token) return { ...result, reason: "source-not-found" };
      const sourceDocument = DistanceTools.documentof(token);
      if (sourceDocument?.parent?.id && sourceDocument.parent.id !== scene.id) {
        return { ...result, reason: "scene-mismatch" };
      }
    } else if (modeValue === "geometry") {
      return { ...result, reason: "source-not-found" };
    }
    result.tokenId = DistanceTools.documentof(token)?.id ?? undefined;

    const resolved = this._resolveTarget(target, scene);
    result.targetType = resolved.type;
    if (!resolved.document) return { ...result, reason: resolved.reason ?? "target-not-found" };
    if (resolved.reason) return { ...result, reason: resolved.reason };

    if (modeValue === "geometry") {
      if (!DistanceTools.documentof(token)) return { ...result, reason: "source-not-found" };
      const geometryTarget = resolved.placeable ?? resolved.document;
      if (game.settings.get(CONSTANTS.MODULE_ID, "autoCheckElevationByDefault")) {
        const res = checkElevation(token, geometryTarget);
        if (!res) return { ...result, reason: "elevation", maxDistance };
      }
      const distance = DistanceTools.measure(geometryTarget, token, {
        closestPoint: true,
        includez: true,
        useGrid: useGrid,
      });
      if (distance === undefined) return { ...result, reason: "unsupported-target", maxDistance };
      const reachable = distance <= maxDistance;
      return {
        ...result,
        reachable,
        reason: reachable ? "reachable" : "out-of-range",
        distance,
        maxDistance,
      };
    }

    if (resolved.type === "Wall" && resolved.placeable?.wall) {
      const evaluation = DoorsReach.evaluate(token, resolved.placeable, { maxDistance, useGrid, userId });
      if (shouldNotify) DoorsReach.notify(evaluation);
      return this._toReachResult(result, evaluation);
    }
    const entry = reachByType[resolved.type];
    if (!entry) return { ...result, reason: "unsupported-target" };
    if (!resolved.placeable) return { ...result, reason: "target-not-found" };
    const [, reach] = entry;
    const evaluation = reach.evaluate(token, resolved.placeable, { maxDistance, useGrid, userId });
    if (shouldNotify) reach.notify(evaluation);
    return this._toReachResult(result, evaluation);
  },

  /**
   * Resolve a target descriptor to its document and rendered object on the viewed scene.
   * @param {TargetQuery} query - Target object, lookup string or descriptor.
   * @param {{scene?: ReachScene}} [options] - Scene whose embedded documents are searched.
   * @returns {{document: ReachDocument, placeable: ReachTarget | undefined, type: string} | undefined} The resolved target, or undefined when it cannot be resolved.
   */
  findTarget(query, options = {}) {
    const scene = options.scene ?? globalThis.canvas?.scene;
    if (!scene) return undefined;
    const resolved = this._resolveTarget(query, scene);
    if (!resolved.document) return undefined;
    return { document: resolved.document, placeable: resolved.placeable, type: resolved.type };
  },

  /**
   * Asynchronous positional adapter for isReachable.
   * @param {[token: ReachToken, target: ReachTarget, maxDistance?: number, useGrid?: boolean, userId?: string]} inAttributes - Positional arguments in the same order as the synchronous method.
   * @returns {Promise<boolean>}
   */
  async isReachableArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachable | inAttributes must be of type array");
    }
    const [token, placeableObject, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachable(token, placeableObject, maxDistance, useGrid, userId);
    return result;
  },

  /**
   * Asynchronous positional adapter for isReachableByTag.
   * @param {[token: ReachToken, target: string, maxDistance?: number, useGrid?: boolean, userId?: string]} inAttributes - Positional arguments in the same order as the synchronous method.
   * @returns {Promise<boolean>}
   */
  async isReachableByTagArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachableByTag | inAttributes must be of type array");
    }
    const [token, tag, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachableByTag(token, tag, maxDistance, useGrid, userId);
    return result;
  },

  /**
   * Asynchronous positional adapter for isReachableById.
   * @param {[token: ReachToken, target: string, maxDistance?: number, useGrid?: boolean, userId?: string]} inAttributes - Positional arguments in the same order as the synchronous method.
   * @returns {Promise<boolean>}
   */
  async isReachableByIdArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachableById | inAttributes must be of type array");
    }
    const [token, placeableObjectId, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachableById(token, placeableObjectId, maxDistance, useGrid, userId);
    return result;
  },

  /**
   * Asynchronous positional adapter for isReachableByIdOrName.
   * @param {[token: ReachToken, target: string, maxDistance?: number, useGrid?: boolean, userId?: string]} inAttributes - Positional arguments in the same order as the synchronous method.
   * @returns {Promise<boolean>}
   */
  async isReachableByIdOrNameArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachableByIdOrName | inAttributes must be of type array");
    }
    const [token, placeableObjectIdOrName, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachableByIdOrName(token, placeableObjectIdOrName, maxDistance, useGrid, userId);
    return result;
  },

  /**
   * Use the first case-insensitive match from the tag integration and apply its type-specific reach rules.
   * @param {ReachToken} token - Rendered source token whose reach is being evaluated.
   * @param {string} tag - Tag used to select the first matching placeable.
   * @param {number} [maxDistance] - Positive range override. A positive target flag takes precedence. Zero uses the configured range.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - ID of the user whose selection and GM settings apply. Defaults to the current user.
   * @returns {boolean}
   */
  isReachableByTag(token, tag, maxDistance = 0, useGrid = false, userId = undefined) {
    if (!game.modules.get(CONSTANTS.TAGGER_MODULE_ID)?.active) {
      Logger.warn(
        `The module '${CONSTANTS.TAGGER_MODULE_ID}' is not active can't use the API 'isReachableByTag'`,
        true,
      );
      return false;
    } else {
      const placeableObjects = globalThis.Tagger?.getByTag(tag, { caseInsensitive: true }) || undefined;
      if (!placeableObjects?.length) {
        return false;
      }
      return this.isReachable(token, placeableObjects[0], maxDistance, useGrid, userId);
    }
  },

  /**
   * Look up the embedded document by its exact ID and apply its type-specific reach rules.
   * @param {ReachToken} token - Rendered source token whose reach is being evaluated.
   * @param {string} placeableObjectId - Exact embedded document ID on the viewed scene.
   * @param {number} [maxDistance] - Positive range override. A positive target flag takes precedence. Zero uses the configured range.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - ID of the user whose selection and GM settings apply. Defaults to the current user.
   * @returns {boolean}
   */
  isReachableById(token, placeableObjectId, maxDistance = 0, useGrid = false, userId = undefined) {
    // const sceneId = canvas.scene?.id;
    const objects = this._getObjectsFromScene(canvas.scene);
    const object = objects.find((obj) => obj.id === placeableObjectId);
    if (!object) {
      Logger.warn(
        `No placeable object find for the id '${placeableObjectId}' can't use the API 'isReachableById'`,
        true,
      );
      return false;
    }
    return this.isReachable(token, object, maxDistance, useGrid, userId);
  },

  /**
   * Look up the first matching ID, name, label, text or journal entry and apply its type-specific reach rules.
   * @param {ReachToken} token - Rendered source token whose reach is being evaluated.
   * @param {string} placeableObjectIdOrName - ID, name, label, text or journal entry ID, matched case-insensitively.
   * @param {number} [maxDistance] - Positive range override. A positive target flag takes precedence. Zero uses the configured range.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - ID of the user whose selection and GM settings apply. Defaults to the current user.
   * @returns {boolean}
   */
  isReachableByIdOrName(token, placeableObjectIdOrName, maxDistance = 0, useGrid = false, userId = undefined) {
    // const sceneId = canvas.scene?.id;
    const objects = this._getObjectsFromScene(canvas.scene);
    const object = this._retrieveFromIdOrName(objects, placeableObjectIdOrName);
    if (!object) {
      Logger.warn(
        `No placeable object find for the id '${placeableObjectIdOrName}' can't use the API 'isReachableByIdOrName'`,
        true,
      );
      return false;
    }
    return this.isReachable(token, object, maxDistance, useGrid, userId);
  },

  /**
   * Evaluate a target on the viewed scene with the range and GM rules of its type.
   * @param {ReachToken} token - Rendered source token whose reach is being evaluated.
   * @param {ReachTarget} placeableObject - Target document, rendered placeable or door control on the viewed scene.
   * @param {number} [maxDistance] - Positive range override. A positive target flag takes precedence. Zero uses the configured range.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - ID of the user whose selection and GM settings apply. Defaults to the current user.
   * @returns {boolean}
   */
  isReachable(token, placeableObject, maxDistance = 0, useGrid = false, userId = undefined) {
    const sourceSceneId = DistanceTools.documentof(token)?.parent?.id;
    if (sourceSceneId && sourceSceneId !== canvas.scene?.id) return false;
    const doc = DistanceTools.documentof(placeableObject);
    if (!doc || (doc.parent?.id && doc.parent.id !== canvas.scene?.id)) return false;
    if (doc.documentName === "Wall") {
      const door = canvas.controls?.doors?.children?.find((control) => control.wall?.id === doc.id);
      if (door) return DoorsReach.globalInteractionDistance(token, door, false, maxDistance, useGrid, userId);
    }
    const entry = reachByType[doc.documentName];
    if (!entry) return false;
    const [layer, reach] = entry;
    const target = canvas[layer]?.placeables?.find((object) => object.id === doc.id);
    return Boolean(target && reach.globalInteractionDistance(token, target, maxDistance, useGrid, userId));
  },

  /**
   * Use the first case-insensitive match from the tag integration and measure the supplied range.
   * @param {ReachTarget} placeableObjectSource - Scene document or rendered placeable from which to measure.
   * @param {string} tag - Tag used to select the first matching placeable.
   * @param {number} [maxDistance] - Maximum distance to allow, including zero for contact in scene units.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - Accepted for compatibility with the type-specific methods.
   * @returns {boolean}
   */
  isReachableByTagUniversal(placeableObjectSource, tag, maxDistance = 0, useGrid = false, userId = undefined) {
    if (!game.modules.get(CONSTANTS.TAGGER_MODULE_ID)?.active) {
      Logger.warn(
        `The module '${CONSTANTS.TAGGER_MODULE_ID}' is not active can't use the API 'isReachableByTagUniversal'`,
        true,
      );
      return false;
    } else {
      const placeableObjects = globalThis.Tagger?.getByTag(tag, { caseInsensitive: true }) || undefined;
      if (!placeableObjects?.length) {
        return false;
      }
      return this.isReachableUniversal(placeableObjectSource, placeableObjects[0], maxDistance, useGrid, userId);
    }
  },

  /**
   * Look up the embedded document by its exact ID and measure the supplied range.
   * @param {ReachTarget} placeableObjectSource - Scene document or rendered placeable from which to measure.
   * @param {string} placeableObjectId - Exact embedded document ID on the viewed scene.
   * @param {number} [maxDistance] - Maximum distance to allow, including zero for contact in scene units.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - Accepted for compatibility with the type-specific methods.
   * @returns {boolean}
   */
  isReachableByIdUniversal(
    placeableObjectSource,
    placeableObjectId,
    maxDistance = 0,
    useGrid = false,
    userId = undefined,
  ) {
    // const sceneId = canvas.scene?.id;
    const objects = this._getObjectsFromScene(canvas.scene);
    const object = objects.find((obj) => obj.id === placeableObjectId);
    if (!object) {
      Logger.warn(
        `No placeable object find for the id '${placeableObjectId}' can't use the API 'isReachableByIdUniversal'`,
        true,
      );
      return false;
    }
    return this.isReachableUniversal(placeableObjectSource, object, maxDistance, useGrid, userId);
  },

  /**
   * Look up the first matching ID, name, label, text or journal entry and measure the supplied range.
   * @param {ReachTarget} placeableObjectSource - Scene document or rendered placeable from which to measure.
   * @param {string} placeableObjectIdOrName - ID, name, label, text or journal entry ID, matched case-insensitively.
   * @param {number} [maxDistance] - Maximum distance to allow, including zero for contact in scene units.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [userId] - Accepted for compatibility with the type-specific methods.
   * @returns {boolean}
   */
  isReachableByIdOrNameUniversal(
    placeableObjectSource,
    placeableObjectIdOrName,
    maxDistance = 0,
    useGrid = false,
    userId = undefined,
  ) {
    // const sceneId = canvas.scene?.id;
    const objects = this._getObjectsFromScene(canvas.scene);
    const object = this._retrieveFromIdOrName(objects, placeableObjectIdOrName);
    if (!object) {
      Logger.warn(
        `No placeable object find for the id '${placeableObjectIdOrName}' can't use the API 'isReachableByIdOrNameUniversal'`,
        true,
      );
      return false;
    }
    return this.isReachableUniversal(placeableObjectSource, object, maxDistance, useGrid, userId);
  },

  /**
   * Compare the closest points of two scene objects against the caller's range.
   * @param {ReachTarget} placeableObjectSource - Scene document or rendered placeable from which to measure.
   * @param {ReachTarget} placeableObjectTarget - Scene document or rendered placeable at the other end of the measurement.
   * @param {number} [maxDistance] - Maximum distance to allow, including zero for contact in scene units.
   * @param {boolean} [useGrid] - Use grid counts when true and scene distance units when false.
   * @param {string} [_userId] - Accepted for compatibility with the type-specific methods.
   * @returns {boolean}
   */
  isReachableUniversal(
    placeableObjectSource,
    placeableObjectTarget,
    maxDistance = 0,
    useGrid = false,
    _userId = undefined,
  ) {
    if (!DistanceTools.documentof(placeableObjectSource) || !DistanceTools.documentof(placeableObjectTarget))
      return false;
    if (game.settings.get(CONSTANTS.MODULE_ID, "autoCheckElevationByDefault")) {
      const res = checkElevation(placeableObjectSource, placeableObjectTarget);
      if (!res) {
        Logger.warn(`The token '${placeableObjectSource.name}' is not on the elevation range of this placeable object`);
        return false;
      }
    }

    const canInteractB = DistanceTools.canInteract(placeableObjectTarget, placeableObjectSource, maxDistance, {
      closestPoint: true,
      includez: true,
      useGrid: useGrid,
    });
    if (!canInteractB) {
      const tokenName = getCharacterName(placeableObjectSource);
      if (tokenName) {
        interactionFailNotification(
          Logger.i18nFormat(`${CONSTANTS.MODULE_ID}.doorNotInReachFor`, {
            tokenName: tokenName,
          }),
        );
      } else {
        interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.doorNotInReach`));
      }
    }
    return canInteractB;
  },

  // ==========================================
  // UTILITY
  // ==========================================

  /**
   * Enumerate the scene collections searched by ID and name.
   * @param {ReachScene} scene - Scene whose embedded documents are searched.
   * @returns {ReachDocument[]}
   */
  _getObjectsFromScene(scene) {
    return ["tokens", "lights", "sounds", "templates", "tiles", "walls", "drawings", "notes", "stairways"].flatMap(
      (key) => Array.from(scene?.[key] ?? []),
    );
  },

  /**
   * Find the first match in ID, name, label, text and journal-entry order.
   * @param {ReachDocument[]} placeables - Documents in the order to search.
   * @param {string} IdOrName - Case-insensitive value to match.
   * @returns {ReachDocument | undefined}
   */
  _retrieveFromIdOrName(placeables, IdOrName) {
    if (typeof IdOrName !== "string" || !IdOrName) return undefined;
    const expected = IdOrName.toLowerCase();
    for (const key of ["id", "name", "label", "text", "entryId"]) {
      const match = placeables?.find(
        (object) => typeof object?.[key] === "string" && object[key].toLowerCase() === expected,
      );
      if (match) return match;
    }
  },

  /**
   * Resolve a rendered token, token document or token ID on the viewed scene.
   * @param {ReachToken | ReachDocument | string} source - Source supplied by the caller.
   * @returns {ReachToken | ReachDocument | null}
   */
  _resolveSourceToken(source) {
    if (typeof source === "string") {
      return (
        globalThis.canvas?.tokens?.placeables?.find((token) => token.id === source || token.document?.id === source) ??
        null
      );
    }
    if (source?.documentName === "Token") {
      return globalThis.canvas?.tokens?.placeables?.find((token) => token.document === source) ?? source;
    }
    if (source?.document?.documentName === "Token") return source;
    return null;
  },

  /**
   * Resolve a target descriptor or object on the viewed scene.
   * @param {TargetQuery} query - Target object, lookup string or descriptor.
   * @param {ReachScene} scene - Scene whose embedded documents are searched.
   * @returns {ResolvedTarget}
   */
  _resolveTarget(query, scene) {
    if (query == null) return { reason: "target-not-found" };
    if (typeof query === "string") {
      const document = this._retrieveFromIdOrName(this._getObjectsFromScene(scene), query);
      return document ? this._placeableForDocument(document, scene) : { reason: "target-not-found" };
    }
    if (typeof query !== "object") return { reason: "unsupported-target" };
    if (query.documentName || query.document || query.wall?.document) {
      const document = DistanceTools.documentof(query);
      return document ? this._placeableForDocument(document, scene, query) : { reason: "unsupported-target" };
    }
    if (typeof query.tag === "string") {
      if (!game.modules.get(CONSTANTS.TAGGER_MODULE_ID)?.active) return { reason: "tagging-unavailable" };
      const matches = globalThis.Tagger?.getByTag(query.tag, { caseInsensitive: true, sceneId: scene.id }) || [];
      if (!matches.length) return { reason: "target-not-found" };
      const document = DistanceTools.documentof(matches[0]);
      if (!document) return { reason: "unsupported-target" };
      return this._placeableForDocument(document, scene, matches[0]);
    }
    if (typeof query.id === "string") {
      const document = this._getObjectsFromScene(scene).find((object) => object.id === query.id);
      return document ? this._placeableForDocument(document, scene) : { reason: "target-not-found" };
    }
    if (typeof query.name === "string") {
      const document = this._retrieveFromIdOrName(this._getObjectsFromScene(scene), query.name);
      return document ? this._placeableForDocument(document, scene) : { reason: "target-not-found" };
    }
    return { reason: "unsupported-target" };
  },

  /**
   * Locate the rendered object evaluated for an embedded document.
   * @param {ReachDocument} document - Embedded document of the target.
   * @param {ReachScene} scene - Scene that owns the lookup.
   * @param {ReachTarget} [provided] - Object supplied by the caller, used when it is already rendered.
   * @returns {ResolvedTarget}
   */
  _placeableForDocument(document, scene, provided) {
    const type = document.documentName;
    if (document.parent?.id && document.parent.id !== scene?.id) {
      return { type, reason: "scene-mismatch" };
    }
    const viewed = globalThis.canvas?.scene === scene;
    if (viewed && type === "Wall") {
      const door = globalThis.canvas?.controls?.doors?.children?.find((control) => control.wall?.id === document.id);
      if (door) return { document, placeable: door, type };
      if (provided?.wall) return { document, placeable: provided, type };
    }
    const entry = reachByType[type];
    if (!entry) return { document, type, reason: "unsupported-target" };
    const [layer] = entry;
    const placeable =
      (viewed ? globalThis.canvas[layer]?.placeables?.find((object) => object.id === document.id) : undefined) ??
      (provided?.document ? provided : undefined);
    return { document, placeable, type };
  },

  /**
   * Combine the query envelope with a policy evaluation.
   * @param {ReachResult} result - Query fields resolved before the evaluation.
   * @param {ReachEvaluation} evaluation - Result returned by a target policy.
   * @returns {ReachResult}
   */
  _toReachResult(result, evaluation) {
    return {
      ...result,
      reachable: evaluation.reachable,
      reason: evaluation.reason,
      distance: evaluation.distance,
      maxDistance: evaluation.range,
      tokenId: DistanceTools.documentof(evaluation.token)?.id ?? result.tokenId,
    };
  },
};

export default API;
