/**
 * Register services and settings at initialization.
 * @module
 */

import { moduleApi } from "../api.js";
import { HandlebarsHelpers } from "../handlebars-helpers.js";
import { registerModuleApi } from "../module-registry.js";
import { registerSettings } from "../settings.js";
import { registerSocketHandlers } from "../socket/handlers.js";

import { registerKeyBindings, registerReachSettings } from "../reach-settings.js";
import { ArmsReachFormConfig } from "../lib/arms-reach-form-config.js";

/**
 * Register settings, hooks and public services.
 * @returns {void}
 */
export function onInit() {
  registerModuleApi(moduleApi);
  registerSettings();
  registerReachSettings();
  registerKeyBindings();
  Hooks.on("renderFormApplication", ArmsReachFormConfig._handleRenderFormApplication);
  Hooks.on("renderApplicationV2", ArmsReachFormConfig._handleRenderFormApplication);
  HandlebarsHelpers.register();
  registerSocketHandlers();
}
