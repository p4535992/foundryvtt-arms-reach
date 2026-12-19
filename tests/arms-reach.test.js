/**
 * Exercise distance, canvas and remote reach behavior.
 * @module
 */

import assert from "node:assert/strict";
import test from "node:test";
import { DoorsReach } from "../src/scripts/doors-reach.js";
import { moduleApi } from "../src/scripts/api.js";
import { MODULE_ID } from "../src/scripts/constants.js";
import { registerKeyBindings } from "../src/scripts/reach-settings.js";
import DistanceTools from "../src/scripts/lib/distance-tools.js";
import {
  DrawingPrototypeOnClickLeftHandler,
  TokenPrototypeOnClickLeftHandler,
  TokenPrototypeOnClickLeft2Handler,
  readyReach,
  registerReachWrappers,
} from "../src/scripts/main.js";
import { registerSocketHandlers } from "../src/scripts/socket/handlers.js";
import { moduleSocket } from "../src/scripts/socket/module-socket.js";

/**
 * Install test globals and restore their descriptors after the test.
 * @param {import("node:test").TestContext} t
 * @param {Record<string, unknown>} values
 */
function installGlobals(t, values) {
  for (const [name, value] of Object.entries(values)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, writable: true, configurable: true });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
}

test("local and remote reach use the same distance and flags, even on a GM client", async (t) => {
  const gm = { id: "gm", isGM: true, active: true, can: () => true };
  const player = { id: "player", isGM: false, active: true, can: () => true };
  const users = new Map([
    [gm.id, gm],
    [player.id, player],
  ]);
  users.activeGM = gm;
  users.filter = (predicate) => Array.from(users.values()).filter(predicate);
  const scene = { id: "scene", dimensions: { distancePixels: 20, distance: 5 } };
  let override = 0;
  function makeToken(id, x) {
    const document = {
      id,
      name: id,
      documentName: "Token",
      parent: scene,
      x,
      y: 0,
      width: 1,
      height: 1,
      elevation: 0,
      getFlag(namespace, key) {
        assert.deepEqual([namespace, key], [MODULE_ID, "range"]);
        return override;
      },
    };
    return { document, id, name: id };
  }
  const source = makeToken("source", 0);
  const target = makeToken("target", 300);
  const placeables = [source, target];
  scene.tokens = placeables.map((token) => token.document);
  const queryRegistry = {};
  const game = {
    user: player,
    users,
    modules: new Map(),
    i18n: { format: (key) => key, localize: (key) => key },
    settings: { get: (_id, key) => (key === "tokenInteractionMeasurement" ? 5 : false) },
  };
  installGlobals(t, {
    game,
    CONFIG: { queries: queryRegistry },
    canvas: {
      scene,
      tokens: { placeables, controlled: [source], get: (id) => placeables.find((token) => token.id === id) },
    },
  });
  registerSocketHandlers();
  registerSocketHandlers();
  moduleSocket.activate();
  t.after(() => moduleSocket.dispose());
  let sent;
  gm.query = async (name, payload, options) => {
    sent = { name, payload, options };
    game.user = gm;
    try {
      return await queryRegistry[name](payload, { user: player });
    } finally {
      game.user = player;
    }
  };

  globalThis.canvas.ready = true;
  assert.equal(moduleApi.canReachToken(source, target, 10), true);
  const get = game.settings.get;
  const notifications = t.mock.method(game.settings, "get", (id, key) => {
    assert.notEqual(key, "notificationsInteractionFail", "a preview must never try to notify");
    return get(id, key);
  });
  assert.equal(moduleApi.canReachToken(source, target, 5), false);
  assert.equal(moduleApi.canReachToken(source, { ...target, document: { ...target.document, parent: {} } }), false);
  notifications.mock.restore();
  assert.equal(moduleApi.isReachableById(source, target.id, 5), false);
  assert.equal(moduleApi.isReachableByIdOrName(source, "TARGET", 10), true);
  assert.equal(moduleApi.isReachableUniversal(source, target, 10), true);
  const payload = { sceneId: scene.id, tokenId: source.id, target: target.id, maxDistance: 5, userId: gm.id };
  assert.equal(await moduleSocket.executeAsGM("isReachable", payload, { timeout: 123 }), false);
  assert.equal(sent.options.timeout, 123);
  assert.equal(await moduleSocket.executeAsGM("isReachableById", source, target.id, 10), true);
  assert.deepEqual(sent.payload, {
    tokenId: source.id,
    sceneId: scene.id,
    target: target.id,
    maxDistance: 10,
    useGrid: false,
  });
  assert.equal(await moduleSocket.compat.executeAsGM("isReachableById", source.id, target.id, 5), false);
  override = 12;
  assert.equal(await moduleSocket.executeAsGM("isReachable", source, target, 5), true);
  assert.equal(await moduleSocket.executeAsGM("isReachable", { ...payload, sceneId: "another-scene" }), false);
  await assert.rejects(queryRegistry[`${MODULE_ID}.callHook`]({ hook: "demo" }, { user: player }), /not authorized/u);
});

