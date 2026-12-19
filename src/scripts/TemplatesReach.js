/**
 * Apply reach rules to templates.
 * @module
 */

/** @import { Placeable, ReachEvaluation, ReachPolicy, ReachToken } from "./types.js" */

import { evaluateReach, notifyReachFailure } from "./reach-rules.js";
import CONSTANTS from "./constants.js";

/** Template settings and messages. @type {ReachPolicy} */
const policy = {
  settingKey: "templateInteractionMeasurement",
  gmSettingKey: "globalInteractionDistanceForGMOnTemplates",
  notInReachKey: "templatesNotInReach",
  notInReachForKey: "templatesNotInReachFor",
  rangeOf: (target) => target.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE),
};

/** Reach policy for templates. */
export const TemplatesReach = {
  /**
   * Evaluate the configured templates range, object override and GM selection rules.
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
   * Apply the configured templates range, object override and GM selection rules.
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
    const evaluation = TemplatesReach.evaluate(selectedToken, targetPlaceableObject, { maxDistance, useGrid, userId });
    if (!silent) TemplatesReach.notify(evaluation);
    return evaluation.reachable;
  },
};
