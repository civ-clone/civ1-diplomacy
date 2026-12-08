import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import LeaderMet from '@civ-clone/base-unit-action-meet-with-leader/Rules/LeaderMet';
import Player from '@civ-clone/core-player/Player';
import Unit from '@civ-clone/core-unit/Unit';
import { audienceAsked } from '../../lib/audience';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';

export const DIPLOMAT_AUDIENCE_RULE = 'civ1-diplomacy:unit/leader-met/audience';

// The meeting a person's Diplomat asks a computer player's leader for is an audience (`lib/audience`), which v474.05
//  holds differently from a meeting at a border (civd `AUDIENCE.C`'s `mode`, civ-clone/web-renderer#1746): a hostile
//  leader throws the Diplomat out and declares war, whatever the two had (~370), and a leader at peace offers the
//  peace again, so that refusing it, with no Senate to overrule the refusal, ends it (~392-415).
//
// Its own rule so a rule set can take its place: without it a Diplomat's meeting is held as any other.
export const getRules = (dependencies: Dependencies): LeaderMet[] => [
  new LeaderMet(
    DIPLOMAT_AUDIENCE_RULE,
    new Criterion(
      (unit: Unit, player: Player): boolean =>
        isHuman(unit.player(), dependencies.clientRegistry) &&
        !isHuman(player, dependencies.clientRegistry)
    ),
    new Effect((unit: Unit, player: Player): void =>
      audienceAsked(dependencies, unit.player(), player)
    )
  ),
];

export default getRules;
