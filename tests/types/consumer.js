/**
 * Compile-only macro examples exercising the declarations emitted from the JavaScript sources.
 * @module
 */

/** @import { moduleApi } from "../../.generated/types/src/scripts/api.js" */
/** @import { ReachToken, ReachDocument, ModuleStatus, UserResults, ReachResult, ResolvedTarget } from "../../.generated/types/src/scripts/types.js" */

/**
 * Verify that a consumer gets the same public signatures before and after readiness.
 * @param {typeof moduleApi} installed
 * @param {ReachToken} token
 * @param {ReachDocument} target
 * @param {string} userId
 */
export async function checkMacroTypes(installed, token, target, userId) {
  const api = await installed.whenReady;
  /** @type {boolean} */
  const local = api.isReachable(token, target);
  /** @type {boolean} */
  const universal = api.isReachableUniversal(token, target, 5);
  /** @type {boolean} */
  const positional = await api.isReachableByIdArr(token, "target", 5);
  /** @type {boolean} */
  const remote = await api.socket.executeAsGM("isReachable", { tokenId: "source", target: "target" });
  /** @type {boolean} */
  const legacy = await api.socket.executeAsGM("isReachableById", token, "target", 5, false);
  /** @type {ModuleStatus} */
  const status = await api.socket.executeAsUser("getStatus", userId);
  /** @type {UserResults<ModuleStatus>} */
  const statuses = await api.socket.executeForEveryone("getStatus");
  /** @type {void} */
  const broadcast = await api.socket.compat.executeForOthers("getStatus");
  /** @type {boolean} */
  const unified = api.canReach(token, target, { maxDistance: 5, useGrid: false, mode: "rules" });
  /** @type {ReachResult} */
  const detailed = api.checkReach(token, { name: "target" }, { mode: "geometry", notify: false });
  /** @type {ResolvedTarget | undefined} */
  const found = api.findTarget({ id: "target" });
  /** @type {boolean} */
  const viaTag = api.canReach(token, { tag: "lever" }, { userId });

  // @ts-expect-error IDs passed to local lookup are strings.
  api.isReachableById(token, 17);
  // @ts-expect-error The native reach envelope requires a source token ID.
  await api.socket.executeAsGM("isReachable", { target: "target" });
  // @ts-expect-error useGrid is boolean even on the compatibility overload.
  await api.socket.executeAsGM("isReachable", token, target, 5, "yes");
  // @ts-expect-error Only the documented reach modes are accepted.
  api.checkReach(token, target, { mode: "invalid" });
  return {
    local,
    universal,
    positional,
    remote,
    legacy,
    status,
    statuses,
    broadcast,
    unified,
    detailed,
    found,
    viaTag,
  };
}
