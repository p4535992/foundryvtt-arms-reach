/**
 * Extend placeable sheets with a localized interaction range.
 * @module
 */

/** @import { SheetView } from "../types.js" */

import { MODULE_ID, MODULE_TITLE } from "../constants.js";

const sheetClasses = new Set([
  "TokenConfig",
  "PrototypeTokenConfig",
  "TileConfig",
  "DrawingConfig",
  "AmbientLightConfig",
  "LightConfig",
  "WallConfig",
  "AmbientSoundConfig",
  "NoteConfig",
  "StairwayConfig",
]);
const rangeField = `flags.${MODULE_ID}.range`;

/**
 * Identify placeable configuration forms by their application inheritance chain.
 * @param {SheetView} app
 * @returns {boolean}
 */
function supportsSheet(app) {
  for (let type = app.constructor; type; type = Object.getPrototypeOf(type)) {
    if (sheetClasses.has(type.name)) return true;
  }
  return false;
}

/**
 * Add an editable per-object range to supported Foundry forms.
 */
export class ArmsReachFormConfig {
  /**
   * Attach the range field to a tab or single-page form body.
   * @param {SheetView} app
   * @param {HTMLElement | ArrayLike<HTMLElement>} html
   * @returns {void}
   */
  static _handleRenderFormApplication(app, html) {
    if (!supportsSheet(app) || !game.settings.get(MODULE_ID, "enableAdditionalReachSettingOnPlaceableConfigSheet"))
      return;
    const root = html?.querySelector ? html : html?.[0];
    const form = root?.matches("form") ? root : root?.querySelector("form");
    if (!form) return;
    const content = form.querySelector(".window-content") ?? form;
    const field = content.querySelector(`input[name="${rangeField}"]`);
    const nav = content.querySelector("nav.tabs, .sheet-tabs.tabs");
    const reference = nav?.querySelector("[data-tab]");
    const group = reference?.dataset.group ?? nav?.dataset.group;
    const panels = Array.from(content.querySelectorAll(".tab[data-tab]")).filter(
      (panel) => panel.dataset.group === group || (!reference?.dataset.action && !panel.dataset.group),
    );
    const first = panels.find((panel) => panel.dataset.tab !== MODULE_ID);
    let container;
    if (first && reference) {
      let button = nav.querySelector(`[data-tab="${MODULE_ID}"]`);
      if (!button) {
        button = form.ownerDocument.createElement("a");
        button.dataset.tab = MODULE_ID;
        if (group) button.dataset.group = group;
        if (reference.dataset.action) button.dataset.action = reference.dataset.action;
        else button.classList.add("item");
        button.textContent = MODULE_TITLE;
        nav.append(button);
      }
      container = panels.find((panel) => panel.dataset.tab === MODULE_ID);
      if (!container) {
        container = form.ownerDocument.createElement("section");
        container.className = "tab scrollable standard-form";
        container.dataset.tab = MODULE_ID;
        if (group) container.dataset.group = group;
        first.after(container);
      }
      const active = app.tabGroups?.[group] === MODULE_ID || container.classList.contains("active");
      button.classList.toggle("active", active);
      container.classList.toggle("active", active);
    } else {
      container = content.querySelector(".tab.active, .tab, .scrollable") ?? content;
    }
    if (field && container.contains(field)) return;
    const doc = app.document ?? app.token ?? (app.changeTab ? undefined : app.object);
    const flag =
      doc?.getFlag?.(MODULE_ID, "range") ??
      doc?.flags?.[MODULE_ID]?.range ??
      doc?.document?.getFlag?.(MODULE_ID, "range");
    const fieldset = form.ownerDocument.createElement("fieldset");
    fieldset.innerHTML =
      '<legend></legend><div class="form-group"><label></label><div class="form-fields"><input type="number" min="0" max="15" step="0.5" data-dtype="Number"></div><p class="hint"></p></div>';
    const input = fieldset.querySelector("input");
    input.name = rangeField;
    input.id = `${app.id}-${MODULE_ID}-range`;
    input.value = String(Number(flag) || 0);
    input.disabled = app.isEditable === false;
    fieldset.querySelector("legend").textContent = MODULE_TITLE;
    const label = fieldset.querySelector("label");
    label.htmlFor = input.id;
    label.textContent = game.i18n.localize(`${MODULE_ID}.placeableRange.label`);
    fieldset.querySelector(".hint").textContent = game.i18n.localize(`${MODULE_ID}.placeableRange.hint`);
    container.insertBefore(fieldset, container.querySelector(":scope > footer, :scope > .form-footer"));
  }
}
