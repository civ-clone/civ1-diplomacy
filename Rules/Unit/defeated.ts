import {
  Engine,
  instance as engineInstance,
} from '@civ-clone/core-engine/Engine';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Unit from '@civ-clone/core-unit/Unit';
import defeatedRules from '@civ-clone/base-diplomacy/lib/rules/defeated';
import { markFought } from '../../lib/warCall';

// Every battle marks the two players as having fought (civd `BATTLE.C` ~145), for a leader's call to war
//  (`lib/warCall`, civ-clone/web-renderer#1788). And the first battle between a computer player that dropped a peace it
//  only pretended to keep (`Rules/Player/turn-start`) and the player it kept it with is a sneak attack: "Sneak attack by
//  <nation> forces!" to the player attacked (`BATTLE.C`: flag 0x200), heard as `player:sneak-attacked`, once; where the
//  other side attacked first, the mark goes without a word (civ-clone/web-renderer#2283).
export const getRules = (
  dependencies: Dependencies,
  engine: Pick<Engine, 'emit'> = engineInstance
): Defeated[] => [
  new Defeated(
    'civ1-diplomacy:unit/defeated/fought',
    new Effect((loser: Unit, winner: Unit): void =>
      markFought(dependencies, winner.player(), loser.player())
    )
  ),
  ...defeatedRules('civ1-diplomacy', dependencies, engine),
];

export default getRules;
