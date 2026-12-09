import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Unit from '@civ-clone/core-unit/Unit';
import { markFought } from '../../lib/warCall';

// Every battle marks the two players as having fought (civd `BATTLE.C` ~145), for a leader's call to war
//  (`lib/warCall`, civ-clone/web-renderer#1788).
export const getRules = (dependencies: Dependencies): Defeated[] => [
  new Defeated(
    'civ1-diplomacy:unit/defeated/fought',
    new Effect((loser: Unit, winner: Unit): void =>
      markFought(dependencies, winner.player(), loser.player())
    )
  ),
];

export default getRules;
