import { queryReach, reachActions, reachPayload } from "./reach-queries.js";
import { moduleApi } from "../api.js";
import { moduleSocket } from "./module-socket.js";

function getStatus() {
  return moduleApi.getStatus();
}

function allowActiveUser(user) {
  return user.active;
}

const reachHandlers = reachActions.map((action) => ({
  action,
  native: (payload, { user }) => queryReach(action, payload, user.id),
  compat: function (...args) {
    return queryReach(action, reachPayload(...args), this.socketdata.userId);
  },
}));

function callHookQuery({ hook, args = [] }) {
  return callHook(hook, ...args);
}

/** Register each named operation on every client during init. */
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
