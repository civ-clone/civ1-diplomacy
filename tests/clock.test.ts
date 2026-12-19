import Deal from '@civ-clone/core-deal/Deal';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import Term from '@civ-clone/core-deal/Term';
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
import DiplomatAudience from '../Records/DiplomatAudience';
import restartsClockRules from '../Rules/Negotiation/restarts-clock';
import { RESTARTS_CLOCK_RULE } from '../RuleIds';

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
        ruleRegistry,
        turn,
      } as any;

    ruleRegistry.register(
      ...mayNegotiateRules(dependencies),
      ...restartsClockRules(dependencies)
    );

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
      dealt = (deal: Deal, settled: Deal | null): object =>
        accepted(
          Object.assign(Object.create(ProposeDeal.prototype), {
            deal: () => deal,
            settled: () => settled,
          })
        ),
      agreed = (...terms: Term[]): object => {
        const deal = new Deal(person, computer, ...terms);

        return dealt(deal, deal);
      },
      lapsed = (...terms: Term[]): object =>
        dealt(new Deal(person, computer, ...terms), null),
      may = (): boolean =>
        mayNegotiate(computer, person, ruleRegistry, interactionRegistry, turn),
      at = (value: number): void => turn.set(value);

    // Talks the person opened on `when`.
    const opened = (when: number, ...interactions: object[]): Negotiation =>
      Object.assign(
        Object.setPrototypeOf(
          meet(when, ...interactions),
          OpenedTalks.prototype
        ),
        { players: (): Player[] => [person, computer] }
      );

    // The meeting held on `when` was a Diplomat's audience.
    const audience = (when: number, ...interactions: object[]): Negotiation => {
      const negotiation = meet(when, ...interactions);

      interactionRegistry.register(
        new DiplomatAudience(computer, person, negotiation, ruleRegistry, turn)
      );

      return negotiation;
    };

    return {
      agreed,
      lapsed,
      at,
      audience,
      computer,
      dependencies,
      ruleRegistry,
      may,
      meet,
      opened,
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

  it('should be set 16 turns on by a peace on a deal in a leader’s own meeting, as by one it offers', (): void => {
    const { agreed, computer, dependencies, lapsed, meet, person } = setUp(),
      clock = (): number | null => lastMet(dependencies, computer, person);

    meet(10, agreed(new GoldTerm(person, computer, 50)));
    expect(clock()).to.equal(10);
    meet(30, agreed(new PeaceTerm(person, computer)));
    expect(clock()).to.equal(46);
    meet(70, lapsed(new PeaceTerm(person, computer)));
    expect(clock()).to.equal(70);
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

  it('should be left as it was by a Diplomat’s audience, but for a peace made in it (#1797)', (): void => {
    const { audience, computer, dependencies, meet, peace, person } = setUp();

    meet(10);
    audience(20);
    expect(lastMet(dependencies, computer, person)).to.equal(10);

    audience(30, peace());
    expect(lastMet(dependencies, computer, person)).to.equal(46);
  });

  it('should be left as it was by talks the person opened, so the leader still comes when it would have', (): void => {
    const { at, computer, dependencies, may, meet, opened, person } = setUp();

    opened(3);
    expect(lastMet(dependencies, computer, person)).to.be.null;

    meet(5);
    opened(12);
    expect(lastMet(dependencies, computer, person)).to.equal(5);
    at(21);
    expect(may()).to.equal(true);
  });

  it('should be set by what is agreed in talks the person opened, as in a meeting the leader held', (): void => {
    const {
        agreed,
        computer,
        dependencies,
        lapsed,
        meet,
        opened,
        paid,
        person,
      } = setUp(),
      clock = (): number | null => lastMet(dependencies, computer, person);

    meet(5);
    opened(10, paid(computer, 50));
    expect(clock()).to.equal(5);
    opened(12, paid(person, 50));
    expect(clock()).to.equal(12);

    // Any other deal leaves it, and one that makes peace puts it 16 turns on.
    opened(20, agreed(new GoldTerm(person, computer, 5)));
    expect(clock()).to.equal(12);
    // Agreed to, but it couldn't be carried out.
    opened(
      20,
      lapsed(new PeaceTerm(person, computer), new PeaceTerm(computer, person))
    );
    expect(clock()).to.equal(12);
    opened(
      21,
      agreed(
        new GoldTerm(person, computer, 5),
        new PeaceTerm(person, computer),
        new PeaceTerm(computer, person)
      )
    );
    expect(clock()).to.equal(37);
  });

  it('should be set by a meeting the person’s units started while the game plays for them', (): void => {
    const { computer, dependencies, meet, peace, person } = setUp();

    Object.assign(meet(5), { players: (): Player[] => [person, computer] });
    expect(lastMet(dependencies, computer, person)).to.equal(5);
    Object.assign(meet(9, peace()), {
      players: (): Player[] => [person, computer],
    });
    expect(lastMet(dependencies, computer, person)).to.equal(25);
  });

  it('should be set by an audience too where the rule is superseded', (): void => {
    const { audience, computer, dependencies, meet, person, ruleRegistry } =
      setUp();

    // As a rule set superseding it does.
    ruleRegistry.disableById(RESTARTS_CLOCK_RULE);

    meet(10);
    audience(20);
    expect(lastMet(dependencies, computer, person)).to.equal(20);
  });

  it('should stay unset after an audience as the first meeting, but for tribute paid in it (#1797)', (): void => {
    const { audience, computer, dependencies, paid, person } = setUp();

    audience(10);
    expect(lastMet(dependencies, computer, person)).to.be.null;

    audience(20, paid(person, 50));
    expect(lastMet(dependencies, computer, person)).to.equal(20);
  });
});
