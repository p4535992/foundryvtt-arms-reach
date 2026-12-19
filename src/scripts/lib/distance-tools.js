/**
 * Normalize scene geometry and measure distances between placeables.
 * @module
 */

/** @import { DistanceOptions, Footprint, HeightRange, ReachDocument, ReachTarget } from "../types.js" */

// All points passed to these helpers use scene distance units.
/**
 * Measure from a point to the nearest point of a finite segment.
 * @param {number[]} point
 * @param {number[]} segment
 * @returns {number}
 */
function pointToSegment([x, y], [ax, ay, bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lengthSquared)) : 0;
  return Math.hypot(x - ax - t * dx, y - ay - t * dy);
}

/**
 * Measure the shortest separation of two finite wall segments.
 * @param {number[]} a
 * @param {number[]} b
 * @returns {number}
 */
function segmentDistance(a, b) {
  /**
   * Return the signed cross product used for intersection testing.
   * @param {number[]} segment
   * @param {number} px
   * @param {number} py
   * @returns {number}
   */
  function side([x, y, endX, endY], px, py) {
    return (endX - x) * (py - y) - (endY - y) * (px - x);
  }
  if (side(a, b[0], b[1]) * side(a, b[2], b[3]) < 0 && side(b, a[0], a[1]) * side(b, a[2], a[3]) < 0) return 0;
  return Math.min(
    pointToSegment(a, b),
    pointToSegment(a.slice(2), b),
    pointToSegment(b, a),
    pointToSegment(b.slice(2), a),
  );
}

/**
 * Measure from a wall segment to another segment or footprint.
 * @param {number[]} segment
 * @param {Footprint} target
 * @returns {number}
 */
function wallDistance(segment, target) {
  if (target.segment) return segmentDistance(segment, target.segment);
  const left = target.x - target.width / 2;
  const right = target.x + target.width / 2;
  const top = target.y - target.height / 2;
  const bottom = target.y + target.height / 2;
  const [x, y] = segment;
  if (x >= left && x <= right && y >= top && y <= bottom) return 0;
  const edges = [
    [left, top, right, top],
    [right, top, right, bottom],
    [right, bottom, left, bottom],
    [left, bottom, left, top],
  ];
  return Math.min(...edges.map((edge) => segmentDistance(segment, edge)));
}

/**
 * Convert Foundry scene geometry to a common unit system for reach measurements.
 */
export default class DistanceTools {
  //a quick way to map dimensions to their specific [D]imensions [S]ize [K]eys
  static DSK = {
    x: "width",
    y: "height",
    z: "depth",
  };

  static DEGtoRAD = Math.PI / 180;