test("door wrappers intercept the configured Foundry class and forward an allowed click once", async (t) => {
  let clicks = 0;
  class DoorControl {
    _onMouseDown(event) {
      clicks++;
      return event;
    }
    _onRightDown() {}
  }
  const enabled = new Set(["enableArmsReach", "enableDoorsIntegration"]);
  installGlobals(t, {
    CONFIG: { Canvas: { doorControlClass: DoorControl } },
    game: {
      ready: false,
      user: { isGM: true },
      modules: new Map(),
      settings: { get: (_module, key) => enabled.has(key) },
    },
    Hooks: { once() {} },
    canvas: { tokens: { controlled: [], placeables: [], ownedTokens: [] } },
  });
  const door = new DoorControl();
  const original = door._onMouseDown;
  registerReachWrappers();
  assert.notEqual(door._onMouseDown, original);
  const event = {};
  assert.equal(await door._onMouseDown(event), event);
  assert.equal(clicks, 1);
});

test("the nearest-door keybinding supplies the top-level primary button expected by Foundry 14", async (t) => {
  const scene = { dimensions: { distancePixels: 20, distance: 5 } };
  const wall = { id: "door", c: [0, 0, 0, 100], documentName: "Wall", parent: scene, door: 1, getFlag: () => 0 };
  const token = { document: { documentName: "Token", parent: scene, x: 0, y: 0, width: 1, height: 1 } };
  const control = {
    wall: { id: wall.id, document: wall },
    _onMouseDown(event) {
      assert.equal(this, control);
      if (event.button !== 0) return;
      event.stopPropagation();
      return Promise.resolve("opened");
    },
  };
  scene.walls = { contents: [wall] };
  installGlobals(t, {
    game: {
      modules: new Map(),
      settings: { get: (_module, key) => (key === "doorInteractionMeasurement" ? 5 : false) },
    },
    canvas: { scene, controls: { doors: { children: [control] } } },
  });
  assert.equal(await DoorsReach.interactWithNearestDoor(token), "opened");
});

test("wall reach follows the segment and the token footprint in either direction", (t) => {
  installGlobals(t, { game: { modules: new Map() } });
  const parent = { dimensions: { distance: 5, distancePixels: 20 } };
  const diagonal = { documentName: "Wall", parent, c: [0, 0, 800, 800] };
  const token = { documentName: "Token", parent, x: 0, y: 0, width: 1, height: 1, elevation: 0 };
  const geometry = { closestPoint: true, includez: true };
  for (const rotation of [0, 90, 180, 270]) {
    token.rotation = rotation;
    assert.equal(DistanceTools.distancebetween(diagonal, token, geometry), 0);
    assert.equal(DistanceTools.distancebetween(token, diagonal, geometry), 0);
  }
  token.x = 800;
  assert.ok(DistanceTools.distancebetween(token, diagonal, geometry) > 20);
  assert.equal(DistanceTools.distancebetween(diagonal, { ...diagonal, c: [300, 500, 500, 300] }, geometry), 0);
  assert.equal(DistanceTools.distancebetween(diagonal, { ...diagonal, c: [800, 900, 800, 1000] }, geometry), 5);
  const point = { ...diagonal, c: [400, 600, 400, 600] };
  assert.equal(DistanceTools.distancebetween(point, { ...point, c: [400, 700, 400, 700] }, geometry), 5);
  token.y = 0;
  token.x = 0;
  assert.equal(DistanceTools.canInteract(token, { ...token, x: 300 }, 2, { ...geometry, useGrid: true }), false);
  assert.equal(DistanceTools.canInteract(token, { ...token, x: 300 }, 3, { ...geometry, useGrid: true }), true);
});

