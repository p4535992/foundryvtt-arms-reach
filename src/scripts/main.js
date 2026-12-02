import { getTokenByTokenID } from "./lib/lib.js";
import { StairwaysReach } from "./StairwaysReach.js";
// import { ResetDoorsAndFog } from "./resetdoorsandfog.js";
import {
  checkTaggerForAmrsreachForDrawing,
  checkTaggerForAmrsreachForLight,
  checkTaggerForAmrsreachForNote,
  checkTaggerForAmrsreachForSound,
  checkTaggerForAmrsreachForTile,
  checkTaggerForAmrsreachForToken,
  checkTaggerForAmrsreachForWall,
  getFirstPlayerToken,
  getFirstPlayerTokenNo,
  getFirstPlayerTokenSelected,
  getFirstPlayerTokenSelectedNo,
  reselectTokenAfterInteraction,
} from "./ArmsReachHelper.js";
import { DoorsReach } from "./DoorsReach.js";
import { NotesReach } from "./NotesReach.js";
import { TokensReach } from "./TokensReach.js";
import { LightsReach } from "./LightsReach.js";
import { DrawingsReach } from "./DrawingsReach.js";
import { TilesReach } from "./TilesReach.js";
import { SoundsReach } from "./SoundsReach.js";
import CONSTANTS from "./constants.js";

import { registerWrapper } from "./wrappers.js";
import { logger } from "./logger.js";

let taggerModuleActive;

function wrapInteraction(classes, methods, handler) {
  for (const classPath of classes) {
    const target = classPath.split(".").reduce((object, key) => object?.[key], globalThis);
    for (const method of methods) {
      if (typeof target?.prototype?.[method] !== "function") continue;
      registerWrapper(`${classPath}.prototype.${method}`, handler, "MIXED");
      return;
    }
  }
  logger.warn(`Could not register the reach check for ${classes[0]} (${methods.join(", ")}).`);
}

export const registerReachWrappers = () => {
  taggerModuleActive = game.modules.get(CONSTANTS.TAGGER_MODULE_ID)?.active;
  const enabled = (key) => game.settings.get(CONSTANTS.MODULE_ID, key);
  if (!enabled("enableArmsReach")) return;

  if (enabled("enableDoorsIntegration")) {
    const door = ["CONFIG.Canvas.doorControlClass", "foundry.canvas.containers.DoorControl", "DoorControl"];
    wrapInteraction(door, ["_onMouseDown", "_onClickLeft"], DoorControlPrototypeOnMouseDownHandler);
    wrapInteraction(door, ["_onRightDown", "_onClickRight"], DoorControlPrototypeOnRightDownHandler);
  }
  if (enabled("enableJournalsIntegration")) {
    const note = ["CONFIG.Note.objectClass", "Note"];
    wrapInteraction(note, ["_onClickLeft"], NotePrototypeOnClickLeft1Handler);
    wrapInteraction(note, ["_onClickLeft2"], NotePrototypeOnClickLeft2Handler);
  }
  if (enabled("enableTokensIntegration")) {
    const token = ["CONFIG.Token.objectClass", "Token"];
    wrapInteraction(token, ["_onClickLeft"], TokenPrototypeOnClickLeftHandler);
    wrapInteraction(token, ["_onClickLeft2"], TokenPrototypeOnClickLeft2Handler);
  }
  if (enabled("enableLightsIntegration")) {
    wrapInteraction(
      ["CONFIG.AmbientLight.objectClass", "AmbientLight"],
      ["_onClickRight"],
      AmbientLightPrototypeOnClickRightHandler,
    );
    if (game.modules.get("light-switch")?.active) {
      setTimeout(
        () =>
          wrapInteraction(
            ["foundry.canvas.layers.ControlsLayer", "ControlsLayer"],
            ["drawLightswitches"],
            AmbientLightDrawLightSwitches,
          ),
        2500,
      );
    }
  }
  if (enabled("enableSoundsIntegration")) {
    wrapInteraction(
      ["CONFIG.AmbientSound.objectClass", "AmbientSound"],
      ["_onClickRight"],
      AmbientSoundPrototypeOnClickRightHandler,
    );
  }
  if (enabled("enableDrawingsIntegration")) {
    wrapInteraction(["CONFIG.Drawing.objectClass", "Drawing"], ["_onClickLeft"], DrawingPrototypeOnClickLeftHandler);
  }
  if (enabled("enableTilesIntegration")) {
    wrapInteraction(["CONFIG.Tile.objectClass", "Tile"], ["_onClickLeft"], TilePrototypeOnClickLeftHandler);
  }
};

