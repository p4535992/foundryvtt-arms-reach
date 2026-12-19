/**
 * Apply reach rules to notes.
 * @module
 */

/** @import { Placeable, ReachEvaluation, ReachPolicy, ReachToken } from "./types.js" */

import { evaluateReach, notifyReachFailure } from "./reach-rules.js";
import CONSTANTS from "./constants.js";

/** Note settings and messages. @type {ReachPolicy} */
const policy = {
  settingKey: "noteInteractionMeasurement",
  gmSettingKey: "globalInteractionDistanceForGMOnNotes",
  notInReachKey: "notesNotInReach",
  notInReachForKey: "notesNotInReachFor",
  rangeOf: (target) => target.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE),
};

/** Reach policy for notes. */
export const NotesReach = {
  /**
   * Evaluate the configured notes range, object override and GM selection rules.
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
   * Apply the configured notes range, object override and GM selection rules.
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
    const evaluation = NotesReach.evaluate(selectedToken, targetPlaceableObject, { maxDistance, useGrid, userId });
    if (!silent) NotesReach.notify(evaluation);
    return evaluation.reachable;
  },
};
