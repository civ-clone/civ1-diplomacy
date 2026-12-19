import {
  MeetingStepNumbers,
  meetingSteps,
} from '@civ-clone/base-diplomacy/lib/meetingSteps';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTaken from '../../Dialogues/AdvanceTaken';
import Criterion from '@civ-clone/core-rule/Criterion';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Player from '@civ-clone/core-player/Player';
import Step from '@civ-clone/core-diplomacy/Rules/Negotiation/Step';
import { diplomatAudience } from '../../lib/audience';
import { mayDemand } from '../../lib/clock';
import { meetingDeals } from '@civ-clone/base-diplomacy/lib/meetingDeals';
import { meetingFor } from '../../lib/meeting';
import { MEETING_STEP_RULE } from '../../RuleIds';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { republican } from '../../lib/standing';
import { takenBy } from '../../lib/exchanged';
import { warCallTerms } from '../../lib/warCall';

// v474.05's numbers (OpenCivOne `MeetWithKing.cs`): knowledge is offered while the computer player knows six advances
//  or fewer, or isn't hostile (L664-822); v474.05 marks a demand made by setting the tribute to 999, so a tribute
//  above 50 provokes war at peace (L1036-1453); gold goes in fifties; a refused peace is sweetened with an advance at
//  fear 4, then with 2 × fear − 4 fifties (L1300-1453); and at a border meeting, a leader at peace that fears the
//  person above 2 says nothing but the knowledge it swaps, with no welcome and no hand-over (civd `AUDIENCE.C` ~278; civ-clone/web-renderer#1797).
export const stepNumbers: MeetingStepNumbers = {
  openKnowledge: 6,
  provokingTribute: 50,
  goldUnit: 50,
  advanceGiftFear: 4,
  goldGift: (fear: number): number => 2 * fear - 4,
  quietFear: 2,
};

// A meeting between a computer player and another, as v474.05 holds one (OpenCivOne `MeetWithKing.cs`
//  `F6_0000_0000`; civ-clone/web-renderer#427). The computer player, the first of the negotiation's players, came to
//  talk. It has one thing to say at each turn, in v474.05's order, and the other player answers:
//
//  1. Its greeting, then knowledge to swap, for as long as both have something new for the other.
//  2. A call to cancel the other's treaty with its enemy; tribute in gold; failing that, an advance.
//  3. Still hostile, war: when it's provoked (at peace, with a demand made), its demand was refused, or at first
//     contact. Otherwise peace: offered, and signed all the same when the other player's senate overrules its
//     refusal (civ-clone/web-renderer#133); otherwise sweetened when it's refused (an advance, then gold, then
//     everything it has), and war if it's still refused. At peace already, it hands over to the other player, who
//     may demand tribute in turn.
//  4. In the audience a person's Diplomat asks for, a hostile leader always declares war, and a leader at peace
//     offers the peace again before it hands over (civ-clone/web-renderer#1746).
//
// A meeting a person leads isn't one of these, and has no steps here.
//
// Two computer players don't parley: they meet, and the game decides war or peace (`wouldGoToWar`).
//
// The answers on offer come in the order of `meetingSteps`' rows, the one that costs the answering player nothing first, so
//  a client taking the first takes the safe one (civ-clone/web-renderer#674): receiving the emissary, refusing a
//  demand, an exchange or a call to cancel a treaty, accepting peace, and leaving rather than demanding in turn.
//
// Nothing here changes the meeting: what has been said so far is read from the negotiation, so the steps can be
//  asked for as often as a client likes. What each proposal gives is its deal's (`Rules/Deal/terms`), and what an answer
//  means is in `Rules/Proposal/resolved`.
export const getRules = (
  dependencies: Dependencies,
  random: () => number
): Step[] =>
  meetingSteps(
    dependencies,
    {
      // None of this is for talks a person opens with a computer player, which an add-on may allow (`MayOpenTalks`).
      isHuman: (player: Player): boolean =>
        isHuman(player, dependencies.clientRegistry),
      // Whether it's a Diplomat's audience is settled as the meeting is first worked out, so that the request is
      //  taken up by this negotiation and no later one.
      meeting: (negotiation: Negotiation) => {
        diplomatAudience(dependencies, negotiation);

        return meetingFor(dependencies, negotiation, random);
      },
      // civd `AUDIENCE.C`'s `mode` (`lib/audience`, `Rules/Unit/leader-met`).
      envoyAudience: (negotiation: Negotiation): boolean =>
        diplomatAudience(dependencies, negotiation),
      hasSenate: (player: Player): boolean => republican(dependencies, player),
      // civd `AUDIENCE.C` ~536: the demand is greyed until 16 turns after the two last met (`lib/clock`).
      mayDemand: (negotiation: Negotiation): boolean =>
        mayDemand(dependencies, negotiation),
      // civd `DIPLOMAC.C` ~66-114: a leader's call to war, held for nothing else (`lib/warCall`,
      //  civ-clone/web-renderer#1788).
      warCall: (negotiation: Negotiation) =>
        warCallTerms(dependencies, negotiation),
      // civd `AUDIENCE.C` ~408: `else if (civ_gov[civnow] >= 4)`, a Republic or a Democracy that turns the peace down.
      overruled: (player: Player): boolean => republican(dependencies, player),
      // civd `AUDIENCE.C` `closing:`: with a treaty in place and the leader not hostile, the audience goes on to its
      //  welcome and the reply menu, whether the treaty is an old one or was signed a moment ago.
      carriesOnAfterPeace: true,
      // What each proposal has the two give, which `Rules/Deal/terms` gives as it's accepted.
      deals: meetingDeals(dependencies),
      advanceTaken: (
        player: Player,
        advance: typeof Advance,
        negotiation: Negotiation
      ): IAction =>
        new AdvanceTaken(
          player,
          advance,
          negotiation,
          dependencies.ruleRegistry
        ),
      takenBy,
    },
    stepNumbers
  ).map(
    ([applies, next], index) =>
      new Step(
        `${MEETING_STEP_RULE}/${index}`,
        new Criterion(
          (negotiation: Negotiation): boolean =>
            applies(negotiation) && next(negotiation) !== null
        ),
        new Effect((negotiation: Negotiation): IAction => next(negotiation)!)
      )
  );

export default getRules;