test("the shortcut skips hidden and unreachable doors, then picks the nearest visible segment", async (t) => {
  const parent = { dimensions: { distancePixels: 20, distance: 5 } };
  const source = { documentName: "Token", parent, x: 0, y: 0, width: 1, height: 1, elevation: 0 };
  const clicks = [];
  function door(id, x, visible = true, range = 0) {
    const document = { id, documentName: "Wall", parent, c: [x, 0, x, 100], door: 1, getFlag: () => range };
    return {
      visible,
      wall: { id, document },
      _onMouseDown(event) {
        assert.equal(event.button, 0);
        clicks.push(id);
        return id;
      },
    };
  }
  const doors = [door("hidden", 0, false), door("flag", 140, true, 1), door("further", 260), door("nearest", 200)];
  installGlobals(t, {
    game: {
      settings: { get: (_id, k) => (k === "doorInteractionMeasurement" ? 10 : k === "autoCheckElevationByDefault") },
      modules: new Map(),
    },
    canvas: { scene: parent, controls: { doors: { children: doors } } },
  });
  assert.equal(await DoorsReach.interactWithNearestDoor(source), "nearest");
  assert.deepEqual(clicks, ["nearest"]);
});

test("a token double-click measures from the previous selection without requiring Tagger or a flag", (t) => {
  const parent = { id: "scene", dimensions: { distancePixels: 20, distance: 5 } };
  const source = {
    id: "hero",
    document: { documentName: "Token", id: "hero", parent, x: 0, y: 0, width: 1, height: 1 },
  };
  const target = {
    id: "chest",
    name: "chest",
    document: { ...source.document, id: "chest", x: 400, getFlag: () => 0 },
  };
  const tokens = { controlled: [source], placeables: [source, target], ownedTokens: [source] };
  installGlobals(t, {
    game: {
      user: { id: "player", isGM: false },
      modules: new Map(),
      i18n: { localize: (k) => k, format: (k) => k },
      settings: { get: (_id, k) => (k === "tokenInteractionMeasurement" ? 5 : k === "enableTokensIntegration") },
    },
    canvas: { tokens, scene: parent },
  });
  const click = () => {
    tokens.controlled = [target];
  };
  const open = () => "sheet";
  TokenPrototypeOnClickLeftHandler.call(target, click);
  let stopped = false;
  const event = { stopPropagation: () => (stopped = true) };
  assert.equal(TokenPrototypeOnClickLeft2Handler.call(target, open, event), false);
  assert.equal(stopped, true);
  tokens.controlled = [source];
  target.document.x = 150;
  TokenPrototypeOnClickLeftHandler.call(target, click);
  assert.equal(TokenPrototypeOnClickLeft2Handler.call(target, open), "sheet");
});

test("missing rendered targets, foreign scenes and empty Tagger matches return false", (t) => {
  const doc = { documentName: "Token", parent: { id: "here" }, id: "missing" };
  installGlobals(t, {
    canvas: { scene: { id: "here" }, tokens: { placeables: [] } },
    game: { modules: new Map([["tagger", { active: true }]]), settings: { get: () => true } },
    Tagger: { getByTag: () => [] },
  });
  assert.equal(moduleApi.isReachable(null, doc), false);
  assert.equal(moduleApi.isReachable(null, { ...doc, parent: { id: "elsewhere" } }), false);
  assert.equal(moduleApi.isReachableByTagUniversal(doc, "absent", 5), false);
});

