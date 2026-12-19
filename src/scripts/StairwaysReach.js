/**
 * Apply reach rules to stairways.
 * @module
 */

/** @import { Placeable, ReachDocument, ReachEvaluation, ReachPolicy, ReachToken } from "./types.js" */

import { evaluateReach, notifyReachFailure } from "./reach-rules.js";
import CONSTANTS from "./constants.js";

/** Stairway settings and messages. @type {ReachPolicy} */
const policy = {
  settingKey: "stairwayInteractionMeasurement",
  gmSettingKey: "globalInteractionDistanceForGMOnStairways",
  notInReachKey: "stairwaysNotInReach",
  notInReachForKey: "stairwaysNotInReachFor",
  rangeOf: (target) =>
    target?.document?.getFlag?.(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) ||
    target?.getFlag?.(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) ||
    target?.flags?.[CONSTANTS.MODULE_ID]?.[CONSTANTS.FLAGS.RANGE],
};

/** Reach policy for stairways. */
export const StairwaysReach = {
  /**
   * Evaluate the configured stairways range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {Placeable | ReachDocument} targetPlaceableObject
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
   * Apply the configured stairways range, object override and GM selection rules.
   * @param {ReachToken | null} selectedToken
   * @param {Placeable | ReachDocument} targetPlaceableObject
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
    const evaluation = StairwaysReach.evaluate(selectedToken, targetPlaceableObject, { maxDistance, useGrid, userId });
    if (!silent) StairwaysReach.notify(evaluation);
    return evaluation.reachable;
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
