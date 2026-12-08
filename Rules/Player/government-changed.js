"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Changed_1 = require("@civ-clone/core-government/Rules/Changed");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Vendetta_1 = require("@civ-clone/library-diplomacy/Declarations/Vendetta");
// A civilization whose government changes drops every grudge it holds (civd `DIPLOMAC.C` `set_government()`:
//  `treaties[civ][t] &= ~8` for every `t` when the government differs from the old one, Anarchy starting and ending
//  included). The grudges others hold against it stay. `Changed` runs for every government set, the same one set
//  again included: that happens to a new player (its first, then a civil war's rebels given the empire's), who holds
//  no grudge yet, and to a revolution that ends where it began, which drops them in v474.05 too.
const getRules = (dependencies) => [
    new Changed_1.default('civ1-diplomacy:player/government-changed/forget-vendettas', new Effect_1.default((player) => dependencies.interactionRegistry
        .getByPlayer(player)
        .filter((interaction) => interaction instanceof Vendetta_1.default &&
        interaction.active() &&
        interaction.holder() === player)
        .forEach((vendetta) => vendetta.expire()))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=government-changed.js.map