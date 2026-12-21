"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Engine_1 = require("@civ-clone/core-engine/Engine");
const Defeated_1 = require("@civ-clone/core-unit/Rules/Defeated");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const defeated_1 = require("@civ-clone/base-diplomacy/lib/rules/defeated");
const warCall_1 = require("../../lib/warCall");
// Every battle marks the two players as having fought (civd `BATTLE.C` ~145), for a leader's call to war
//  (`lib/warCall`, civ-clone/web-renderer#1788). And the first battle between a computer player that dropped a peace it
//  only pretended to keep (`Rules/Player/turn-start`) and the player it kept it with is a sneak attack: "Sneak attack by
//  <nation> forces!" to the player attacked (`BATTLE.C`: flag 0x200), heard as `player:sneak-attacked`, once; where the
//  other side attacked first, the mark goes without a word (civ-clone/web-renderer#2283).
const getRules = (dependencies, engine = Engine_1.instance) => [
    new Defeated_1.default('civ1-diplomacy:unit/defeated/fought', new Effect_1.default((loser, winner) => (0, warCall_1.markFought)(dependencies, winner.player(), loser.player()))),
    ...(0, defeated_1.default)('civ1-diplomacy', dependencies, engine),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=defeated.js.map