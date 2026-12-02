import { initializeSettings } from "../settings.js";
import { registerConfiguredWrappers } from "../wrappers.js";

import { registerReachWrappers, setupReach } from "../main.js";

export function onSetup() {
  initializeSettings();
  registerConfiguredWrappers();
  registerReachWrappers();
  return setupReach();
}