test("the Stairways hook measures raw departure coordinates and uses the stairway GM setting", async (t) => {
  const scene = { id: "scene", dimensions: { distancePixels: 20, distance: 5 } };
  const source = {
    id: "hero",
    name: "hero",
    document: { documentName: "Token", id: "hero", parent: scene, x: 0, y: 0, width: 1, height: 1, elevation: 0 },
  };
  const enabled = new Set([
    "enableArmsReach",
    "enableStairwaysIntegration",
    "globalInteractionDistanceForGMOnStairways",
  ]);
  let beforeTeleport;
  installGlobals(t, {
    game: {
      user: { id: "gm", isGM: true },
      modules: new Map([["stairways", { active: true }]]),
      settings: { get: (_id, k) => (k === "stairwayInteractionMeasurement" ? 2.5 : enabled.has(k)) },
      i18n: { localize: (k) => k, format: (k) => k },
    },
    canvas: { scene, tokens: { placeables: [source], controlled: [source] } },
    Hooks: {
      on: (name, fn) => {
        if (name === "PreStairwayTeleport") beforeTeleport = fn;
      },
    },
  });
  await readyReach();
  const data = { selectedTokenIds: ["hero"], userId: "gm", sourceData: { x: 50, y: 50 } };
  assert.equal(beforeTeleport(data), true);
  assert.equal(beforeTeleport({ ...data, sourceData: { x: 500, y: 50 } }), false);
  assert.equal(beforeTeleport({ ...data, sourceData: {} }), false);
  assert.equal(beforeTeleport({ ...data, selectedTokenIds: ["hero", "second"] }), false);
  enabled.delete("globalInteractionDistanceForGMOnStairways");
  assert.equal(beforeTeleport({ ...data, sourceData: { x: 500, y: 50 } }), true);
});

test("players can use the door key and disabling either integration leaves the key free", (t) => {
  let binding;
  const enabled = new Set(["enableArmsReach"]);
  installGlobals(t, {
    game: {
      settings: { get: (_id, k) => enabled.has(k) },
      keybindings: {
        register: (_id, _name, value) => {
          binding = value;
        },
      },
    },
    CONST: { KEYBINDING_PRECEDENCE: { NORMAL: 0 } },
  });
  registerKeyBindings();
  assert.equal(binding.restricted, false);
  assert.deepEqual(binding.editable, [{ key: "KeyE" }]);
  assert.equal(binding.onDown(), false);
  enabled.clear();
  enabled.add("enableDoorsIntegration");
  assert.equal(binding.onDown(), false);
});

test("tile reach uses the bounds of its Foundry 14 shape on both sides of the anchor", () => {
  const parent = { dimensions: { distancePixels: 20, distance: 5 } };
  const tile = {
    documentName: "Tile",
    parent,
    x: 800,
    y: 700,
    width: 100,
    height: 100,
    shape: { bounds: { x: 750, y: 650, width: 100, height: 100 } },
  };
  const token = { documentName: "Token", parent, x: 550, y: 650, width: 1, height: 1 };
  const options = { closestPoint: true, includez: false };
  assert.equal(DistanceTools.canInteract(token, tile, 5, options), true);
  token.x = 951;
  assert.equal(DistanceTools.canInteract(tile, token, 5, options), false);
});

