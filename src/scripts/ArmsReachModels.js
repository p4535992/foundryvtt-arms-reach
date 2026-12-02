/**
 * Data records for door interactions and legacy placeable measurements.
 * @module
 */

/**
 * Source, destination and caller of a door interaction.
 */
export class DoorData {
  /** Departure endpoint data. @type {DoorSourceData | undefined} */
  sourceData;
  /** ID of the selected or owned source token. @type {string | undefined} */
  selectedOrOwnedTokenId;
  /** Destination endpoint data. @type {DoorTargetData | undefined} */
  targetData;
  /** User who requested the interaction. @type {string | undefined} */
  userId;
}

/**
 * Destination metadata for a paired door.
 */
export class DoorTargetData {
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
 * Source metadata for a paired door.
 */
export class DoorSourceData {
  /** Partner scene identifier, or null for the current scene. @type {string | null | Record<string, never>} */
  scene = {};
  /** Name used to connect matching endpoints. @type {string} */
  name = "";
  /** Optional display label. @type {string | null} */
  label = "";
  /** Optional custom icon path. @type {string | null} */
  icon = "";
  /** Whether the endpoint is locked. @type {boolean} */
  disabled = false;
  /** Whether the endpoint is hidden from players. @type {boolean} */
  hidden = false;
  /** Whether an in-scene move is animated. @type {boolean} */
  animate = false;
  /** Horizontal canvas coordinate in pixels. @type {number} */
  x = 0;
  /** Vertical canvas coordinate in pixels. @type {number} */
  y = 0;
}

/**
 * Pixel geometry and document identity used by legacy distance helpers.
 */
export class ArmsreachData {
  /** Horizontal canvas coordinate in pixels. @type {number} */
  x = 0;
  /** Vertical canvas coordinate in pixels. @type {number} */
  y = 0;
  /** Width in pixels. @type {number} */
  w = 0;
  /** Height in pixels. @type {number} */
  h = 0;
  /** Foundry document type. @type {string} */
  documentName = "";
  /** Embedded document identifier. @type {string} */
  id = "";
  /** Horizontal center in pixels. @type {number} */
  centerX = 0;
  /** Vertical center in pixels. @type {number} */
  centerY = 0;
  /** Vertical position used by the distance helper. @type {number} */
  centerZ = 0;
  /** Underlying document or initial empty snapshot. @type {Partial<import("./types.js").ReachDocument>} */
  placeableObjectData = {};
}