export const setupReach = async () => {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableArmsReach")) {
    if (game.settings.get(CONSTANTS.MODULE_ID, "enableJournalsIntegration")) {
      if (game.settings.settings.has("core.notesDisplayToggle") && !game.settings.get("core", "notesDisplayToggle")) {
        await game.settings.set("core", "notesDisplayToggle", true);
      }
    }
  }
};

export const readyReach = async () => {
  // setup all the hooks
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableArmsReach")) {
    // Management of the Stairways module
    if (game.modules.get("stairways")?.active) {
      Hooks.on("PreStairwayTeleport", (data) => {
        if (game.settings.get(CONSTANTS.MODULE_ID, "enableStairwaysIntegration")) {
          const { sourceData, selectedTokenIds, userId } = data;
          let tokenSelected;

          tokenSelected = getFirstPlayerTokenSelected();
          if (!tokenSelected) {
            tokenSelected = getFirstPlayerToken();
          }
          // Check if no token is selected and you are the GM avoid the distance calculation
          let doNotReselectIfGM = false;
          if (
            (!canvas.tokens?.controlled && game.user?.isGM) ||
            (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
            (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnStairways") && game.user?.isGM)
          ) {
            doNotReselectIfGM = true;
          }

          let characterToken = getFirstPlayerTokenSelected();
          if (selectedTokenIds) {
            if (selectedTokenIds.length > 1) {
              //iteractionFailNotification(i18n(`${CONSTANTS.MODULE_ID}.warningNoSelectMoreThanOneToken`));
              return false;
            } else {
              characterToken = getTokenByTokenID(selectedTokenIds[0]);
            }
          } else {
            if (!characterToken) {
              characterToken = getFirstPlayerToken();
            }
          }
          const result = StairwaysReach.globalInteractionDistance(characterToken, sourceData, 0, false, userId);
          if (!doNotReselectIfGM) {
            reselectTokenAfterInteraction(tokenSelected);
          }
          return result;
        } else {
          return true;
        }
      });
    }
  }
};

export let currentTokenForToken = undefined;

export const TokenPrototypeOnClickLeftHandler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableTokensIntegration")) {
    const token = this;
    // let tokenSelected;

    // tokenSelected = getFirstPlayerTokenSelected();
    // if (!tokenSelected) {
    // 	tokenSelected = getFirstPlayerToken();
    // }
    if (!currentTokenForToken) {
      currentTokenForToken = token;
    }
    // else {
    // 	currentTokenForToken = undefined;
    // }
  }
  return wrapped(...args);
};

