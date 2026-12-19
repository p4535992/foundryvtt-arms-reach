/**
 * Evaluate the reach rules shared by every target type.
 * @module
 */

/** @import { ReachEvaluation, ReachPolicy, ReachTarget, ReachToken } from "./types.js" */

import { checkElevation, getCharacterName, isRealNumber } from "./lib/lib.js";
import { getReachContext, getFirstPlayerToken, interactionFailNotification } from "./arms-reach-helper.js";
import CONSTANTS from "./constants.js";
import Logger from "./lib/reach-logger.js";
import DistanceTools from "./lib/distance-tools.js";

/**
 * Apply the configured range, per-target override and GM selection rules.
 * @param {ReachPolicy} policy - Target-specific settings and messages.
 * @param {ReachToken | null} selectedToken - Source token, or null to use the configured fallback.
 * @param {ReachTarget} targetPlaceableObject - Target evaluated by the policy.
 * @param {{maxDistance?: number, useGrid?: boolean, userId?: string, rightHand?: boolean}} [options] - Range overrides, caller identity and door side.
 * @returns {ReachEvaluation}
 */
export function evaluateReach(policy, selectedToken, targetPlaceableObject, options = {}) {
  const { maxDistance = 0, useGrid = false, userId = undefined, rightHand = false } = options;
  const { isGM, selectedCount } = getReachContext(userId, selectedToken);
  // Check if no token is selected and you are the GM avoid the distance calculation
  if ((selectedCount === 0 && isGM) || (!game.settings.get(CONSTANTS.MODULE_ID, policy.gmSettingKey) && isGM)) {
    return { reachable: true, reason: "gm-bypass", token: selectedToken };
  }
  if (selectedCount > 1) {
    if (isGM) return { reachable: true, reason: "gm-bypass", token: selectedToken };
    return { reachable: false, reason: "multiple-selected", token: selectedToken };
  }
  if (!selectedToken) {
    selectedToken = getFirstPlayerToken();
  }
  if (!selectedToken) {
    if (isGM) return { reachable: true, reason: "gm-bypass", token: selectedToken };
    return { reachable: false, reason: "no-token", token: selectedToken };
  }
  if (isGM && rightHand) {
    return { reachable: true, reason: "gm-bypass", token: selectedToken };
  }

  // Sets the global maximum interaction distance
  let range =
    maxDistance && isRealNumber(maxDistance) && maxDistance > 0
      ? maxDistance
      : game.settings.get(CONSTANTS.MODULE_ID, policy.settingKey);
  const rangeFlag = policy.rangeOf(targetPlaceableObject) || 0;
  range = rangeFlag > 0 ? rangeFlag : range;

  if (!isGM || game.settings.get(CONSTANTS.MODULE_ID, policy.gmSettingKey)) {
    if (game.settings.get(CONSTANTS.MODULE_ID, "autoCheckElevationByDefault")) {
      const res = checkElevation(selectedToken, targetPlaceableObject);
      if (!res) {
        return { reachable: false, reason: "elevation", range, token: selectedToken };
      }
    }
    const distance = DistanceTools.measure(targetPlaceableObject, selectedToken, {
      closestPoint: true,
      includez: true,
      useGrid: useGrid,
    });
    const reachable = distance !== undefined && distance <= range;
    return {
      reachable,
      reason: reachable ? "reachable" : "out-of-range",
      range,
      distance,
      token: selectedToken,
    };
  }
  // GM with the per-type check disabled
  return { reachable: true, reason: "gm-bypass", range, token: selectedToken };
}

/**
 * Show the interactive feedback for a failed evaluation.
 * @param {ReachPolicy} policy - Target-specific settings and messages.
 * @param {ReachEvaluation} evaluation - Result returned by evaluateReach.
 * @returns {void}
 */
export function notifyReachFailure(policy, evaluation) {
  if (evaluation.reachable) return;
  if (evaluation.reason === "multiple-selected") {
    interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.warningNoSelectMoreThanOneToken`));
    return;
  }
  if (evaluation.reason === "elevation") {
    Logger.warn(`The token '${evaluation.token?.name}' is not on the elevation range of this placeable object`);
    return;
  }
  if (evaluation.reason === "out-of-range") {
    const tokenName = evaluation.token ? getCharacterName(evaluation.token) : "";
    if (tokenName) {
      interactionFailNotification(
        Logger.i18nFormat(`${CONSTANTS.MODULE_ID}.${policy.notInReachForKey}`, {
          tokenName: tokenName,
        }),
      );
    } else {
      interactionFailNotification(Logger.i18n(`${CONSTANTS.MODULE_ID}.${policy.notInReachKey}`));
    }
  }
}
