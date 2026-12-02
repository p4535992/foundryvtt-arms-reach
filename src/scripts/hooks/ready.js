/**
 * Activate the query service and publish the ready hook.
 * @module
 */

import { markModuleReady, moduleApi } from "../api.js";
import { MODULE_ID, MODULE_PATH } from "../constants.js";
import { registerModuleSocket } from "../module-registry.js";
import { moduleSocket } from "../socket/module-socket.js";

import { readyReach } from "../main.js";

/**
 * Activate services and announce API readiness.
 * @returns {Promise<void>}
 */
export async function onReady() {
  await foundry.applications.handlebars.loadTemplates([`${MODULE_PATH}/templates/module-settings.hbs`]);
  const legacyId = `foundryvtt-${MODULE_ID}`;
  if (game.user?.isGM && game.modules.get(legacyId)?.active) {
    ui.notifications.warn(`Both ${legacyId} and ${MODULE_ID} are enabled. Disable the older ${legacyId} module.`);
  }
  await readyReach();
  moduleSocket.activate();
  try {
    registerModuleSocket(moduleSocket);
  } catch (error) {
    moduleSocket.deactivate();
    throw error;
  }
  markModuleReady();
  Hooks.callAll(`${MODULE_ID}.ready`, moduleApi);
}
