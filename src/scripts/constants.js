export const MODULE_ID = "arms-reach";
export const MODULE_TITLE = "Arms Reach";
export const MODULE_VERSION = "14.0.0";
export const MODULE_PATH = `modules/${MODULE_ID}`;

export function getModuleVersion() {
  return globalThis.game?.modules?.get(MODULE_ID)?.version ?? MODULE_VERSION;
}

export function translationKey(key) {
  return `${MODULE_ID}.${key}`;
}

export default {
  MODULE_ID,
  PATH: `${MODULE_PATH}/`,
  TAGGER_MODULE_ID: "tagger",
  TAGGER_FLAG: "armsreach",
  FLAGS: { RANGE: "range" },
};