  /**
   * Convert horizontal bounds and wall endpoints to scene units.
   * @param {ReachDocument} ObjectDoc
   * @returns {Footprint}
   */
  static xyData(ObjectDoc) {
    const scene = ObjectDoc.parent;
    const xyScale = 1 / (scene?.dimensions?.distancePixels || 1);
    // Foundry 14 positions tiles at their texture anchor. Its shape supplies the world-space bounds.
    const bounds = ObjectDoc.documentName === "Tile" && ObjectDoc.shape?.bounds;
    if (bounds) {
      return {
        x: (bounds.x + bounds.width / 2) * xyScale,
        y: (bounds.y + bounds.height / 2) * xyScale,
        width: bounds.width * xyScale,
        height: bounds.height * xyScale,
      };
    }
    let data = {};

    if (ObjectDoc.c?.length === 4) {
      //for walls
      data.x = (ObjectDoc.c[0] + ObjectDoc.c[2]) / 2;
      data.y = (ObjectDoc.c[1] + ObjectDoc.c[3]) / 2;
      data.width = 0;
      data.height = 0;
      //data.width = Math.abs(ObjectDoc.c[2] - ObjectDoc.c[0]);
      //data.height = Math.abs(ObjectDoc.c[3] - ObjectDoc.c[1]);
    } else {
      for (let key of ["x", "y", "width", "height" /*, "rotation"*/]) {
        data[key] = ObjectDoc[key] ?? ObjectDoc.shape?.[key] ?? 0;
      }

      if (ObjectDoc.iconSize) {
        data.width = ObjectDoc.iconSize;
        data.height = ObjectDoc.iconSize;
      }
    }

    if (ObjectDoc.c?.length === 4) data.segment = Array.from(ObjectDoc.c, (value) => value * xyScale);
    let sizeScale = (ObjectDoc.documentName === "Token" ? scene?.dimensions?.distance : xyScale) ?? 1; //tokens need a different size scale factor
    let adjustxyz = !["Wall", "Note", "Stairway"].includes(ObjectDoc.documentName); //some document already use the middle point for xyz
    for (let key of ["x", "y"]) {
      data[key] = data[key] * xyScale;

      data[DistanceTools.DSK[key]] = data[DistanceTools.DSK[key]] * sizeScale;

      if (adjustxyz && data[DistanceTools.DSK[key]]) {
        data[key] = data[key] + data[DistanceTools.DSK[key]] / 2;
      }
    }

    /* removedto better reflect the actual foundry outline of tiles and tokens
		if (data.rotation) {
			let width = data.width;
			let height = data.height;
			data.width = Math.sqrt((Math.cos(DistanceTools.DEGtoRAD * data.rotation) * width)**2 + (Math.sin(DistanceTools.DEGtoRAD * data.rotation) * height)**2);
			data.height = Math.sqrt((Math.cos(DistanceTools.DEGtoRAD * data.rotation) * height)**2 + (Math.sin(DistanceTools.DEGtoRAD * data.rotation) * width)**2);
		}
		*/

    return data;
  }

  /**
   * Read the object's vertical extent from elevation and active integrations.
   * @param {ReachDocument} ObjectDoc
   * @returns {HeightRange | undefined}
   */
  static zData(ObjectDoc) {
    if (game.modules.get("wall-height")?.active) {
      let bottom;
      let top;

      if (game.modules.get("levels")?.active) {
        let range = CONFIG.Levels.helpers.getRangeForDocument(ObjectDoc);
        bottom = range.rangeBottom;
        top = range.rangeTop;
      }

      if (bottom == null && top == null && ObjectDoc.documentName === "Wall") {
        bottom = ObjectDoc.getFlag("wall-height", "bottom") ?? -Infinity;
        top = ObjectDoc.getFlag("wall-height", "top") ?? Infinity;
      }

      if (bottom != null || top != null) {
        bottom = bottom ?? -Infinity;
        top = top ?? Infinity;

        if (top < bottom) [bottom, top] = [top, bottom];
        let z = (bottom + top) / 2;
        let depth = top - bottom;

        if (isNaN(z) || !isFinite(z)) {
          //either top or bottom is undefined, set z to defined value
          if (isFinite(bottom)) {
            z = bottom;
          } else {
            if (isFinite(top)) {
              z = top;
            } else {
              z = 0;
            }
          }
        }

        if (isNaN(depth)) {
          //either top or bottom is undefined, assume infinite depth
          depth = Infinity;
        }

        return { bottom, top, z, depth };
      }
    }

    if (ObjectDoc.elevation != null) {
      //simple default case
      return { z: ObjectDoc.elevation, bottom: ObjectDoc.elevation, top: ObjectDoc.elevation, depth: 0 };
    }

    return undefined;
  }

  /**
   * Combine horizontal bounds with any available vertical extent.
   * @param {ReachDocument} ObjectDoc
   * @returns {Footprint & Partial<HeightRange>}
   */
  static xyzData(ObjectDoc) {
    return { ...DistanceTools.xyData(ObjectDoc), ...DistanceTools.zData(ObjectDoc) };
  }

