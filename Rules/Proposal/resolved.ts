import { declareWar, makePeace } from '../../lib/declareWar';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Acknowledge from '@civ-clone/core-diplomacy/Proposal/Acknowledge';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import Criterion from '@civ-clone/core-rule/Criterion';
import Deal from '@civ-clone/core-deal/Deal';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dependencies from '../../lib/Dependencies';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Effect from '@civ-clone/core-rule/Effect';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import JoinWar from '@civ-clone/library-diplomacy/Proposals/JoinWar';
import JoinWarWithGift from '@civ-clone/library-diplomacy/Proposals/JoinWarWithGift';
import { IProposal } from '@civ-clone/core-diplomacy/Negotiation/Proposal';
import { IResolution } from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import OfferPeaceWithGift from '@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Resolved from '@civ-clone/core-diplomacy/Rules/Proposal/Resolved';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import { activeDeclarations } from '../../lib/declareWar';
import { advancesLacked, give } from '@civ-clone/base-diplomacy/lib/knowledge';
import {
  calm,
  knownMeeting,
  negotiationOf,
} from '@civ-clone/base-diplomacy/lib/meeting';
import { forgetFought, payForCall, warCallIn } from '../../lib/warCall';
import { pickAdvance, recordTaken } from '../../lib/exchanged';
import { withdrawOnPeace } from '../../lib/withdraw';

