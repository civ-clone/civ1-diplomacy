"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Moved_1 = require("@civ-clone/core-unit/Rules/Moved");
const contact_1 = require("../../lib/contact");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
// A unit that has moved looks round, and makes contact with whoever the rules have it make contact with
//  (`MakesContact`, civd `CONTROL.C` ~945).
const getRules = (dependencies) => [
    new Moved_1.default('civ1-diplomacy:unit/moved/contact', 
    // Barbarians make contact with no one (civ-clone/web-renderer#169).
    new Criterion_1.default((unit) => !(0, isBarbarian_1.default)(unit.player())), new Effect_1.default((unit) => (0, contact_1.default)(dependencies).lookRound(unit))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=moved.js.map