  /**
   * Unwrap a document, rendered placeable or door control.
   * @param {ReachTarget | null | undefined} Object
   * @returns {ReachDocument | undefined}
   */
  static documentof(Object) {
    if (Object?.documentName) {
      //is a document, just return it
      return Object;
    }

    if (Object?.document) {
      return Object.document;
    }

    if (Object?.wall?.document) {
      return Object.wall.document;
    }

    //well, crap
    return undefined;
  }

  /**
   * Measure the separation of two normalized positions.
   * @param {Footprint & Partial<HeightRange>} position1
   * @param {Footprint & Partial<HeightRange>} position2
   * @param {DistanceOptions} [settings]
   * @returns {number}
   */
  static distance(position1, position2, settings = { closestPoint: false }) {
    let distance = [];
    const wall = settings.closestPoint && (position1.segment || position2.segment);
    if (wall) distance.push(wallDistance(wall, position1.segment ? position2 : position1));

    for (let key of wall ? ["z"] : ["x", "y", "z"]) {
      distance.push(position1[key] - position2[key]);

      if (settings.closestPoint) {
        let reduction = (position1[DistanceTools.DSK[key]] + position2[DistanceTools.DSK[key]]) / 2;

        if (key === "z" && !isFinite(reduction)) {
          //treat some special cases for the z level
          if (position1[key] < position2[key]) {
            reduction = (position1.top ?? 0) - position1.z + position2.z - (position2.bottom ?? 0);
          }

          if (position1[key] === position2[key]) {
            reduction = 0;
          }

          if (position1[key] > position2[key]) {
            reduction = position1.z - (position1.bottom ?? 0) + (position2.top ?? 0) - position2.z;
          }
        }

        reduction = reduction ?? 0;

        distance[distance.length - 1] = Math.max(Math.abs(distance[distance.length - 1]) - Math.max(reduction, 0), 0);
      }
    }

    const calculatedDistance = Math.hypot(...distance.filter((value) => value));
    return calculatedDistance;
  }

  /**
   * Convert both inputs to scene geometry and measure their separation.
   * @param {ReachTarget} object1
   * @param {ReachTarget} object2
   * @param {DistanceOptions} [settings]
   * @returns {number | undefined}
   */
  static distancebetween(object1, object2, settings = { closestPoint: false, includez: true }) {
    let document1 = DistanceTools.documentof(object1);
    let document2 = DistanceTools.documentof(object2);

    if (document1 && document2) {
      let position1 = settings.includez ? DistanceTools.xyzData(document1) : DistanceTools.xyData(document1);
      let position2 = settings.includez ? DistanceTools.xyzData(document2) : DistanceTools.xyData(document2);

      const calculatedDistance = DistanceTools.distance(position1, position2, settings);
      return calculatedDistance;
    }

    return undefined;
  }

  /**
   * Measure the separation of two objects in scene units or grid intervals.
   * @param {ReachTarget} object1
   * @param {ReachTarget} object2
   * @param {DistanceOptions} [settings]
   * @returns {number | undefined}
   */
  static measure(object1, object2, settings = { closestPoint: false, includez: true, useGrid: false }) {
    let calculatedDistance = DistanceTools.distancebetween(object1, object2, settings);
    if (settings.useGrid) {
      const scene = DistanceTools.documentof(object1)?.parent ?? canvas.scene;
      const units = scene?.grid?.distance ?? scene?.dimensions?.distance;
      if (!(units > 0)) return undefined;
      calculatedDistance = Math.floor(calculatedDistance / units) + 1;
    }
    return calculatedDistance;
  }

  /**
   * Compare measured separation to the supplied range in scene units or grid intervals.
   * @param {ReachTarget} object1
   * @param {ReachTarget} object2
   * @param {number} distance
   * @param {DistanceOptions} [settings]
   * @returns {boolean}
   */
  static canInteract(object1, object2, distance, settings = { closestPoint: false, includez: true, useGrid: false }) {
    const measured = DistanceTools.measure(object1, object2, settings);
    return measured !== undefined && measured <= distance;
  }
}
