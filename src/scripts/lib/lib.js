/**
 * Resolve scene objects and measure elevation.
 * @module
 */

/** @import { ReachScene, ReachTarget, ReachToken } from "../types.js" */

// =============================
// Module Generic function
// =============================

/**
 * Check whether a GM is connected to this world.
 * @returns {boolean}
 */
export function isGMConnected() {
  return Array.from(game.users).find((user) => user.isGM && user.active) ? true : false;
}

/**
 * Wait for a delay in milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// =========================================================================================

/**
 * Read the elevation interval used by the active height integration.
 * @param {ReachTarget} placeableObject
 * @returns {{rangeBottom: number, rangeTop: number}}
 */
export function _getElevationRangePlaceableObject(placeableObject) {
  let base = placeableObject;
  base = base.document ?? base;
  // Integration with levels and wall height module
  let rangeElevation;
  if (base.documentName === "Wall") {
    rangeElevation = {
      rangeBottom: base.flags?.["wall-height"]?.bottom ?? -Infinity,
      rangeTop: base.flags?.["wall-height"]?.top ?? Infinity,
    };
  } else if (base.documentName === "Token") {
    rangeElevation = {
      rangeBottom: base.elevation,
      rangeTop: base.elevation,
    };
  } else {
    const rangeBottom = base.flags?.levels?.rangeBottom ?? -Infinity;
    const rangeTop = base.flags?.levels?.rangeTop ?? Infinity;
    rangeElevation = { rangeBottom, rangeTop };
  }
  return rangeElevation;
}

/**
 * Read the lower elevation for a target.
 * @param {ReachTarget} placeableObject
 * @returns {number}
 */
export function getElevationPlaceableObject(placeableObject) {
  let rangeElevation = _getElevationRangePlaceableObject(placeableObject);
  return rangeElevation.rangeBottom;
}

/**
 * Test whether the source elevation permits the interaction.
 * @param {ReachTarget} documentOrPlaceableSource
 * @param {ReachTarget} documentOrPlaceableTarget
 * @returns {boolean}
 */
export function checkElevation(documentOrPlaceableSource, documentOrPlaceableTarget) {
  const docSource = documentOrPlaceableSource?.document ?? documentOrPlaceableSource;
  const docTarget =
    documentOrPlaceableTarget?.wall?.document ?? documentOrPlaceableTarget?.document ?? documentOrPlaceableTarget;
  if (!docSource || !docTarget) return false;
  const elevationSource = getElevationPlaceableObject(docSource);
  const elevationTarget = getElevationPlaceableObject(docTarget);
  // Levels module support
  if (game.modules.get("levels")?.active) {
    const elevationRangeTarget = _getElevationRangePlaceableObject(docTarget);
    const rangeBottom = elevationRangeTarget.rangeBottom ?? -Infinity;
    const rangeTop = elevationRangeTarget.rangeTop ?? Infinity;
    return elevationSource >= rangeBottom && elevationSource <= rangeTop;
  } else {
    return elevationSource >= elevationTarget;
  }
}

/**
 * Convert the token's line-of-sight height to grid distance.
 * @param {ReachToken} token
 * @returns {number}
 */
export function getTokenHeightPatched(token) {
  // Why i need to this with the levels module ???
  return (
    ((token.losHeight ?? token.document.elevation + 0.00001) - token.document.elevation) /
    canvas.scene.dimensions.distance
  );
}

// =============================
// Module specific function
// =============================

/**
 * Look up a rendered token on the current canvas.
 * @param {string} id
 * @returns {ReachToken | undefined}
 */
export function getTokenByTokenID(id) {
  // return await game.scenes.active.tokens.find( x => {return x.id === id});
  return canvas.tokens?.placeables.find((x) => {
    return x.id === id;
  });
}

/**
 * Look up a rendered token on the current canvas.
 * @param {string} name
 * @returns {ReachToken | undefined}
 */
export function getTokenByTokenName(name) {
  // return await game.scenes.active.tokens.find( x => {return x._name === name});
  return canvas.tokens?.placeables.find((x) => {
    return x.name === name;
  });
  // return canvas.tokens.placeables.find( x => { return x.id == game.user.id});
}

/**
 * Resolve a display name from a token or its actor.
 * @param {ReachTarget} token
 * @returns {string}
 */
export const getCharacterName = function (token) {
  let tokenName = "";
  if (token.actor && token.actor.name) {
    tokenName = token.actor.name;
  } else if (token.name) {
    tokenName = token.name;
  } else if (token.document?.actorId) {
    tokenName = game.actors?.get(token.document?.actorId)?.name;
  }
  return tokenName;
};

/**
 * Resolve the scene containing a token or document.
 * @param {ReachTarget} pToken
 * @returns {ReachScene | undefined}
 */
export function sceneof(pToken) {
  let vscene = pToken.scene;

  if (!vscene) {
    //for FVTT v10
    if (canvas.scene.tokens.get(pToken.id)) {
      return canvas.scene;
    } else {
      return game.scenes.find((vscene) => vscene.tokens.get(pToken.id));
    }
  }

  return vscene;
}

/**
 * Identify finite numeric inputs.
 * @param {unknown} inNumber
 * @returns {boolean}
 */
export function isRealNumber(inNumber) {
  return !isNaN(inNumber) && typeof inNumber === "number" && isFinite(inNumber);
}
