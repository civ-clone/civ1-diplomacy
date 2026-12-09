"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Types_1 = require("@civ-clone/library-unit/Types");
const RuleIds_1 = require("../../RuleIds");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Meets_1 = require("@civ-clone/library-diplomacy/Rules/Unit/Meets");
const MeetsBeside_1 = require("@civ-clone/library-diplomacy/Rules/Unit/MeetsBeside");
const playersMet_1 = require("@civ-clone/library-diplomacy/lib/playersMet");
// Who a unit meets in v474.05 (civd `UNITS.C` `unit_sight`, the only caller of `diplomacy_event`):
// - only a land unit on land, and only the owner of a unit beside it on land that isn't an aircraft (~150): a ship
//  in a city counts, as the city is on land, and a ship at sea, an aircraft, or a land unit carried past on a ship
//  meets no one. v474.05 looks only at the unit on top of the stack beside it; here any unit in the stack that is on
//  land and isn't an aircraft is met;
// - not only after a move, but each turn, by every one of a civilization's units, fortified or not (`CONTROL.C` ~90,
//  before a fortified or sentried unit is skipped): units that stand next to each other meet again whenever the two
//  may talk (`Rules/Player/may-negotiate`), without either moving (civ-clone/web-renderer#1801).
const getRules = (dependencies) => [
    new MeetsBeside_1.default(RuleIds_1.MEETS_ON_LAND_RULE, new Effect_1.default((unit, other) => unit instanceof Types_1.Land &&
        unit.tile().isLand() &&
        !(other instanceof Types_1.Air) &&
        other.tile().isLand())),
    new Meets_1.default(RuleIds_1.MEETS_NEIGHBOURS_RULE, new Criterion_1.default((unit) => unit instanceof Types_1.Land), new Effect_1.default((unit) => (0, playersMet_1.neighboursMet)(unit, dependencies.unitRegistry, dependencies.ruleRegistry))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=meets.js.map