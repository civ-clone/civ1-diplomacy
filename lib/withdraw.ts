import City from '@civ-clone/core-city/City';
import Dependencies from './Dependencies';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import { civ1Distance } from '@civ-clone/civ1-world/lib/civ1Distance';
import { holderOf } from '@civ-clone/core-territory/TileOwner';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { levelOf } from '@civ-clone/civ1-difficulty/level';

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
export const unitsToWithdraw = (
  dependencies: Dependencies,
  person: Player,
  computer: Player
): Unit[] => {
  const cities = dependencies.cityRegistry
    .entries()
    .filter((city: City): boolean => !city.destroyed());

  return dependencies.unitRegistry
    .getByPlayer(computer)
    .filter((unit: Unit): boolean => {
      if (unit.destroyed()) {
        return false;
      }

      const holder = holderOf(unit.tile());

      if (holder !== null) {
        return holder === person;
      }

      let nearest: City | null = null,
        least = Infinity;

      cities.forEach((city: City): void => {
        const distance = civ1Distance(unit.tile(), city.tile());

        if (distance < least) {
          [nearest, least] = [city, distance];
        }
      });

      return (
        nearest !== null &&
        (nearest as City).player() === person &&
        least <= WITHDRAWN_WITHIN
      );
    });
};

/**
 * On Chieftain, a computer player that makes peace with a person withdraws its units from around that person's cities:
 * they're removed, lost to no one (civd `AUDIENCE.C` `make_peace`, civ-clone/web-renderer#174). Nothing happens above
 * Chieftain, between two computer players, or between two people.
 */
export const withdrawOnPeace = (
  dependencies: Dependencies,
  player: Player,
  other: Player
): void => {
  if (levelOf(dependencies.gameDifficultyRegistry) !== 0) {
    return;
  }

  const [playerIsHuman, otherIsHuman] = [player, other].map((each) =>
    isHuman(each, dependencies.clientRegistry)
  );

  if (playerIsHuman === otherIsHuman) {
    return;
  }

  const [person, computer] = playerIsHuman ? [player, other] : [other, player];

  // All of them are found before any is removed: a ship's cargo goes down with it, and is on the list already.
  unitsToWithdraw(dependencies, person, computer).forEach(
    (unit: Unit): void => {
      if (!unit.destroyed()) {
        unit.destroy();
      }
    }
  );
};

export default withdrawOnPeace;
