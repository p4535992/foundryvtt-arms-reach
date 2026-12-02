import CONSTANTS from "../constants.js";

export class ArmsReachFormConfig {
  static configHandlers = {
    TokenConfig: "_handleTokenConfig",
    TileConfig: "_handleTileConfig",
    DrawingConfig: "_handleDrawingConfig",
    AmbientLightConfig: "_handleAmbientLightConfig", // v9
    LightConfig: "_handleGenericConfig", // v8
    WallConfig: "_handleGenericConfig",
    AmbientSoundConfig: "_handleGenericConfig",
    MeasuredTemplateConfig: "_handleGenericConfig",
    NoteConfig: "_handleGenericConfig",
    StairwayConfig: "_handleStairwayConfig",
  };

  static _handleRenderFormApplication(app, html) {
    let method = ArmsReachFormConfig.configHandlers[app.constructor.name];
    if (!method) {
      const key = Object.keys(ArmsReachFormConfig.configHandlers).find((name) => app.constructor.name.includes(name));
      if (!key) return;
      method = ArmsReachFormConfig.configHandlers[key];
    }
    if (!game.settings.get(CONSTANTS.MODULE_ID, "enableAdditionalReachSettingOnPlaceableConfigSheet")) return;
    const element = html?.querySelector ? html : html?.[0];
    const field = `flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}`;
    if (element?.querySelector(`input[name="${field}"]`)) return;
    if (element) ArmsReachFormConfig[method](app, element);
  }

  static _handleTokenConfig(app, html) {
    const elem = html.querySelector(`[data-tab="character"]`);
    this._applyHtml(app, elem);
  }

  static _handleTileConfig(app, html) {
    const elem = html.querySelector(`[data-tab="basic"]`);
    this._applyHtml(app, elem);
  }

  static _handleDrawingConfig(app, html) {
    const elem = html.querySelector(`[data-tab="position"]`);
    this._applyHtml(app, elem);
  }

  static _handleAmbientLightConfig(app, html) {
    let button = html.querySelector(`button[name="submit"]`);
    let elem = (button ?? html.querySelector(`button[type="submit"]`))?.parentElement;
    this._applyHtml(app, elem, true);
  }

  static _handleGenericConfig(app, html) {
    let button = html.querySelector(`button[name="submit"]`);
    let elem = button ?? html.querySelector(`button[type="submit"]`);
    this._applyHtml(app, elem, true);
  }

  static _handleStairwayConfig(app, html) {
    const elem = Array.from(html.querySelectorAll('[data-tab="main"] .form-group')).at(-1);
    this._applyHtml(app, elem);
  }

  static _applyHtml(app, elem, insertBefore = false) {
    if (!elem) {
      return;
    }
    const object = app.document ?? app.object?._object ?? app.object;
    const tagDocument = object?.document ?? object;

    const range = Number(tagDocument?.getFlag?.(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE)) || 0;

    let fieldset = `
        <fieldset>
            <legend>Arms reach</legend>
            <div class="form-group">
                <label for="flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}">
                    Arms Reach  Range
                </label>
                <div class="form-fields">
                    <input name="flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}" type="number" value="${range}" min="0" step="0.5" max="15" placeholder="0">
                </div>
            </div>
            <label>NOTE: If the value on the configuration tab i 0 is automatically DISABLED and use the value setted on the module setting</label>
        </fieldset>
        `;

    if (insertBefore) {
      elem.insertAdjacentHTML("beforebegin", fieldset);
    } else {
      elem.insertAdjacentHTML("beforeend", fieldset);
    }
  }
}
