"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Effect_1 = require("@civ-clone/core-rule/Effect");
const VisibilityChanged_1 = require("@civ-clone/core-player-world/Rules/Player/VisibilityChanged");
const sightings_1 = require("../../lib/sightings");
const getRules = (dependencies) => [
    // A player that discovers a tile with a city on it learns of the city's holder and founder (civ-clone/web-renderer#955).
    new VisibilityChanged_1.default('civ1-diplomacy:player/visibility-changed/sighting', new Effect_1.default((0, sightings_1.default)(dependencies).tileDiscovered)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=visibility-changed.js.map