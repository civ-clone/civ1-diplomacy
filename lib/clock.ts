import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Acknowledge from '@civ-clone/core-diplomacy/Proposal/Acknowledge';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dependencies from './Dependencies';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import JoinWar from '@civ-clone/library-diplomacy/Proposals/JoinWar';
import JoinWarWithGift from '@civ-clone/library-diplomacy/Proposals/JoinWarWithGift';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Player from '@civ-clone/core-player/Player';
import RestartsClock from '../Rules/Negotiation/RestartsClock';

// v474.05's `last_met_turn` for a computer player and the person it meets (civd `GLOBALS.C`), worked out from the two
//  players' meetings, and which of them were a Diplomat's audience (`DiplomatAudience`), so that the clock itself need
//  not be saved. Each meeting writes it, in the order things happen in it:
//
//  - the meeting itself, the turn it's held (civd `AUDIENCE.C` ~78);
//  - a peace made in it, accepted, re-accepted or signed by a senate, 16 turns on (`make_peace`, ~406);
//  - tribute the person demanded and was paid, the turn it's held (~557);
//  - a leader's call to war with no gold, accepted, 16 turns on (`DIPLOMAC.C` ~106; `lib/warCall`).
//
// The next meeting is due 16 turns after it (civd `DIPLOMAC.C` ~192), and the person may demand tribute in a meeting
//  only 16 turns after it stood as the meeting began (~536; civ-clone/web-renderer#1790).
//
// A meeting writes its turn only where the `RestartsClock` rules say so: a Diplomat's audience doesn't, as in v474.05
//  (~78: only `mode == 0`; civ-clone/web-renderer#1797), though a peace made in one, or tribute paid in one, does; nor
//  does a call to war (civ-clone/web-renderer#1788).
//
// `null` when the two haven't met, or hadn't before `before`.
export const lastMet = (
  dependencies: Dependencies,
  player: Player,
  other: Player,
  before: Negotiation | null = null
): number | null => {
  const negotiations = dependencies.interactionRegistry
      .getByPlayers(player, other)
      .filter(
        (interaction): interaction is Negotiation =>
          interaction instanceof Negotiation
      )
      // In the order they were held: a stable sort keeps a turn's meetings in the order they were registered.
      .sort((a: Negotiation, b: Negotiation): number => a.when() - b.when()),
    until =
      before === null ? negotiations.length : negotiations.indexOf(before);

  return negotiations
    .slice(0, until === -1 ? negotiations.length : until)
    .reduce((clock: number | null, negotiation: Negotiation): number | null => {
      const turn = negotiation.when(),
        players = negotiation.players(),
        // The person comes first in talks they opened.
        leader = players[negotiation instanceof OpenedTalks ? 1 : 0],
        restarts = dependencies.ruleRegistry
          .process(RestartsClock, negotiation)
          .every((answer: boolean): boolean => answer);

      return negotiation.interactions().reduce(
        (clock: number | null, action): number | null => {
          if (action instanceof Accept) {
            const proposal = action.proposal();

            // A crusade, a call to war with no gold (`lib/warCall`; civd `DIPLOMAC.C` ~106).
            if (
              proposal instanceof OfferPeace ||
              // Or one on any deal an add-on lets the person put, in talks they opened or the leader's own. A call to
              //  war has a rule of its own below, and one it pays for doesn't move the clock.
              (proposal instanceof ProposeDeal &&
                !(proposal instanceof JoinWar) &&
                // What was carried out, so one that lapsed as it was accepted made no peace.
                proposal
                  .settled()
                  ?.terms()
                  .some((term) => term instanceof PeaceTerm)) ||
              (proposal instanceof JoinWar &&
                !(proposal instanceof JoinWarWithGift) &&
                proposal.by() === leader)
            ) {
              return turn + 16;
            }

            if (
              proposal instanceof DemandTribute &&
              proposal.by() !== leader &&
              proposal.tribute() instanceof Gold &&
              (proposal.tribute() as Gold).value() > 0
            ) {
              return turn;
            }
          }

          if (
            action instanceof Acknowledge &&
            action.proposal() instanceof Dialogue &&
            (action.proposal() as Dialogue).key() === 'overruled'
          ) {
            return turn + 16;
          }

          return clock;
        },
        restarts ? turn : clock
      );
    }, null);
};

// Whether the person may demand tribute in `negotiation`, 16 turns after the clock stood as it began; before the two
//  have met, after v474.05's -1, from the 16th turn (civ-clone/web-renderer#1790).
export const mayDemand = (
  dependencies: Dependencies,
  negotiation: Negotiation
): boolean => {
  const [player, other] = negotiation.players(),
    clock = lastMet(dependencies, player, other, negotiation) ?? 0;

  return dependencies.turn.value() - clock >= 16;
};

export default lastMet;
