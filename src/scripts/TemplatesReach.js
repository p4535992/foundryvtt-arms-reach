/**
 * Apply reach rules to templates.
 * @module
 */

/** @import { Placeable, ReachToken } from "./types.js" */

import { checkElevation, getCharacterName, isRealNumber } from "./lib/lib.js";
import { getReachContext, getFirstPlayerToken, interactionFailNotification } from "./ArmsReachHelper.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/Logger.js";
import DistanceTools from "./lib/DistanceTools.js";

/** Reach policy for templates. */
export const TemplatesReach = {
  /**
   * Apply the configured templates range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {Placeable} targetPlaceableObject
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
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnTemplates") && isGM)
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
    // let isOwned = false;
    if (!selectedToken) {
      selectedToken = getFirstPlayerToken();
      // if (character) {
      // 	isOwned = true;
      // }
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
        : game.settings.get(CONSTANTS.MODULE_ID, "templateInteractionMeasurement");
    let range =
      //foundry.utils.getProperty(targetPlaceableObject, `flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}`) || 0;
      targetPlaceableObject.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) || 0; //not sure of the .document. is necessary here
    globalInteraction = range > 0 ? range : globalInteraction;
    // Global interaction distance control. Replaces prototype function of Stairways. Danger...
    // if (globalInteraction > 0) {
    // Check distance
    //let character:Token = getFirstPlayerToken();
    if (
      !isGM ||
      (isGM &&
        // && game.settings.get(CONSTANTS.MODULE_ID, 'globalInteractionDistanceForGM')
        game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnTemplates"))
    ) {
      if (!selectedToken) {
        interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.noCharacterSelectedForTemplate`));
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
              Logger.i18nFormat(`${CONSTANTS.MODULE_ID}.templatesNotInReachFor`, {
                tokenName: tokenName,
              }),
            );
          } else {
            interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.templatesNotInReach`));
          }
        }
        return canInteractB;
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
