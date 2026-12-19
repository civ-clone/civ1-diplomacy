import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import { wasAudience } from '../../lib/audience';
import { warCallIn } from '../../lib/warCall';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import { RESTARTS_CLOCK_RULE } from '../../RuleIds';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { personLed } from '@civ-clone/base-diplomacy/lib/personLed';
import RestartsClock from './RestartsClock';

// A meeting at a border sets the meeting clock to its turn, and a Diplomat's audience doesn't (civd `AUDIENCE.C` ~78:
//  `if (mode == 0) last_met_turn[civ] = turn_tick;`; civ-clone/web-renderer#1797). A peace made in an audience, or
//  tribute paid in one, still sets it. Nor does a leader's call to war, held apart from `AUDIENCE.C` (`DIPLOMAC.C`
//  ~66-114; civ-clone/web-renderer#1788), though a crusade accepted in one sets it 16 turns on (`lib/clock`). Nor do talks a person opens, which
//  Civilization has none of, so a leader still comes when it would have.
export const getRules = (dependencies: Dependencies): RestartsClock[] => [
  new RestartsClock(
    RESTARTS_CLOCK_RULE,
    new Criterion(
      (negotiation: Negotiation): boolean =>
        wasAudience(dependencies, negotiation) ||
        personLed(
          (player) => isHuman(player, dependencies.clientRegistry),
          negotiation
        ) ||
        warCallIn(dependencies, negotiation) !== null
    ),
    new Effect((): boolean => false)
  ),
];

export default getRules;
