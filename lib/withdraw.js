"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.withdrawOnPeace = exports.unitsToWithdraw = void 0;
const civ1Distance_1 = require("@civ-clone/civ1-world/lib/civ1Distance");
const TileOwner_1 = require("@civ-clone/core-territory/TileOwner");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const level_1 = require("@civ-clone/civ1-difficulty/level");
// How near a city a computer player's unit is withdrawn from: the squares the city can work.
const WITHDRAWN_WITHIN = 2;
/**
 * The units of `computer` that a peace with `person` removes: those whose nearest city, anyone's, is one of `person`'s
 * and no more than 2 away, as Civ1 measures it (`civ1Distance`), which is the squares that city can work. A unit as
 * near to another player's city is left: the first city found at the least distance is the nearest (civd `CORE.C`
 * `near_city`), here in the order the cities were founded. Civ1 looks through its city slots, and a new city takes a
 * destroyed one's, so the two can differ once a city has been destroyed.
 *
 * In a game with borders (core-territory, the Culture add-on), a unit on a square someone holds is withdrawn when the
 * person holds it, and left when anyone else does, however near a city it is: the borders say whose land it's on.
 */
const unitsToWithdraw = (dependencies, person, computer) => {
    const cities = dependencies.cityRegistry
        .entries()
        .filter((city) => !city.destroyed());
    return dependencies.unitRegistry
        .getByPlayer(computer)
        .filter((unit) => {
        if (unit.destroyed()) {
            return false;
        }
        const holder = (0, TileOwner_1.holderOf)(unit.tile());
        if (holder !== null) {
            return holder === person;
        }
        let nearest = null, least = Infinity;
        cities.forEach((city) => {
            const distance = (0, civ1Distance_1.civ1Distance)(unit.tile(), city.tile());
            if (distance < least) {
                [nearest, least] = [city, distance];
            }
        });
        return (nearest !== null &&
            nearest.player() === person &&
            least <= WITHDRAWN_WITHIN);
    });
};
exports.unitsToWithdraw = unitsToWithdraw;
/**
 * On Chieftain, a computer player that makes peace with a person withdraws its units from around that person's cities:
 * they're removed, lost to no one (civd `AUDIENCE.C` `make_peace`, civ-clone/web-renderer#174). Nothing happens above
 * Chieftain, between two computer players, or between two people.
 */
const withdrawOnPeace = (dependencies, player, other) => {
    if ((0, level_1.levelOf)(dependencies.gameDifficultyRegistry) !== 0) {
        return;
    }
    const [playerIsHuman, otherIsHuman] = [player, other].map((each) => (0, isHuman_1.default)(each, dependencies.clientRegistry));
    if (playerIsHuman === otherIsHuman) {
        return;
    }
    const [person, computer] = playerIsHuman ? [player, other] : [other, player];
    // All of them are found before any is removed: a ship's cargo goes down with it, and is on the list already.
    (0, exports.unitsToWithdraw)(dependencies, person, computer).forEach((unit) => {
        if (!unit.destroyed()) {
            unit.destroy();
        }
    });
};
exports.withdrawOnPeace = withdrawOnPeace;
exports.default = exports.withdrawOnPeace;
//# sourceMappingURL=withdraw.js.map