test("the unified reach query resolves descriptors, reports reasons and stays silent by default", (t) => {
  const gm = { id: "gm", isGM: true, active: true };
  const player = { id: "player", isGM: false, active: true };
  const users = new Map([
    [gm.id, gm],
    [player.id, player],
  ]);
  const scene = { id: "scene", dimensions: { distancePixels: 20, distance: 5 }, grid: { distance: 5 } };
  function makeToken(id, x) {
    const document = {
      id,
      name: id,
      documentName: "Token",
      parent: scene,
      x,
      y: 0,
      width: 1,
      height: 1,
      elevation: 0,
      getFlag: () => 0,
    };
    return { document, id, name: id };
  }
  const source = makeToken("source", 0);
  const target = makeToken("target", 300);
  const placeables = [source, target];
  scene.tokens = placeables.map((token) => token.document);
  const wallDocument = { id: "door", documentName: "Wall", parent: scene, c: [0, 0, 0, 100], getFlag: () => 0 };
  const doorControl = { wall: { id: wallDocument.id, document: wallDocument } };
  scene.walls = [wallDocument];
  const templateDocument = { id: "area", documentName: "Template", parent: scene };
  scene.templates = [templateDocument];
  const tokens = { placeables, controlled: [source], get: (id) => placeables.find((token) => token.id === id) };
  const settings = {
    tokenInteractionMeasurement: 5,
    doorInteractionMeasurement: 5,
    notificationsInteractionFail: true,
  };
  const notifications = [];
  const game = {
    user: player,
    users,
    modules: new Map(),
    i18n: { format: (key) => key, localize: (key) => key },
    settings: {
      get: (_id, key) => settings[key] ?? false,
    },
  };
  installGlobals(t, {
    game,
    ui: { notifications: { warn: (message) => notifications.push(message), info() {}, error() {} } },
    canvas: {
      ready: true,
      scene,
      tokens,
      controls: { doors: { children: [doorControl] } },
      walls: { placeables: [] },
    },
  });
  t.mock.method(console, "warn", () => {});

  // Silent by default: the query never reads the notification setting.
  const get = game.settings.get;
  const reads = t.mock.method(game.settings, "get", (id, key) => {
    assert.notEqual(key, "notificationsInteractionFail", "a preview must never notify");
    return get(id, key);
  });
  assert.equal(moduleApi.canReach(source, target), false);
  assert.equal(moduleApi.canReach(source, target, { maxDistance: 10 }), true);
  assert.equal(moduleApi.canReach(source.id, { name: "TARGET" }, { maxDistance: 10 }), true);
  assert.equal(moduleApi.canReach(source.document, { id: target.id }, { maxDistance: 10 }), true);
  reads.mock.restore();

  const outOfRange = moduleApi.checkReach(source, target);
  assert.equal(outOfRange.reachable, false);
  assert.equal(outOfRange.reason, "out-of-range");
  assert.equal(outOfRange.distance, 10);
  assert.equal(outOfRange.maxDistance, 5);
  assert.equal(outOfRange.mode, "rules");
  assert.equal(outOfRange.useGrid, false);
  assert.equal(outOfRange.targetType, "Token");
  assert.equal(outOfRange.tokenId, "source");

  const reachable = moduleApi.checkReach(source, target, { maxDistance: 10 });
  assert.equal(reachable.reachable, true);
  assert.equal(reachable.reason, "reachable");
  assert.equal(reachable.maxDistance, 10);

  const grid = moduleApi.checkReach(source, target, { useGrid: true, maxDistance: 3 });
  assert.equal(grid.reachable, true);
  assert.equal(grid.distance, 3);
  assert.equal(grid.useGrid, true);

  const geometry = moduleApi.checkReach(source, target, { mode: "geometry", maxDistance: 10 });
  assert.equal(geometry.reachable, true);
  assert.equal(geometry.reason, "reachable");
  assert.equal(geometry.distance, 10);
  assert.equal(geometry.maxDistance, 10);
  assert.equal(moduleApi.checkReach(source, target, { mode: "geometry", maxDistance: 9 }).reason, "out-of-range");

  assert.equal(moduleApi.checkReach(source, { id: "missing" }).reason, "target-not-found");
  assert.equal(moduleApi.checkReach(source, templateDocument).reason, "unsupported-target");
  assert.equal(moduleApi.checkReach(source, templateDocument).targetType, "Template");
  assert.equal(
    moduleApi.checkReach(source, { ...target.document, parent: { id: "elsewhere" } }).reason,
    "scene-mismatch",
  );
  assert.equal(moduleApi.checkReach("missing-token", target).reason, "source-not-found");
  assert.equal(
    moduleApi.checkReach({ ...source, document: { ...source.document, parent: { id: "elsewhere" } } }, target).reason,
    "scene-mismatch",
  );

  const door = moduleApi.checkReach(source, { id: wallDocument.id });
  assert.equal(door.reachable, true);
  assert.equal(door.reason, "reachable");
  assert.equal(door.targetType, "Wall");

  const otherScene = { id: "elsewhere" };
  const foreignToken = { ...source.document, parent: otherScene };
  const foreignDoor = { ...wallDocument, parent: otherScene };
  otherScene.walls = [foreignDoor];
  for (const mode of ["rules", "geometry"]) {
    assert.equal(moduleApi.checkReach(foreignToken, target, { mode }).reason, "scene-mismatch");
  }
  assert.equal(moduleApi.isReachable({ document: foreignToken }, target), false);
  assert.equal(moduleApi.findTarget(foreignToken), undefined);
  assert.deepEqual(moduleApi.findTarget({ id: foreignDoor.id }, { scene: otherScene }), {
    document: foreignDoor,
    placeable: undefined,
    type: "Wall",
  });

  assert.equal(moduleApi.checkReach(source, { tag: "lever" }).reason, "tagging-unavailable");
  game.modules.set("tagger", { active: true });
  installGlobals(t, { Tagger: { getByTag: (tag) => (tag === "lever" ? [target] : []) } });
  assert.equal(moduleApi.checkReach(source, { tag: "lever" }, { maxDistance: 10 }).reachable, true);
  assert.equal(moduleApi.checkReach(source, { tag: "absent" }).reason, "target-not-found");
  assert.deepEqual(moduleApi.findTarget({ tag: "lever" }), {
    document: target.document,
    placeable: target,
    type: "Token",
  });
  assert.deepEqual(moduleApi.findTarget("TARGET"), { document: target.document, placeable: target, type: "Token" });
  assert.equal(moduleApi.findTarget({ id: "missing" }), undefined);
  t.mock.method(globalThis.Tagger, "getByTag", (_tag, options) => {
    assert.equal(options.sceneId, otherScene.id);
    return [foreignDoor];
  });
  assert.equal(moduleApi.findTarget({ tag: "lever" }, { scene: otherScene }).document, foreignDoor);

  tokens.controlled = [source, target];
  assert.equal(moduleApi.checkReach(source, target).reason, "multiple-selected");
  tokens.controlled = [];
  assert.equal(moduleApi.checkReach(null, target).reason, "no-token");
  game.user = gm;
  assert.equal(moduleApi.checkReach(source, target).reason, "gm-bypass");
  game.user = player;
  tokens.controlled = [source];

  const notified = moduleApi.checkReach(source, target, { notify: true });
  assert.equal(notified.reachable, false);
  assert.equal(notifications.length, 1);
  assert.match(notifications[0], /tokensNotInReachFor/u);
  moduleApi.checkReach(source, target, { silent: false });
  assert.equal(notifications.length, 2);

  globalThis.canvas.ready = false;
  assert.equal(moduleApi.checkReach(source, target).reason, "canvas-not-ready");
  assert.equal(moduleApi.canReach(source, target), false);
});

