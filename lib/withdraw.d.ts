import Dependencies from './Dependencies';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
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
export declare const unitsToWithdraw: (
  dependencies: Dependencies,
  person: Player,
  computer: Player
) => Unit[];
/**
 * On Chieftain, a computer player that makes peace with a person withdraws its units from around that person's cities:
 * they're removed, lost to no one (civd `AUDIENCE.C` `make_peace`, civ-clone/web-renderer#174). Nothing happens above
 * Chieftain, between two computer players, or between two people.
 */
export declare const withdrawOnPeace: (
  dependencies: Dependencies,
  player: Player,
  other: Player
) => void;
export default withdrawOnPeace;
