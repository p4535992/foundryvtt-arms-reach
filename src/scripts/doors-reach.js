/**
 * Apply reach rules to doors.
 * @module
 */

/** @import { DoorControl, ReachEvaluation, ReachPolicy, ReachToken } from "./types.js" */

import { checkElevation, getCharacterName } from "./lib/lib.js";

import { getFirstPlayerToken, isFocusOnCanvas, interactionFailNotification } from "./arms-reach-helper.js";
import { evaluateReach, notifyReachFailure } from "./reach-rules.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/reach-logger.js";
import DistanceTools from "./lib/distance-tools.js";

/** Door settings and messages. @type {ReachPolicy} */
const policy = {
  settingKey: "doorInteractionMeasurement",
  gmSettingKey: "globalInteractionDistanceForGMOnDoors",
  notInReachKey: "doorNotInReach",
  notInReachForKey: "doorNotInReachFor",
  rangeOf: (target) => target.wall?.document?.getFlag?.(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE),
};

/** Reach policy for doors. */
export const DoorsReach = {
  /**
   * Evaluate the configured doors range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {DoorControl} targetPlaceableObject
   * @param {{maxDistance?: number, useGrid?: boolean, userId?: string, rightHand?: boolean}} [options]
   * @returns {ReachEvaluation}
   */
  evaluate: function (selectedToken, targetPlaceableObject, options = {}) {
    return evaluateReach(policy, selectedToken, targetPlaceableObject, options);
  },

  /**
   * Show the interactive feedback for a failed evaluation.
   * @param {ReachEvaluation} evaluation
   * @returns {void}
   */
  notify: function (evaluation) {
    notifyReachFailure(policy, evaluation);
  },

  /**
   * Apply the configured doors range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {DoorControl} targetPlaceableObject
   * @param {boolean} [isRightHanler]
   * @param {number} [maxDistance]
   * @param {boolean} [useGrid]
   * @param {string} [userId]
   * @param {boolean} [silent] - Suppress feedback while previewing the same reach rules.
   * @returns {boolean}
   */
  globalInteractionDistance: function (
    selectedToken,
    targetPlaceableObject,
    isRightHanler = false,
    maxDistance = 0,
    useGrid = false,
    userId = undefined,
    silent = false,
  ) {
    const evaluation = DoorsReach.evaluate(selectedToken, targetPlaceableObject, {
      maxDistance,
      useGrid,
      userId,
      rightHand: isRightHanler,
    });
    if (!silent) DoorsReach.notify(evaluation);
    return evaluation.reachable;
  },

  /**
   * Try a nearby door after repeated movement in the same direction.
   * @param {string} key
   * @param {number} offsetx
   * @param {number} offsety
   * @returns {void}
   */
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
   * Forward an interaction to the nearest visible door within its effective range.
   * @param {ReachToken | null} [token]
   * @returns {unknown}
   */
  interactWithNearestDoor: function (token) {
    if (!token) {
      token = getFirstPlayerToken();
    }
    if (!token) {
      return null;
    }
    const defaultRange = game.settings.get(CONSTANTS.MODULE_ID, "doorInteractionMeasurement");
    const checkHeight = game.settings.get(CONSTANTS.MODULE_ID, "autoCheckElevationByDefault");
    let closestDoor;
    let shortest = Infinity;
    for (const door of canvas.controls?.doors?.children ?? []) {
      const wall = door.wall?.document;
      if (!wall?.door || door.visible === false) continue;
      if (checkHeight && !checkElevation(token, door)) continue;
      const override = wall.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE);
      const range = override > 0 ? override : defaultRange;
      const distance = DistanceTools.distancebetween(door, token, { closestPoint: true, includez: true });
      if (distance <= range && distance < shortest) {
        closestDoor = door;
        shortest = distance;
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

/**
 * Track keyboard timing and movement state for door interaction.
 */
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
