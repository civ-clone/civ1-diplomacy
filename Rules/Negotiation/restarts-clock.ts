import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import { audienceRecordOf } from '../../lib/audience';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import { RESTARTS_CLOCK_RULE } from '../../RuleIds';
import RestartsClock from './RestartsClock';

// A meeting at a border sets the meeting clock to its turn, and a Diplomat's audience doesn't (civd `AUDIENCE.C` ~78:
//  `if (mode == 0) last_met_turn[civ] = turn_tick;`; civ-clone/web-renderer#1797). A peace made in an audience, or
//  tribute paid in one, still sets it.
export const getRules = (dependencies: Dependencies): RestartsClock[] => [
  new RestartsClock(
    RESTARTS_CLOCK_RULE,
    new Criterion(
      (negotiation: Negotiation): boolean =>
        audienceRecordOf(dependencies, negotiation) !== null
    ),
    new Effect((): boolean => false)
  ),
];

export default getRules;
