/**
 * Apply reach rules to stairways.
 * @module
 */

/** @import { Placeable, ReachDocument, ReachToken } from "./types.js" */

import { checkElevation, getCharacterName, isRealNumber } from "./lib/lib.js";
import { getReachContext, getFirstPlayerToken, interactionFailNotification } from "./ArmsReachHelper.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/Logger.js";
import DistanceTools from "./lib/DistanceTools.js";

/** Reach policy for stairways. */
export const StairwaysReach = {
  /**
   * Apply the configured stairways range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {Placeable | ReachDocument} targetPlaceableObject
   * @param {number} [maxDistance]
   * @param {boolean} [useGrid]
   * @param {string} [userId]
   * @returns {boolean}
   */
  globalInteractionDistance: function (
    selectedToken,
    targetPlaceableObject,
    maxDistance = 0,
    useGrid = false,
    userId = undefined,
  ) {
    const { isGM, selectedCount } = getReachContext(userId, selectedToken);
    // Check if no token is selected and you are the GM avoid the distance calculation
    if (
      (selectedCount === 0 && isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnStairways") && isGM)
    ) {
      return true;
    }
    if (selectedCount > 1) {
      if (isGM) {
        return true;
      }
      interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.warningNoSelectMoreThanOneToken`));
      return false;
    }

    if (!selectedToken) {
      selectedToken = getFirstPlayerToken();
    }
    if (!selectedToken) {
      if (isGM) {
        return true;
      } else {
        return false;
      }
    }
    // Sets the global maximum interaction distance
    let globalInteraction =
      maxDistance && isRealNumber(maxDistance) && maxDistance > 0
        ? maxDistance
        : game.settings.get(CONSTANTS.MODULE_ID, "stairwayInteractionMeasurement");
    let range =
      //foundry.utils.getProperty(targetPlaceableObject, `flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}`) || 0;
      targetPlaceableObject?.document?.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) || // Placeable object with .document
      targetPlaceableObject?.getFlag?.(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) || // Document instance with .getFlag()
      targetPlaceableObject?.flags?.[CONSTANTS.MODULE_ID]?.[CONSTANTS.FLAGS.RANGE] || // Raw data object from hooks
      0;
    globalInteraction = range > 0 ? range : globalInteraction;
    // Global interaction distance control. Replaces prototype function of Stairways. Danger...
    // if (globalInteraction > 0) {
    // Check distance
    //let character:Token = getFirstPlayerToken();
    if (
      !isGM ||
      (isGM &&
        // && game.settings.get(CONSTANTS.MODULE_ID, 'globalInteractionDistanceForGM')
        game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnStairways"))
    ) {
      if (!selectedToken) {
        interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.noCharacterSelectedForStairway`));
        return false;
      } else {
        if (game.settings.get(CONSTANTS.MODULE_ID, "autoCheckElevationByDefault")) {
          const res = checkElevation(selectedToken, targetPlaceableObject);
          if (!res) {
            Logger.warn(`The token '${selectedToken.name}' is not on the elevation range of this placeable object`);
            return false;
          }
        }

        const canInteractB = DistanceTools.canInteract(targetPlaceableObject, selectedToken, globalInteraction, {
          closestPoint: true,
          includez: true,
          useGrid: useGrid,
        });
        if (!canInteractB) {
          const tokenName = getCharacterName(selectedToken);
          if (tokenName) {
            interactionFailNotification(
              Logger.i18nFormat(`${CONSTANTS.MODULE_ID}.stairwaysNotInReachFor`, {
                tokenName: tokenName,
              }),
            );
          } else {
            interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.stairwaysNotInReach`));
          }
        }
        return canInteractB;
        // END MOD ABD 4535992
      }
    } else if (isGM) {
      // DO NOTHING
      return true;
    }
    return false;
    // } else {
    //     return false;
    // }
  },
};

/**
 * Teleport interaction received from the stairway integration.
 */
export class Data {
  /** Scene containing the departure stairway. @type {string | undefined} */
  sourceSceneId;
  /** Departure endpoint data. @type {SourceData | undefined} */
  sourceData;
  /** IDs of the tokens selected for teleportation. @type {string[] | undefined} */
  selectedTokenId;
  /** Destination scene, or null for the current scene. @type {string | null | undefined} */
  targetSceneId;
  /** Destination endpoint data. @type {TargetData | undefined} */
  targetData;
  /** User who requested the interaction. @type {string | undefined} */
  userId;
}

/**
 * Destination stairway data supplied by the integration.
 */
export class TargetData {
  /** Partner scene identifier, or null for the current scene. @type {string | null | undefined} */
  scene;
  /** Name used to connect matching endpoints. @type {string | undefined} */
  name;
  /** Optional display label. @type {string | null | undefined} */
  label;
  /** Optional custom icon path. @type {string | null | undefined} */
  icon;
  /** Whether the endpoint is locked. @type {boolean | undefined} */
  disabled;
  /** Whether the endpoint is hidden from players. @type {boolean | undefined} */
  hidden;
  /** Whether an in-scene move is animated. @type {boolean | undefined} */
  animate;
  /** Horizontal canvas coordinate in pixels. @type {number | undefined} */
  x;
  /** Vertical canvas coordinate in pixels. @type {number | undefined} */
  y;
}

/**
 * Departure stairway data supplied by the integration.
 */
export class SourceData {
  /** Partner scene identifier, or null for the current scene. @type {string | null | undefined} */
  scene;
  /** Name used to connect matching endpoints. @type {string | undefined} */
  name;
  /** Optional display label. @type {string | null | undefined} */
  label;
  /** Optional custom icon path. @type {string | null | undefined} */
  icon;
  /** Whether the endpoint is locked. @type {boolean | undefined} */
  disabled;
  /** Whether the endpoint is hidden from players. @type {boolean | undefined} */
  hidden;
  /** Whether an in-scene move is animated. @type {boolean | undefined} */
  animate;
  /** Horizontal canvas coordinate in pixels. @type {number | undefined} */
  x;
  /** Vertical canvas coordinate in pixels. @type {number | undefined} */
  y;
}
