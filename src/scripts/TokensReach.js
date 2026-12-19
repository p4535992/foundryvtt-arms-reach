/**
 * Apply reach rules to tokens.
 * @module
 */

/** @import { Placeable, ReachEvaluation, ReachPolicy, ReachToken } from "./types.js" */

import { evaluateReach, notifyReachFailure } from "./reach-rules.js";
import CONSTANTS from "./constants.js";

/** Token settings and messages. @type {ReachPolicy} */
const policy = {
  settingKey: "tokenInteractionMeasurement",
  gmSettingKey: "globalInteractionDistanceForGMOnTokens",
  notInReachKey: "tokensNotInReach",
  notInReachForKey: "tokensNotInReachFor",
  rangeOf: (target) => target.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE),
};

/** Reach policy for tokens. */
export const TokensReach = {
  /**
   * Evaluate the configured tokens range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {Placeable} targetPlaceableObject
   * @param {{maxDistance?: number, useGrid?: boolean, userId?: string}} [options]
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
   * Apply the configured tokens range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {Placeable} targetPlaceableObject
   * @param {number} [maxDistance]
   * @param {boolean} [useGrid]
   * @param {string} [userId]
   * @param {boolean} [silent] - Suppress feedback while previewing the same reach rules.
   * @returns {boolean}
   */
  globalInteractionDistance: function (
    selectedToken,
    targetPlaceableObject,
    maxDistance = 0,
    useGrid = false,
    userId = undefined,
    silent = false,
  ) {
    const evaluation = TokensReach.evaluate(selectedToken, targetPlaceableObject, { maxDistance, useGrid, userId });
    if (!silent) TokensReach.notify(evaluation);
    return evaluation.reachable;
  },
};
