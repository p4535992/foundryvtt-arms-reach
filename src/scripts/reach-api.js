/**
 * Local and universal reach checks available to macros.
 * @module
 */

/** @import { ReachDocument, ReachScene, ReachTarget, ReachToken } from "./types.js" */

import { DoorsReach } from "./DoorsReach.js";
import { DrawingsReach } from "./DrawingsReach.js";
import { LightsReach } from "./LightsReach.js";
import { NotesReach } from "./NotesReach.js";
import { SoundsReach } from "./SoundsReach.js";
import { StairwaysReach } from "./StairwaysReach.js";
import { TilesReach } from "./TilesReach.js";
import { TokensReach } from "./TokensReach.js";
import { WallsReach } from "./WallsReach.js";
import { interactionFailNotification } from "./ArmsReachHelper.js";
import { checkElevation, getCharacterName } from "./lib/lib.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/Logger.js";
import DistanceTools from "./lib/DistanceTools.js";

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
};

export default API;
