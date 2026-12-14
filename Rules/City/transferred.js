"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Transferred_1 = require("@civ-clone/core-city/Rules/Transferred");
const sightings_1 = require("../../lib/sightings");
const getRules = (dependencies) => {
    const { cityAppeared } = (0, sightings_1.default)(dependencies);
    return [
        // Whoever has seen a city learns of the player it is handed to (civ-clone/web-renderer#955).
        new Transferred_1.default('civ1-diplomacy:city/transferred/sighting', new Effect_1.default((city) => cityAppeared(city))),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=transferred.js.map