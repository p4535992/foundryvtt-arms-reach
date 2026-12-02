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

const API = {
  async isReachableArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachable | inAttributes must be of type array");
    }
    const [token, placeableObject, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachable(token, placeableObject, maxDistance, useGrid, userId);
    return result;
  },

  async isReachableByTagArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachableByTag | inAttributes must be of type array");
    }
    const [token, tag, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachableByTag(token, tag, maxDistance, useGrid, userId);
    return result;
  },

  async isReachableByIdArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachableById | inAttributes must be of type array");
    }
    const [token, placeableObjectId, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachableById(token, placeableObjectId, maxDistance, useGrid, userId);
    return result;
  },

  async isReachableByIdOrNameArr(...inAttributes) {
    if (!Array.isArray(inAttributes)) {
      throw Logger.error("isReachableByIdOrName | inAttributes must be of type array");
    }
    const [token, placeableObjectIdOrName, maxDistance, useGrid, userId] = inAttributes;
    const result = await this.isReachableByIdOrName(token, placeableObjectIdOrName, maxDistance, useGrid, userId);
    return result;
  },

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

  _getObjectsFromScene(scene) {
    return ["tokens", "lights", "sounds", "templates", "tiles", "walls", "drawings", "notes", "stairways"].flatMap(
      (key) => Array.from(scene?.[key] ?? []),
    );
  },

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
