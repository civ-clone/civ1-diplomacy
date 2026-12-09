"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Created_1 = require("@civ-clone/core-diplomacy/Rules/Interaction/Created");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const warCall_1 = require("../../lib/warCall");
// A peace made clears what the two have fought, both ways (civd `relation_set`, `DIPLOMAC.C` ~251;
//  civ-clone/web-renderer#1788). A loaded game's peaces aren't made again: loading builds no interaction anew.
const getRules = (dependencies) => [
    new Created_1.default('civ1-diplomacy:interaction/created/peace-clears-fought', new Criterion_1.default((interaction) => interaction instanceof Peace_1.default), new Effect_1.default((interaction) => {
        const [player, other] = interaction.players();
        (0, warCall_1.forgetFought)(dependencies, player, other);
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=created.js.map