export const TokenPrototypeOnClickLeft2Handler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableTokensIntegration")) {
    const token = this;

    let range = token.document.getFlag(CONSTANTS.MODULE_ID, CONSTANTS.FLAGS.RANGE) || 0; //foundry.utils.getProperty(token, `flags.${CONSTANTS.MODULE_ID}.${CONSTANTS.FLAGS.RANGE}`) || 0;

    // const prefixToCheck = game.settings.get(CONSTANTS.MODULE_ID, "tokensIntegrationByPrefix");
    // const isTokenNameChecked = getCharacterName(token)?.startsWith(prefixToCheck);
    // lootsheetnpc5e/template/npc-sheet.html
    // const isNPCLootSheet = token.document.actor?.sheet?.template.includes("lootsheetnpc5e/template/npc-sheet.html");
    // const enableNPCLootSheet = game.settings.get(CONSTANTS.MODULE_ID, "tokensIntegrationWithLootSheet");
    if (
      range > 0 ||
      // isTokenNameChecked ||
      // isNPCLootSheet || //  && enableNPCLootSheet
      (taggerModuleActive && checkTaggerForAmrsreachForToken(token))
    ) {
      // const nameSourceToken = game.settings.get(CONSTANTS.MODULE_ID, "tokensIntegrationExplicitName");
      let tokenSelected;

      // if (nameSourceToken) {
      //     tokenSelected = canvas.tokens?.placeables.find(
      //         (tokenTmp) => tokenTmp.name === nameSourceToken || tokenTmp.document.name === nameSourceToken,
      //     );
      // } else {
      if (currentTokenForToken?.id !== token.id) {
        tokenSelected = currentTokenForToken;
        reselectTokenAfterInteraction(tokenSelected);
      }
      if (!tokenSelected) {
        tokenSelected = getFirstPlayerTokenSelectedNo(currentTokenForToken);
        if (!tokenSelected) {
          tokenSelected = getFirstPlayerTokenNo(currentTokenForToken);
        }
      }
      // }

      // Check if no token is selected and you are the GM avoid the distance calculation
      let doNotReselectIfGM = false;
      if (
        (!canvas.tokens?.controlled && game.user?.isGM) ||
        (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
        (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnTokens") && game.user?.isGM)
      ) {
        doNotReselectIfGM = true;
      }
      if (taggerModuleActive && !checkTaggerForAmrsreachForToken(token)) {
        if (!doNotReselectIfGM) {
          reselectTokenAfterInteraction(tokenSelected);
        }
        currentTokenForToken = undefined;
        return wrapped(...args);
      }
      const isInReach = await TokensReach.globalInteractionDistance(tokenSelected, token);
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      if (!isInReach) {
        currentTokenForToken = undefined;
        return;
      } else {
        currentTokenForToken = undefined;
      }
    } else {
      currentTokenForToken = undefined;
    }
  } else {
    currentTokenForToken = undefined;
  }
  return wrapped(...args);
};

let currentTokenForNote = undefined;

export const NotePrototypeOnClickLeft1Handler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableJournalsIntegration")) {
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }
    currentTokenForNote = tokenSelected;
  }
  return wrapped(...args);
};

export const NotePrototypeOnClickLeft2Handler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableJournalsIntegration")) {
    const note = this;
    let tokenSelected;
    if (currentTokenForNote) {
      tokenSelected = currentTokenForNote;
      reselectTokenAfterInteraction(tokenSelected);
    } else {
      tokenSelected = getFirstPlayerTokenSelected();
      if (!tokenSelected) {
        tokenSelected = getFirstPlayerToken();
      }
    }
    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnNotes") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }
    if (taggerModuleActive && !checkTaggerForAmrsreachForNote(note)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      currentTokenForNote = undefined;
      return wrapped(...args);
    }
    const isInReach = await NotesReach.globalInteractionDistance(tokenSelected, note);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      currentTokenForNote = undefined;
      return;
    }
    currentTokenForNote = undefined;
  } else {
    currentTokenForNote = undefined;
  }
  return wrapped(...args);
};

export const DoorControlPrototypeOnMouseDownHandler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableDoorsIntegration")) {
    const doorControl = this;
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }
    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnDoors") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }
    if (taggerModuleActive && !checkTaggerForAmrsreachForWall(doorControl.wall)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      return wrapped(...args);
    }
    const isInReach = await DoorsReach.globalInteractionDistance(tokenSelected, doorControl, false);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      // Bug fix not sure why i need to do this

      if (doorControl.wall.document.ds === CONST.WALL_DOOR_STATES.LOCKED) {
        // TODO ADD INTEGRATION FOR V11 DISABLE SOUND FOR LOCKED DOOR
        // Door Lock
      }
      return;
    }
  }

  // YOU NEED THIS ANYWAY FOR A STRANGE BUG WITH OVERRIDE AND SOUND OF DOOR
  //if(game.settings.get(MODULE_ID, "enableAmbientDoor")) {
  //  AmbientDoors.onDoorMouseDownCheck(doorControl);
  //}
  // Call original method
  //return originalMethod.apply(this,arguments);
  return wrapped(...args);
};

export const DoorControlPrototypeOnRightDownHandler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableDoorsIntegration")) {
    const doorControl = this; //evt.currentTarget;
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }
    if (!tokenSelected) {
      if (game.user?.isGM) {
        return wrapped(...args);
      } else {
        return;
      }
    }
    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnDoors") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }
    if (taggerModuleActive && !checkTaggerForAmrsreachForWall(doorControl.wall)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      return wrapped(...args);
    }
    const isInReach = await DoorsReach.globalInteractionDistance(tokenSelected, doorControl, true);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      return;
    }
  }
  return wrapped(...args);
};

