import { Side, position } from './lib/position';
import callToWar, {
  callDue,
  fought,
  markFought,
  pendingCalls,
  warCallIn,
} from '../lib/warCall';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Unit from '@civ-clone/core-unit/Unit';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import WarCall from '../Records/WarCall';
import { civilizationNumber } from '../Rules/Player/may-negotiate';
import { activeDeclarations } from '../lib/declareWar';
import created from '../Rules/Interaction/created';
import defeated from '../Rules/Unit/defeated';
import { expect } from 'chai';
import { hasVendetta } from '@civ-clone/library-diplomacy/lib/holds';
import interaction from '../Rules/Negotiation/interaction';
import { lastMet } from '../lib/clock';
import resolved from '../Rules/Proposal/resolved';
import restartsClock from '../Rules/Negotiation/restarts-clock';
import step from '../Rules/Negotiation/step';

// A leader's call to war (civ-clone/web-renderer#1788; civd `DIPLOMAC.C` ~66-114).

type Setup = ReturnType<typeof position>;

// The caller's turn of the 32: its civilization, the fixture's first, is `Civilization0`.
const callersTurn =
  (civilizationNumber({
    civilization: () => ({ sourceClass: () => ({ name: 'Civilization0' }) }),
  } as unknown as Player) %
    8) *
  4;

// The caller (the first player), the person, and the caller's enemy, who is `enemy` strong to the caller's 2 (units'
//  attack and defence). The caller and the person have talked before, the person is at peace with the enemy, and the
//  caller has fought it.
const war = (
  enemy: number,
  {
    gold = 350,
    offTurn = false,
    fight = true,
    peace = true,
    talked = true,
    turn = 96 + callersTurn + (offTurn ? 1 : 0),
  }: {
    gold?: number;
    offTurn?: boolean;
    fight?: boolean;
    peace?: boolean;
    talked?: boolean;
    turn?: number;
  } = {}
): Setup => {
  const sides: Side[] = [
      { gold, units: [{ on: 0, attack: 1, defence: 1 }] },
      { human: true, gold: 10, units: [{ on: 1, attack: 1, defence: 1 }] },
      { units: [{ on: 2, attack: enemy - 1, defence: 1 }] },
    ],
    // By default the caller's turn of the 32, in the fourth round of them, or the turn after.
    setup = position(sides, { turn }),
    [caller, person, foe] = setup.players;

  setup.ruleRegistry.register(
    ...step(setup.dependencies, () => 0.9),
    ...resolved(setup.dependencies, () => 0.9),
    ...interaction(setup.dependencies),
    ...restartsClock(setup.dependencies),
    ...created(setup.dependencies),
    ...defeated(setup.dependencies)
  );

  if (talked) {
    setup.interactionRegistry.register(
      new Negotiation(caller, person, setup.ruleRegistry)
    );
  }

  if (peace) {
    setup.interactionRegistry.register(
      new Peace(person, foe, new Never(), setup.ruleRegistry)
    );
  }

  if (fight) {
    markFought(setup.dependencies, caller, foe);
  }

  return setup;
};

// The audience the call waits for, the caller leading it, as the person's client opens it: the person receives the
//  emissary, or turns it away, and answers the call. What each side did, by class.
const audience = async (
  setup: Setup,
  receives: boolean,
  accepts: boolean
): Promise<{ log: string[]; negotiation: Negotiation }> => {
  const [caller, person] = setup.players,
    negotiation = new Negotiation(caller, person, setup.ruleRegistry),
    log: string[] = [];

  negotiation.proceed(
    new Initiate(caller, negotiation, setup.ruleRegistry) as IAction
  );
  log.push('Initiate');

  for (let i = 0; i < 10 && !negotiation.terminated(); i++) {
    const steps = negotiation.nextSteps(),
      chosen =
        steps.find((action: IAction): boolean =>
          action instanceof Resolution
            ? action.proposal() instanceof Initiate
              ? action instanceof (receives ? Accept : Decline)
              : action instanceof (accepts ? Accept : Decline)
            : false
        ) ?? steps[0];

    log.push(chosen.constructor.name);
    negotiation.proceed(chosen);

    if (chosen instanceof Resolution) {
      await chosen.proposal().resolve(chosen);
    }
  }

  setup.interactionRegistry.register(negotiation);

  return { log, negotiation };
};

const calls = (setup: Setup): WarCall[] =>
  setup.interactionRegistry
    .entries()
    .filter((entry): entry is WarCall => entry instanceof WarCall);

