import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Acknowledge from '@civ-clone/core-diplomacy/Proposal/Acknowledge';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import InteractionRegistry from '@civ-clone/core-diplomacy/InteractionRegistry';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import Player from '@civ-clone/core-player/Player';
import PlayerRegistry from '@civ-clone/core-player/PlayerRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Turn from '@civ-clone/core-turn-based-game/Turn';
import { expect } from 'chai';
import { lastMet, mayDemand } from '../lib/clock';
import mayNegotiate from '@civ-clone/library-diplomacy/lib/mayNegotiate';
import mayNegotiateRules from '../Rules/Player/may-negotiate';

// v474.05's `last_met_turn` (civ-clone/web-renderer#1790, #1797).
describe('the clock a computer player and the person last met by', (): void => {
  const setUp = () => {
    const ruleRegistry = new RuleRegistry(),
      interactionRegistry = new InteractionRegistry(),
      turn = new Turn(),
      computer = new Player(ruleRegistry),
      person = new Player(ruleRegistry),
      dependencies = {
        // Only the person has a client, and it isn't a computer player's.
        clientRegistry: {
          getBy: (key: string, player: Player): object[] =>
            player === person ? [{}] : [],
        },
        interactionRegistry,
        playerRegistry: new PlayerRegistry(),
        turn,
      } as any;

    ruleRegistry.register(...mayNegotiateRules(dependencies));

    // A meeting held on `when`, in which these were said (stand-ins: a `Negotiation` takes its turn from the game's).
    const meet = (when: number, ...interactions: object[]): Negotiation => {
        turn.set(when);

        const negotiation = Object.assign(
          Object.create(Negotiation.prototype),
          {
            players: (): Player[] => [computer, person],
            when: (): number => when,
            interactions: (): object[] => interactions,
          }
        );

        interactionRegistry.register(negotiation);

        return negotiation;
      },
      accepted = (proposal: object): object =>
        Object.assign(Object.create(Accept.prototype), {
          proposal: () => proposal,
        }),
      peace = (): object => accepted(Object.create(OfferPeace.prototype)),
      overruled = (): object =>
        Object.assign(Object.create(Acknowledge.prototype), {
          proposal: () =>
            Object.assign(Object.create(Dialogue.prototype), {
              key: () => 'overruled',
            }),
        }),
      paid = (by: Player, gold: number): object =>
        accepted(
          Object.assign(Object.create(DemandTribute.prototype), {
            by: () => by,
            tribute: () => new Gold(gold),
          })
        ),
      may = (): boolean =>
        mayNegotiate(computer, person, ruleRegistry, interactionRegistry, turn),
      at = (value: number): void => turn.set(value);

    return {
      at,
      computer,
      dependencies,
      may,
      meet,
      overruled,
      paid,
      peace,
      person,
    };
  };

  it('should be set by a meeting, 16 turns on by a peace made in it, and back by tribute the person was paid', (): void => {
    const { computer, dependencies, meet, overruled, paid, peace, person } =
      setUp();

    expect(lastMet(dependencies, computer, person)).to.be.null;

    meet(5);
    expect(lastMet(dependencies, computer, person)).to.equal(5);

    meet(30, peace());
    expect(lastMet(dependencies, computer, person)).to.equal(46);

    meet(70, overruled());
    expect(lastMet(dependencies, computer, person)).to.equal(86);

    // Peace, then tribute paid to the person after it: the last of them stands.
    meet(110, peace(), paid(person, 50));
    expect(lastMet(dependencies, computer, person)).to.equal(110);

    // Tribute the computer player was paid, or nothing, doesn't move it.
    meet(130, paid(computer, 50), paid(person, 0));
    expect(lastMet(dependencies, computer, person)).to.equal(130);
  });

  it('should have the two meet again 16 turns after it, 32 after a peace, re-accepted ones too', (): void => {
    const { at, may, meet, peace } = setUp();

    at(1);
    expect(may()).to.be.true;

    meet(1);
    at(16);
    expect(may()).to.be.false;
    at(17);
    expect(may()).to.be.true;

    // Peace re-accepted between two already at peace: there's no new treaty, but the wait is 32 all the same.
    meet(17, peace());
    at(48);
    expect(may()).to.be.false;
    at(49);
    expect(may()).to.be.true;
  });

  it('should let the person demand tribute only 16 turns after it stood as the meeting began', (): void => {
    // Before the two have met, as v474.05's -1: from the 16th turn.
    const early = setUp();

    expect(mayDemand(early.dependencies, early.meet(15))).to.be.false;

    const { dependencies, meet, peace } = setUp();

    expect(mayDemand(dependencies, meet(16))).to.be.true;
    // The meeting itself doesn't count, nor a peace made in it.
    expect(mayDemand(dependencies, meet(40, peace()))).to.be.true;
    // The peace before it does: the clock is 56.
    expect(mayDemand(dependencies, meet(71))).to.be.false;
    // Each meeting since restarts it: 71, then 87.
    expect(mayDemand(dependencies, meet(87))).to.be.true;
    expect(mayDemand(dependencies, meet(102))).to.be.false;
  });
});
