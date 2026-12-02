/**
 * Install wrappers and initialize reach settings.
 * @module
 */

import { initializeSettings } from "../settings.js";
import { registerConfiguredWrappers } from "../wrappers.js";

import { registerReachWrappers, setupReach } from "../main.js";

/**
 * Register configured wrappers and initialize reach settings.
 * @returns {Promise<void>}
 */
export function onSetup() {
  initializeSettings();
  registerConfiguredWrappers();
  registerReachWrappers();
  return setupReach();
}
