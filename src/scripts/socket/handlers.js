/**
 * Register built-in native and positional query actions.
 * @module
 */

/** @import { JsonValue, LegacyReachArgs, ModuleStatus, QueryContext, QueryUser, ReachPayload } from "../types.js" */

import { queryReach, reachActions, reachPayload } from "./reach-queries.js";
import { moduleApi } from "../api.js";
import { moduleSocket } from "./module-socket.js";

/**
 * Read diagnostics for the client receiving this query.
 * @returns {ModuleStatus}
 */
function getStatus() {
  return moduleApi.getStatus();
}

/**
 * Permit reach and status queries from active users.
 * @param {QueryUser} user
 * @returns {boolean}
 */
function allowActiveUser(user) {
  return user.active;
}

const reachHandlers = reachActions.map((action) => ({
  action,
  /**
   * Evaluate a reach action for its authenticated sender.
   * @param {ReachPayload} payload
   * @param {QueryContext} context
   * @returns {boolean}
   */
  native: (payload, { user }) => queryReach(action, payload, user.id),
  /**
   * Evaluate a positional reach query for the sender.
   * @param {LegacyReachArgs} args
   * @returns {boolean}
   */
  compat: function (...args) {
    return queryReach(action, reachPayload(...args), this.socketdata.userId);
  },
}));

/**
 * Dispatch the named hook with JSON arguments.
 * @param {{hook: string, args?: JsonValue[]}} options
 * @returns {Promise<JsonValue>}
 */
function callHookQuery({ hook, args = [] }) {
  return callHook(hook, ...args);
}

/**
 * Register native and positional actions on this client during init.
 * @returns {void}
 */
export function registerSocketHandlers() {
  for (const { action, native, compat } of reachHandlers) {
    moduleSocket.register(action, native, { authorize: allowActiveUser });
    moduleSocket.compat.register(action, compat, { authorize: allowActiveUser });
  }
  moduleSocket.compat.register("callHook", callHook);
  moduleSocket.register("callHook", callHookQuery);
  moduleSocket.register("getStatus", getStatus, { authorize: allowActiveUser });
  moduleSocket.compat.register("getStatus", getStatus, { authorize: allowActiveUser });
}

/**
 * Resolve top-level UUID arguments and dispatch the local Foundry hook.
 * @param {string} hook
 * @param {JsonValue[]} args
 * @returns {Promise<JsonValue>}
 */
async function callHook(hook, ...args) {
  if (typeof hook !== "string" || !hook) throw new TypeError("Expected a hook name.");
  const values = await Promise.all(
    args.map(async (value) => {
      if (typeof value !== "string") return value;
      return (await foundry.utils.fromUuid(value)) ?? value;
    }),
  );
  return Hooks.callAll(hook, ...values) ?? true;
}
