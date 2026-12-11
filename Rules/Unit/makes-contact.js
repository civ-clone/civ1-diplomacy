"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const RuleIds_1 = require("../../RuleIds");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Types_1 = require("@civ-clone/library-unit/Types");
const MakesContact_1 = require("./MakesContact");
const playersMet_1 = require("@civ-clone/library-diplomacy/lib/playersMet");
// Who a unit makes contact with in v474.05: the players it meets beside it (`Rules/Unit/meets`), as contact is made
//  only where they meet (civd `DIPLOMAC.C` `diplomacy_event`, called only from `UNITS.C` `unit_sight` ~150). So only a
//  land unit on land, with a unit beside it on land that isn't an aircraft: a ship or an aircraft makes no contact, nor
//  does a unit beside a city with no units in it (civ-clone/web-renderer#1811). So a `MeetsBeside` rule that keeps two
//  players from meeting keeps them from making contact here too.
const getRules = (dependencies) => [
    new MakesContact_1.default(RuleIds_1.CONTACT_ON_LAND_RULE, 
    // `neighboursMet` asks the same of each neighbour: this saves the asking for a ship or an aircraft.
    new Criterion_1.default((unit) => unit instanceof Types_1.Land && unit.tile().isLand()), new Effect_1.default((unit) => (0, playersMet_1.neighboursMet)(unit, dependencies.unitRegistry, dependencies.ruleRegistry))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=makes-contact.js.map