test("a drawing click is refused or forwarded before the canvas pointer event returns", (t) => {
  const parent = { dimensions: { distancePixels: 20, distance: 5 } };
  const doc = { documentName: "Drawing", parent, x: 400, y: 0, shape: { width: 100, height: 100 }, getFlag: () => 0 };
  const source = { id: "hero", document: { documentName: "Token", parent, x: 0, y: 0, width: 1, height: 1 } };
  const tokens = { controlled: [source], placeables: [source], ownedTokens: [source] };
  installGlobals(t, {
    game: {
      user: { id: "player", isGM: false },
      modules: new Map(),
      i18n: { localize: (key) => key, format: (key) => key },
      settings: {
        get: (_id, key) => (key === "drawingInteractionMeasurement" ? 5 : key === "enableDrawingsIntegration"),
      },
    },
    canvas: { tokens, scene: parent },
  });
  const calls = [];
  const event = { stopPropagation: () => calls.push("stopped") };
  const wrapped = () => {
    calls.push("forwarded");
    return "selected";
  };
  assert.equal(DrawingPrototypeOnClickLeftHandler.call({ document: doc }, wrapped, event), false);
  doc.x = 100;
  assert.equal(DrawingPrototypeOnClickLeftHandler.call({ document: doc }, wrapped, event), "selected");
  assert.deepEqual(calls, ["stopped", "forwarded"]);
});