export const AmbientLightDrawLightSwitches = function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableLightsIntegration")) {
    wrapped(...args);
    for (let lightSwitch of this.lightSwitches.children) {
      lightSwitch.off("mousedown");
      let oldMouseDown = lightSwitch._onMouseDown;
      lightSwitch._onMouseDown = async function (event) {
        const light = this.light;
        let tokenSelected;

        tokenSelected = getFirstPlayerTokenSelected();
        if (!tokenSelected) {
          tokenSelected = getFirstPlayerToken();
        }
        // Check if no token is selected and you are the GM avoid the distance calculation
        let doNotReselectIfGM = false;
        if (
          (!canvas.tokens?.controlled && game.user?.isGM) ||
          (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
          (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnLights") && game.user?.isGM)
        ) {
          doNotReselectIfGM = true;
        }
        if (taggerModuleActive && !checkTaggerForAmrsreachForLight(light)) {
          if (!doNotReselectIfGM) {
            reselectTokenAfterInteraction(tokenSelected);
          }
          return oldMouseDown.apply(this, [event]);
        }
        const isInReach = await LightsReach.globalInteractionDistance(tokenSelected, light);
        if (!doNotReselectIfGM) {
          reselectTokenAfterInteraction(tokenSelected);
        }
        if (!isInReach) {
          return;
        }
        return oldMouseDown.apply(this, [event]);
      };
      lightSwitch.on("mousedown", lightSwitch._onMouseDown);
    }
  }
};

export const AmbientLightPrototypeOnClickRightHandler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableLightsIntegration")) {
    const light = this;
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }
    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnLights") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }
    if (taggerModuleActive && !checkTaggerForAmrsreachForLight(light)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      return wrapped(...args);
    }
    const isInReach = await LightsReach.globalInteractionDistance(tokenSelected, light);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      return;
    }
  }
  return wrapped(...args);
};

export const AmbientSoundPrototypeOnClickRightHandler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableSoundsIntegration")) {
    const sound = this;
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }
    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnSounds") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }
    if (taggerModuleActive && !checkTaggerForAmrsreachForSound(sound)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      return wrapped(...args);
    }
    const isInReach = await SoundsReach.globalInteractionDistance(tokenSelected, sound);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      return;
    }
  }
  return wrapped(...args);
};

export const DrawingPrototypeOnClickLeftHandler = async function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableDrawingsIntegration")) {
    const drawing = this;
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }

    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnStairways") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }

    if (taggerModuleActive && !checkTaggerForAmrsreachForDrawing(drawing)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      return wrapped(...args);
    }
    const isInReach = await DrawingsReach.globalInteractionDistance(tokenSelected, drawing);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      return;
    }
  }
  return wrapped(...args);
};

export const TilePrototypeOnClickLeftHandler = function (wrapped, ...args) {
  if (game.settings.get(CONSTANTS.MODULE_ID, "enableTilesIntegration")) {
    const tile = this;
    let tokenSelected;

    tokenSelected = getFirstPlayerTokenSelected();
    if (!tokenSelected) {
      tokenSelected = getFirstPlayerToken();
    }

    // Check if no token is selected and you are the GM avoid the distance calculation
    let doNotReselectIfGM = false;
    if (
      (!canvas.tokens?.controlled && game.user?.isGM) ||
      (canvas.tokens?.controlled?.length <= 0 && game.user?.isGM) ||
      (!game.settings.get(CONSTANTS.MODULE_ID, "globalInteractionDistanceForGMOnStairways") && game.user?.isGM)
    ) {
      doNotReselectIfGM = true;
    }

    if (taggerModuleActive && !checkTaggerForAmrsreachForTile(tile)) {
      if (!doNotReselectIfGM) {
        reselectTokenAfterInteraction(tokenSelected);
      }
      return wrapped(...args);
    }
    const isInReach = TilesReach.globalInteractionDistance(tokenSelected, tile);
    if (!doNotReselectIfGM) {
      reselectTokenAfterInteraction(tokenSelected);
    }
    if (!isInReach) {
      return;
    }
  }
  return wrapped(...args);
};
