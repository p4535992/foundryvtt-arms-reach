/**
 * Encode and resolve reach queries using scene and document identifiers.
 * @module
 */

/** @import { ReachAction, ReachDocument, ReachPayload, ReachTarget, ReachToken } from "../types.js" */

import reachApi from "../reach-api.js";

/** Reach actions available in both the native and positional transports. */
export const reachActions = ["isReachable", "isReachableByTag", "isReachableById", "isReachableByIdOrName"];

/**
 * Normalize positional reach arguments to the ID-based query envelope.
 * @param {ReachToken | ReachDocument | string} token
 * @param {ReachTarget | string} target
 * @param {number} [maxDistance]
 * @param {boolean} [useGrid]
 * @returns {ReachPayload}
 */
export function reachPayload(token, target, maxDistance = 0, useGrid = false) {
  const tokenDocument = token?.document ?? token;
  const targetDocument = target?.wall?.document ?? target?.document ?? target;
  return {
    tokenId: tokenDocument?.id ?? tokenDocument,
    target: targetDocument?.id ?? targetDocument,
    sceneId: tokenDocument?.parent?.id ?? globalThis.canvas?.scene?.id ?? null,
    maxDistance,
    useGrid,
  };
}

/**
 * Run a native reach query against the receiving client's viewed scene.
 * @param {ReachAction} action
 * @param {ReachPayload} payload
 * @param {string} userId
 * @returns {boolean}
 */
export function queryReach(action, { sceneId, tokenId, target, maxDistance = 0, useGrid = false }, userId) {
  if (!canvas.scene || (sceneId != null && sceneId !== canvas.scene.id)) return false;
  const token = canvas.tokens?.get(tokenId);
  if (
    !token ||
    typeof target !== "string" ||
    !target ||
    !Number.isFinite(maxDistance) ||
    typeof useGrid !== "boolean"
  ) {
    return false;
  }
  const method = action === "isReachable" ? "isReachableById" : action;
  return reachApi[method](token, target, maxDistance, useGrid, userId);
}