describe('a call to war', (): void => {
  it('asks for help with gold against an enemy more than twice as strong, on its turn of the 32', (): void => {
    const setup = war(5),
      [caller, person, foe] = setup.players;

    expect(callToWar(setup.dependencies, caller)).eql([person]);

    const [call] = pendingCalls(setup.dependencies, caller, person);

    expect(call.against()).equal(foe);
    // 350 gold: 3 hundreds, 50 each.
    expect(call.gold()).equal(150);
    expect(call.negotiation()).equal(null);
    // What the caller fought is cleared, one way.
    expect(fought(setup.dependencies, caller, foe)).false;
    expect(fought(setup.dependencies, foe, caller)).true;
  });

  it('offers from 50 to 500 gold', (): void => {
    [
      [30, 50],
      [99, 50],
      [5000, 500],
    ].forEach(([gold, cost]) => {
      const setup = war(5, { gold }),
        [caller] = setup.players;

      callToWar(setup.dependencies, caller);

      expect(calls(setup).map((call) => call.gold())).eql([cost]);
    });
  });

  it('asks for a crusade, with no gold, against an enemy stronger but no more than twice as strong', (): void => {
    const setup = war(4),
      [caller] = setup.players;

    callToWar(setup.dependencies, caller);

    expect(calls(setup).map((call) => call.gold())).eql([0]);
  });

  it('asks nothing off its turn, against a weaker enemy, of a person it fought, or one at war with the enemy', (): void => {
    [
      war(5, { offTurn: true }),
      war(2),
      war(5, { peace: false }),
      war(5, { fight: false }),
    ].forEach((setup) => {
      expect(callToWar(setup.dependencies, setup.players[0])).eql([]);
      expect(calls(setup)).eql([]);
    });

    const setup = war(5),
      [caller, person] = setup.players;

    markFought(setup.dependencies, caller, person);

    expect(callToWar(setup.dependencies, caller)).eql([]);
  });

  it('is never made by the person, even on its own turn of the 32', (): void => {
    const personsTurn =
        (civilizationNumber({
          civilization: () => ({
            sourceClass: () => ({ name: 'Civilization1' }),
          }),
        } as unknown as Player) %
          8) *
        4,
      setup = war(5, { turn: 96 + personsTurn }),
      [caller, person] = setup.players;

    // The person has fought an enemy of its own that the caller is at peace with, and is the weaker: a computer
    //  player would call.
    markFought(setup.dependencies, person, caller);

    expect(callToWar(setup.dependencies, person)).eql([]);
  });

  it('is not made to a person the caller has never talked to', (): void => {
    const setup = war(5, { talked: false }),
      [caller] = setup.players;

    expect(callToWar(setup.dependencies, caller)).eql([]);
    expect(calls(setup)).eql([]);
  });

  it('drops a call still waiting at its next turn of the 32', (): void => {
    const setup = war(5),
      [caller, , foe] = setup.players;

    callToWar(setup.dependencies, caller);

    const [first] = calls(setup);

    setup.dependencies.turn.set(setup.dependencies.turn.value() + 32);
    markFought(setup.dependencies, caller, foe);
    callToWar(setup.dependencies, caller);

    expect(calls(setup)).length(1);
    expect(calls(setup)).not.include(first);
  });

  it('is not made more than a turn after the check, and dropped', async (): Promise<void> => {
    const setup = war(5),
      [caller] = setup.players;

    callToWar(setup.dependencies, caller);
    setup.dependencies.turn.set(setup.dependencies.turn.value() + 2);

    const { log, negotiation } = await audience(setup, true, true);

    expect(log).not.include('JoinWarWithGift');
    expect(warCallIn(setup.dependencies, negotiation)).equal(null);
    expect(calls(setup)).eql([]);
  });

  it('is not made once its terms no longer hold, and dropped', async (): Promise<void> => {
    const setup = war(5),
      [caller, person, foe] = setup.players;

    callToWar(setup.dependencies, caller);
    // The person has gone to war with the enemy in the meantime.
    activeDeclarations(setup.dependencies, Peace, person, foe).forEach(
      (peace) => peace.expire(person)
    );

    const { log } = await audience(setup, true, true);

    expect(log).not.include('JoinWarWithGift');
    expect(calls(setup)).eql([]);
  });

  it('is due while it can still be made, and not once it has lapsed', (): void => {
    const setup = war(5),
      [caller, person, foe] = setup.players;

    expect(callDue(setup.dependencies, caller, person)).false;

    callToWar(setup.dependencies, caller);

    expect(callDue(setup.dependencies, caller, person)).true;
    expect(callDue(setup.dependencies, caller, foe)).false;

    setup.dependencies.turn.set(setup.dependencies.turn.value() + 1);

    expect(callDue(setup.dependencies, caller, person)).true;

    setup.dependencies.turn.set(setup.dependencies.turn.value() + 1);

    expect(callDue(setup.dependencies, caller, person)).false;
    expect(callDue(setup.dependencies, person, caller)).false;
    // Asking changes nothing: the lapsed call is still there, and the answer the same.
    expect(pendingCalls(setup.dependencies, caller, person)).length(1);
    expect(callDue(setup.dependencies, caller, person)).false;
  });

  it('is not due once the two have fought, the person is at war with the enemy, or the enemy is the weaker', (): void => {
    const lapse: ((setup: Setup) => void)[] = [
      (setup) =>
        markFought(setup.dependencies, setup.players[0], setup.players[1]),
      (setup) =>
        activeDeclarations(
          setup.dependencies,
          Peace,
          setup.players[1],
          setup.players[2]
        ).forEach((peace) => peace.expire(setup.players[1])),
      // The enemy's army gone.
      (setup) =>
        setup.dependencies.unitRegistry.getByPlayer(setup.players[2]).splice(0),
    ];

    lapse.forEach((change, index): void => {
      const setup = war(5),
        [caller, person] = setup.players;

      callToWar(setup.dependencies, caller);
      change(setup);

      expect(callDue(setup.dependencies, caller, person), `lapse ${index}`)
        .false;
    });
  });

  it('is still made the turn after the check', async (): Promise<void> => {
    const setup = war(5),
      [caller] = setup.players;

    callToWar(setup.dependencies, caller);
    setup.dependencies.turn.set(setup.dependencies.turn.value() + 1);

    const { log } = await audience(setup, true, true);

    expect(log).include('JoinWarWithGift');
  });

  it('is answered in the audience it waits for: peace with the caller, the enemy at war with a grudge, the gold paid', async (): Promise<void> => {
    const setup = war(5),
      [caller, person, foe] = setup.players,
      clock = lastMet(setup.dependencies, caller, person);

    callToWar(setup.dependencies, caller);

    const { log, negotiation } = await audience(setup, true, true);

    expect(log).eql([
      'Initiate',
      'Accept',
      'JoinWarWithGift',
      'Accept',
      'Terminate',
    ]);
    expect(warCallIn(setup.dependencies, negotiation)!.negotiation()).equal(
      negotiation
    );
    expect(pendingCalls(setup.dependencies, caller)).eql([]);
    expect(
      activeDeclarations(setup.dependencies, Peace, caller, person)
    ).length(1);
    expect(activeDeclarations(setup.dependencies, Peace, person, foe)).eql([]);
    expect(hasVendetta(foe, person, setup.interactionRegistry)).true;
    expect(setup.gold.get(caller)).equal(200);
    expect(setup.gold.get(person)).equal(160);
    // The call is held apart from the meetings: it doesn't set the clock.
    expect(lastMet(setup.dependencies, caller, person)).equal(clock);
  });

  it('pays what the caller has, and no more', async (): Promise<void> => {
    const setup = war(5, { gold: 30 }),
      [caller, person] = setup.players;

    callToWar(setup.dependencies, caller);
    await audience(setup, true, true);

    expect(setup.gold.get(caller)).equal(0);
    expect(setup.gold.get(person)).equal(60);
  });

  it('sets the clock 16 turns on for a crusade accepted', async (): Promise<void> => {
    const setup = war(4),
      [caller, person] = setup.players;

    callToWar(setup.dependencies, caller);

    const { log, negotiation } = await audience(setup, true, true);

    expect(log).eql(['Initiate', 'Accept', 'JoinWar', 'Accept', 'Terminate']);
    // A negotiation takes its turn from the game's.
    expect(lastMet(setup.dependencies, caller, person)).equal(
      negotiation.when() + 16
    );
  });

  it('changes nothing refused', async (): Promise<void> => {
    const setup = war(5),
      [caller, person, foe] = setup.players;

    callToWar(setup.dependencies, caller);

    const { log } = await audience(setup, true, false);

    expect(log).eql([
      'Initiate',
      'Accept',
      'JoinWarWithGift',
      'Decline',
      'Terminate',
    ]);
    expect(activeDeclarations(setup.dependencies, Peace, person, foe)).length(
      1
    );
    expect(activeDeclarations(setup.dependencies, Peace, caller, person)).eql(
      []
    );
    expect(setup.gold.get(caller)).equal(350);
    expect(
      setup.interactionRegistry
        .entries()
        .some((entry) => entry instanceof Vendetta)
    ).false;
  });

  it('ends without a word when the emissary is turned away', async (): Promise<void> => {
    const setup = war(5),
      [caller] = setup.players;

    callToWar(setup.dependencies, caller);

    const { log, negotiation } = await audience(setup, false, true);

    expect(log).eql(['Initiate', 'Decline', 'Terminate']);
    // Taken up all the same, so it doesn't wait for another audience.
    expect(warCallIn(setup.dependencies, negotiation)).not.equal(null);
    expect(pendingCalls(setup.dependencies, caller)).eql([]);
  });
});

describe('who has fought whom', (): void => {
  it('is marked both ways by a battle, and cleared both ways by a peace', (): void => {
    const setup = war(5, { fight: false }),
      [caller, , foe] = setup.players,
      unitOf = (player: Player) => ({ player: () => player } as Unit);

    setup.ruleRegistry.process(
      Defeated,
      unitOf(foe),
      unitOf(caller),
      null as any
    );

    expect(fought(setup.dependencies, caller, foe)).true;
    expect(fought(setup.dependencies, foe, caller)).true;

    new Peace(caller, foe, new Never(), setup.ruleRegistry);

    expect(fought(setup.dependencies, caller, foe)).false;
    expect(fought(setup.dependencies, foe, caller)).false;
  });
});
