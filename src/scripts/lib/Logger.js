/**
 * Format reach diagnostics and Foundry notifications.
 * @module
 */

import CONSTANTS from "../constants.js";

// ================================
// Logger utility
// ================================
/**
 * Format reach notifications and diagnostic messages.
 */
export default class Logger {
  /**
   * Read the effective debug preference.
   * @returns {boolean}
   */
  static get DEBUG() {
    return (
      game.settings.get(CONSTANTS.MODULE_ID, "debug") ||
      game.modules.get("_dev-mode")?.api?.getPackageDebugValue(CONSTANTS.MODULE_ID, "boolean")
    );
  }
  // export let debugEnabled = 0;
  // 0 = none, warnings = 1, debug = 2, all = 3

  /**
   * Log the message when debugging is enabled.
   * @param {string} msg
   * @param {unknown[]} args
   * @returns {string}
   */
  static debug(msg, ...args) {
    try {
      if (
        game.settings.get(CONSTANTS.MODULE_ID, "debug") ||
        game.modules.get("_dev-mode")?.api?.getPackageDebugValue(CONSTANTS.MODULE_ID, "boolean")
      ) {
        console.log(`DEBUG | ${CONSTANTS.MODULE_ID} | ${msg}`, ...args);
      }
    } catch (e) {
      console.error(e.message);
    }
    return msg;
  }

  /**
   * Log a group of diagnostic values.
   * @param {unknown[]} args
   * @returns {string}
   */
  static logObject(...args) {
    return this.log("", args);
  }

  /**
   * Log the formatted message and return its text.
   * @param {string} message
   * @param {unknown[]} args
   * @returns {string}
   */
  static log(message, ...args) {
    try {
      message = `${CONSTANTS.MODULE_ID} | ${message}`;
      console.log(message.replace("<br>", "\n"), ...args);
    } catch (e) {
      console.error(e.message);
    }
    return message;
  }

  /**
   * Log the formatted message and return its text.
   * @param {string} message
   * @param {unknown[]} args
   * @returns {string}
   */
  static notify(message, ...args) {
    try {
      message = `${CONSTANTS.MODULE_ID} | ${message}`;
      ui.notifications?.notify(message);
      console.log(message.replace("<br>", "\n"), ...args);
    } catch (e) {
      console.error(e.message);
    }
    return message;
  }

  /**
   * Log a formatted message and optionally display it in Foundry.
   * @param {string} info
   * @param {boolean} [notify]
   * @param {unknown[]} args
   * @returns {string}
   */
  static info(info, notify = false, ...args) {
    try {
      info = `${CONSTANTS.MODULE_ID} | ${info}`;
      if (notify) {
        ui.notifications?.info(info);
      }
      console.log(info.replace("<br>", "\n"), ...args);
    } catch (e) {
      console.error(e.message);
    }
    return info;
  }

  /**
   * Log a formatted message and optionally display it in Foundry.
   * @param {string} warning
   * @param {boolean} [notify]
   * @param {unknown[]} args
   * @returns {string}
   */
  static warn(warning, notify = false, ...args) {
    try {
      warning = `${CONSTANTS.MODULE_ID} | ${warning}`;
      if (notify) {
        ui.notifications?.warn(warning);
      }
      console.warn(warning.replace("<br>", "\n"), ...args);
    } catch (e) {
      console.error(e.message);
    }
    return warning;
  }

  /**
   * Create an Error containing diagnostic values.
   * @param {unknown[]} args
   * @returns {Error}
   */
  static errorObject(...args) {
    return this.error("", false, args);
  }

  /**
   * Create a formatted Error and optionally notify the user.
   * @param {string} error
   * @param {boolean} [notify]
   * @param {unknown[]} args
   * @returns {Error}
   */
  static error(error, notify = true, ...args) {
    try {
      error = `${CONSTANTS.MODULE_ID} | ${error}`;
      if (notify) {
        ui.notifications?.error(error);
      }
      console.error(error.replace("<br>", "\n"), ...args);
    } catch (e) {
      console.error(e.message);
    }
    return new Error(error.replace("<br>", "\n"));
  }

  /**
   * Write a timestamped diagnostic message.
   * @param {string} message
   * @returns {void}
   */
  static timelog(message) {
    this.warn(Date.now(), message);
  }

  /** Resolve and trim a localized label.
   * @param {string} key
   * @returns {string}
   */
  static i18n = (key) => {
    return game.i18n.localize(key)?.trim();
  };

  /** Format a localized label using named substitution values.
   * @param {string} key
   * @param {Record<string, unknown>} [data]
   * @returns {string}
   */
  static i18nFormat = (key, data = {}) => {
    return game.i18n.format(key, data)?.trim();
  };

  // setDebugLevel = (debugText): void => {
  //   debugEnabled = { none: 0, warn: 1, debug: 2, all: 3 }[debugText] || 0;
  //   // 0 = none, warnings = 1, debug = 2, all = 3
  //   if (debugEnabled >= 3) CONFIG.debug.hooks = true;
  // };

  /**
   * Format a warning for display in a dialog.
   * @param {string} message
   * @param {string} [icon]
   * @returns {string}
   */
  static dialogWarning(message, icon = "fas fa-exclamation-triangle") {
    return `<p class="${CONSTANTS.MODULE_ID}-dialog">
        <i style="font-size:3rem;" class="${icon}"></i><br><br>
        <strong style="font-size:1.2rem;">${CONSTANTS.MODULE_ID}</strong>
        <br><br>${message}
    </p>`;
  }
}
