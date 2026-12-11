"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Created_1 = require("@civ-clone/core-unit/Rules/Created");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Low_1 = require("@civ-clone/core-rule/Priorities/Low");
const contact_1 = require("../../lib/contact");
// A unit just made looks round, and makes contact at once, as v474.05's does (civd `UNITS.C` ~304,
//  civ-clone/web-renderer#1812). A loaded game's units aren't made by their constructor, so a load makes none. Late, so
//  the unit is registered and set up before anyone reads it.
const getRules = (dependencies) => [
    new Created_1.default('civ1-diplomacy:unit/created/contact', new Low_1.default(), new Effect_1.default((unit) => (0, contact_1.default)(dependencies).lookRound(unit))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=created.js.map