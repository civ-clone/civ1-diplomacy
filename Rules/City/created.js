"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Created_1 = require("@civ-clone/core-city/Rules/Created");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const sightings_1 = require("../../lib/sightings");
const getRules = (dependencies) => [
    // A city founded where a player has already looked is one it sees (civ-clone/web-renderer#955).
    new Created_1.default('civ1-diplomacy:city/created/sighting', new Effect_1.default((0, sightings_1.default)(dependencies).cityAppeared)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=created.js.map