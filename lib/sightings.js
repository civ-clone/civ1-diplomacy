"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sightings = void 0;
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const makeSighting_1 = require("@civ-clone/base-diplomacy-interaction-contact/makeSighting");
/**
 * Having seen a city is how a player learns of a civilization it hasn't met: it may name them from then on
 *  (civ-clone/web-renderer#955). A `Sighting` keeps that, once each way, so it outlives a save. The founder counts as
 *  well as the holder, as a player that loses its last city still founded it. Barbarians are known to everyone, so
 *  none is kept for them.
 */
const sightings = ({ cityRegistry, interactionRegistry, playerWorldRegistry, ruleRegistry, turn, }) => {
    const sees = (player, city) => {
        if ((0, isBarbarian_1.default)(player)) {
            return;
        }
        new Set([city.player(), city.originalPlayer()]).forEach((other) => {
            if (other === player || (0, isBarbarian_1.default)(other)) {
                return;
            }
            (0, makeSighting_1.default)(interactionRegistry, player, other, ruleRegistry, turn);
        });
    };
    return {
        tileDiscovered: (tile, player) => {
            const city = cityRegistry.getByTile(tile);
            if (city !== null) {
                sees(player, city);
            }
        },
        cityAppeared: (city) => playerWorldRegistry
            .entries()
            .forEach((playerWorld) => {
            if (playerWorld.includes(city.tile())) {
                sees(playerWorld.player(), city);
            }
        }),
    };
};
exports.sightings = sightings;
exports.default = exports.sightings;
//# sourceMappingURL=sightings.js.map