// What each answer in a meeting means (`Rules/Negotiation/step`). What an accepted proposal gives is its deal's, given by
//  the time these rules hear of it (`Rules/Deal/terms`). One that put no deal, as a proposal in a game saved before there
//  were any, has it given here.
export const getRules = (
  dependencies: Dependencies,
  random: () => number
): Resolved[] => {
  const { playerResearchRegistry, ruleRegistry } = dependencies,
    accepted = (ProposalType: new (...args: any[]) => IProposal) =>
      new Criterion(
        (resolution: IResolution, proposal: IProposal): boolean =>
          resolution instanceof Accept && proposal instanceof ProposalType
      ),
    acknowledged = (...keys: string[]) =>
      new Criterion(
        (resolution: IResolution, proposal: IProposal): boolean =>
          resolution instanceof Acknowledge &&
          proposal instanceof Dialogue &&
          keys.some(
            (key) =>
              proposal.key() === key || proposal.key().startsWith(`${key}.`)
          )
      );

  // What was given as `proposal` was accepted, or `null` if it put no deal.
  const given = (proposal: IProposal): Deal | null =>
    (proposal as ProposeDeal).settled();

  return [
    new Resolved(
      'civ1-diplomacy:proposal/resolved/peace',
      accepted(OfferPeace),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          if (given(proposal) === null) {
            if (proposal instanceof OfferPeaceWithGift) {
              proposal
                .gifts()
                .forEach((gift) =>
                  give(dependencies, gift, proposal.by(), resolution.by())
                );
            }

            makePeace(dependencies, proposal.by(), resolution.by());
          }

          // On Chieftain, the computer player's units leave the person's cities alone (`lib/withdraw`): whenever the
          //  offer is accepted, as in Civ1, even between two already at peace.
          withdrawOnPeace(dependencies, proposal.by(), resolution.by());
        }
      )
    ),

    // The person answers a leader's call to war (`lib/warCall`; civd `DIPLOMAC.C` ~78-108,
    //  civ-clone/web-renderer#1788): the two make peace, the person's peace with the leader's enemy ends, as a
    //  cancelled treaty does (`accord`), and the enemy won't forget it. The leader pays any gold it offered, as much as
    //  it has, and the person gets all of it.
    new Resolved(
      'civ1-diplomacy:proposal/resolved/join-war',
      new Criterion(
        (resolution: IResolution, proposal: IProposal): boolean =>
          resolution instanceof Accept &&
          proposal instanceof JoinWar &&
          warCallIn(dependencies, negotiationOf(proposal)) !== null
      ),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          const caller = proposal.by(),
            person = resolution.by(),
            enemy = (proposal as JoinWar).against();

          // Only the relation changes (`relation_set`): the caller's units near the person's cities stay, as a peace
          //  made in an audience would withdraw them (`make_peace`, `AUDIENCE.C` ~773-789).
          if (given(proposal) === null) {
            if (proposal instanceof JoinWarWithGift) {
              payForCall(dependencies, caller, person, proposal.gift().value());
            }

            makePeace(dependencies, caller, person);

            activeDeclarations(dependencies, Peace, person, enemy).forEach(
              (peace) => peace.expire(person)
            );
          }

          forgetFought(dependencies, caller, person);

          if (!hasVendetta(enemy, person, dependencies.interactionRegistry)) {
            dependencies.interactionRegistry.register(
              new Vendetta(enemy, person, new Never(), ruleRegistry)
            );
          }
        }
      )
    ),

    new Resolved(
      'civ1-diplomacy:proposal/resolved/tribute',
      accepted(DemandTribute),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          if (given(proposal) === null) {
            give(
              dependencies,
              (proposal as DemandTribute).tribute(),
              resolution.by(),
              proposal.by()
            );
          }

          calm(proposal);
        }
      )
    ),

    // The other player cancels its treaty with the computer player's enemy, who won't forget it. Half the time the
    //  computer player then waives its tribute (L853-930).
    new Resolved(
      'civ1-diplomacy:proposal/resolved/cancel-treaty',
      accepted(CancelTreaty),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          const enemy = (proposal as CancelTreaty).with(),
            meeting = knownMeeting(negotiationOf(proposal));

          if (given(proposal) === null) {
            activeDeclarations(
              dependencies,
              Peace,
              resolution.by(),
              enemy
            ).forEach((peace) => peace.expire(resolution.by()));
          }

          if (
            !hasVendetta(
              enemy,
              resolution.by(),
              dependencies.interactionRegistry
            )
          ) {
            dependencies.interactionRegistry.register(
              new Vendetta(enemy, resolution.by(), new Never(), ruleRegistry)
            );
          }

          calm(proposal);

          if (meeting !== null && random() < 0.5) {
            meeting.stance.tribute = 0;
          }
        }
      )
    ),

    new Resolved(
      'civ1-diplomacy:proposal/resolved/exchange-knowledge',
      accepted(ExchangeKnowledge),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          const exchanged = given(proposal);

          if (exchanged !== null) {
            exchanged.terms().forEach((term): void => {
              if (term instanceof AdvanceTerm) {
                recordTaken(proposal, term.to(), term.advance());
              }
            });
          } else {
            // `resolution.by()` agreed to the exchange; each side picks what it takes.
            const [by, other] = [resolution.by(), resolution.for()[0]],
              choose = (player: Player, from: Player) =>
                pickAdvance(
                  dependencies,
                  player,
                  advancesLacked(dependencies, from, player).map((advance) =>
                    advance.sourceClass<typeof Advance>()
                  ),
                  resolution as Accept
                ),
              byAdvance = await choose(by, other),
              otherAdvance = await choose(other, by);

            playerResearchRegistry.getByPlayer(by).addAdvance(byAdvance);
            playerResearchRegistry.getByPlayer(other).addAdvance(otherAdvance);

            recordTaken(proposal, by, byAdvance);
            recordTaken(proposal, other, otherAdvance);
          }

          calm(proposal);
        }
      )
    ),

    new Resolved(
      'civ1-diplomacy:proposal/resolved/declare-war',
      acknowledged('declare-war', 'computer.war'),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> =>
          declareWar(dependencies, proposal.by(), resolution.by())
      )
    ),

    // The other player's senate signs the peace it refused (`meetingSteps`' `overruled`; civd `AUDIENCE.C` ~409, "You
    //  are overruled by the Senate. Treaty signed.", then `make_peace(civ)`). civ-clone/web-renderer#133.
    new Resolved(
      'civ1-diplomacy:proposal/resolved/overruled',
      acknowledged('overruled'),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          makePeace(dependencies, proposal.by(), resolution.by());

          withdrawOnPeace(dependencies, proposal.by(), resolution.by());
        }
      )
    ),

    // Two computer players make peace, each giving the other an advance first if both have one to give
    //  (`Segment_2517.cs` `F0_2517_0cef`).
    new Resolved(
      'civ1-diplomacy:proposal/resolved/computer-peace',
      acknowledged('computer.peace'),
      new Effect(
        async (resolution: IResolution, proposal: IProposal): Promise<void> => {
          const [player, other] = [proposal.by(), resolution.by()],
            theirs = advancesLacked(dependencies, other, player),
            ours = advancesLacked(dependencies, player, other);

          if (theirs.length > 0 && ours.length > 0) {
            give(dependencies, theirs[theirs.length - 1], other, player);
            give(dependencies, ours[ours.length - 1], player, other);
          }

          makePeace(dependencies, player, other);
        }
      )
    ),
  ];
};

export default getRules;
