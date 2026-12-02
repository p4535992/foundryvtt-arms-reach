import assert from "node:assert/strict";
import test from "node:test";
import { DoorsReach } from "../src/scripts/DoorsReach.js";
import { moduleApi } from "../src/scripts/api.js";
import { MODULE_ID } from "../src/scripts/constants.js";
import { registerReachWrappers } from "../src/scripts/main.js";
import { registerSocketHandlers } from "../src/scripts/socket/handlers.js";
import { moduleSocket } from "../src/scripts/socket/module-socket.js";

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
