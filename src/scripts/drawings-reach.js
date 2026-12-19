/**
 * Apply reach rules to drawings.
 * @module
 */

/** @import { Placeable, ReachEvaluation, ReachPolicy, ReachToken } from "./types.js" */

import { evaluateReach, notifyReachFailure } from "./reach-rules.js";
import CONSTANTS from "./constants.js";

/** Drawing settings and messages. @type {ReachPolicy} */
const policy = {
  settingKey: "drawingInteractionMeasurement",
  gmSettingKey: "globalInteractionDistanceForGMOnDrawings",
  notInReachKey: "drawingsNotInReach",
  notInReachForKey: "drawingsNotInReachFor",
  rangeOf: (target) => target.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE),
};

/** Reach policy for drawings. */
export const DrawingsReach = {
  /**
   * Evaluate the configured drawings range, object override and GM selection rules.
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
   * Apply the configured drawings range, object override and GM selection rules.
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
    const evaluation = DrawingsReach.evaluate(selectedToken, targetPlaceableObject, { maxDistance, useGrid, userId });
    if (!silent) DrawingsReach.notify(evaluation);
    return evaluation.reachable;
  },
};
