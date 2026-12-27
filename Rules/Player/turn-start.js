"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Effect_1 = require("@civ-clone/core-rule/Effect");
const TurnStart_1 = require("@civ-clone/core-player/Rules/TurnStart");
const warCall_1 = require("../../lib/warCall");
const contact_1 = require("../../lib/contact");
const shamPeace_1 = require("@civ-clone/base-diplomacy/lib/shamPeace");
// A computer player keeping a peace it means to break drops it, without a word, one turn in three (OpenCivOne
//  `Segment_2517.cs` ~L120-135: flag 0x100 becomes 0x200, and its next attack is a sneak attack). The treaty goes
//  unannounced, as it's being dropped (`isDroppingShamPeace`, asked by `Rules/Declaration/expired`), and the sham stays
//  to mark that next battle as a sneak attack (`Rules/Unit/defeated`).
const getRules = (dependencies, random, engine = null) => [
    // Each of a civilization's units looks round as its turn starts, and makes contact with whoever is beside it, as
    //  v474.05's do (civd `CONTROL.C` ~91): units that stand side by side make contact without either moving
    //  (civ-clone/web-renderer#1811).
    new TurnStart_1.default('civ1-diplomacy:player/turn-start/contact', new Effect_1.default((player) => (0, contact_1.default)(dependencies).lookRoundAll(player))),
    new TurnStart_1.default('civ1-diplomacy:player/turn-start/drop-sham-peace', new Effect_1.default((player) => (0, shamPeace_1.default)(dependencies, player, random, 1 / 3))),
    // On its turn of the 32, a computer player may call a person to join its war, and asks for an audience to say so
    //  (`lib/warCall`; civd `DIPLOMAC.C` ~66; civ-clone/web-renderer#1788).
    new TurnStart_1.default('civ1-diplomacy:player/turn-start/call-to-war', new Effect_1.default((player) => (0, warCall_1.default)(dependencies, player).forEach((person) => {
        engine === null || engine === void 0 ? void 0 : engine.emit('civ1-diplomacy:audience-due', player, person);
    }))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=turn-start.js.map