import reachApi from "../reach-api.js";

export const reachActions = ["isReachable", "isReachableByTag", "isReachableById", "isReachableByIdOrName"];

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
