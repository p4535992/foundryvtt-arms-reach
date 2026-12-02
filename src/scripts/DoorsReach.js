import { checkElevation, getCharacterName, isRealNumber } from "./lib/lib.js";

import {
  getReachContext,
  getFirstPlayerToken,
  isFocusOnCanvas,
  interactionFailNotification,
} from "./ArmsReachHelper.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/Logger.js";
import DistanceTools from "./lib/DistanceTools.js";

export const DoorsReach = {
  globalInteractionDistance: function (
    selectedToken,
    targetPlaceableObject,
    isRightHanler = false,
    maxDistance = 0,
    useGrid = false,
    userId = undefined,
  ) {
    const { isGM, selectedCount } = getReachContext(userId, selectedToken);
    // Check if no token is selected and you are the GM avoid the distance calculation
    if (
      (selectedCount === 0 && isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnDoors") && isGM)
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

    let globalInteraction =
      maxDistance && isRealNumber(maxDistance) && maxDistance > 0
        ? maxDistance
        : game.settings.get(CONSTANTS.MODULE_ID, "doorInteractionMeasurement");
    let range =
      //foundry.utils.getProperty(targetPlaceableObject, `flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}`) || 0;
      targetPlaceableObject.wall?.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) || 0;

    globalInteraction = range > 0 ? range : globalInteraction;
    // Sets the global maximum interaction distance
    // Global interaction distance control. Replaces prototype function of DoorControl. Danger...
    // if (globalInteraction > 0) {
    // Check distance
    if (!isGM || (isGM && game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnDoors"))) {
      if (!selectedToken) {
        interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.noCharacterSelected`));
        return false;
      } else {
        if (isGM && isRightHanler) {
          return true;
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
                Logger.i18nFormat(`${CONSTANTS.MODULE_ID}.doorNotInReachFor`, {
                  tokenName: tokenName,
                }),
              );
            } else {
              interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.doorNotInReach`));
            }
          }
          return canInteractB;
        }
        // END MOD ABD 4535992
      }
    } else if (isGM) {
      return true;
    }
    return false;
    // } else {
    //     return false;
    // }
  },

  ifStuckInteract: function (key, offsetx, offsety) {
    if (!isFocusOnCanvas()) {
      return;
    }
    const character = getFirstPlayerToken();
    if (!character) {
      return;
    }

    if (
      (Date.now() - ArmsReachVariables.lastData[key]) / 1000 >
      1
      // game.settings.get(CONSTANTS.MODULE_ID, "hotkeyDoorInteractionDelay")
    ) {
      ArmsReachVariables.lastData.x = character.x;
      ArmsReachVariables.lastData.y = character.y;
      ArmsReachVariables.lastData[key] = Date.now();
      return;
    }

    // See if character is stuck
    if (character.x === ArmsReachVariables.lastData.x && character.y === ArmsReachVariables.lastData.y) {
      DoorsReach.interactWithNearestDoor(character, offsetx, offsety);
    }
  },

  /**
   * Interact with door
   */
  interactWithNearestDoor: function (token) {
    if (!token) {
      token = getFirstPlayerToken();
    }
    if (!token) {
      return null;
    }
    // Max distance definition
    // const gridSize = canvas.dimensions?.size;

    // Shortest dist
    let closestDoor = null; // is a doorcontrol
    for (let i = 0; i < canvas.scene?.walls.contents.length; i++) {
      const wall = canvas.scene?.walls.contents[i];

      if (wall.door > 0) {
        const door = canvas.controls?.doors?.children.find((pixiDisplayObject) => {
          return pixiDisplayObject.wall.id === wall.id;
        });
        // if (!door.visible) {
        //   continue;
        // }
        if (!door) continue;
        let globalInteraction = game.settings.get(CONSTANTS.MODULE_ID, "doorInteractionMeasurement");
        let range = wall.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) || 0;
        globalInteraction = range > 0 ? range : globalInteraction;

        if (game.settings.get(CONSTANTS.MODULE_ID, "autoCheckElevationByDefault")) {
          const res = checkElevation(token, wall);
          if (!res) {
            Logger.warn(
              `The token '${getCharacterName(token)}' is not on the elevation range of this placeable object`,
            );
            return false;
          }
        }

        const canInteractB = DistanceTools.canInteract(door, token, globalInteraction, {
          closestPoint: true,
          includez: true,
          useGrid: false,
        });
        if (canInteractB) {
          closestDoor = door;
          break;
        }
      }
    }

    // Operate the door
    if (closestDoor) {
      const interact = closestDoor._onMouseDown ?? closestDoor._onClickLeft;
      return interact?.call(closestDoor, { button: 0, stopPropagation() {} });
    } else {
      const tokenName = getCharacterName(token);

      if (tokenName) {
        interactionFailNotification(
          Logger.i18nFormat(`${CONSTANTS.MODULE_ID}.doorNotFoundInReachFor`, { tokenName: tokenName }),
        );
      } else {
        interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.doorNotFoundInReach`));
      }
    }
  },
};

export class ArmsReachVariables {
  static door_interaction_lastTime = 0;
  static door_interaction_keydown = false;
  static door_interaction_cameraCentered = false;

  static weapon_interaction_lastTime = 0;
  static weapon_interaction_keydown = false;
  static weapon_interaction_cameraCentered = false;

  static grace_distance = 2.5;

  static lastData = {
    pixiDisplayObject: 0.0,
    y: 0.0,
    up: 0,
    down: 0,
    left: 0,
    right: 0,
  };
}
