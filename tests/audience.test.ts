import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import OpenedTalks from '@civ-clone/base-diplomacy/OpenedTalks';
import { MEETING_STEP_RULE } from '../RuleIds';
import { knownMeeting } from '../lib/meeting';
import {
  audienceAsked,
  audienceRecordOf,
  diplomatAudience,
} from '../lib/audience';
import DiplomatAudience from '../Records/DiplomatAudience';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Decline from '@civ-clone/core-diplomacy/Proposal/Decline';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import LeaderMet from '@civ-clone/base-unit-action-meet-with-leader/Rules/LeaderMet';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import Unit from '@civ-clone/core-unit/Unit';
import War from '@civ-clone/base-diplomacy-declaration-war/War';
import { expect } from 'chai';
import interaction from '../Rules/Negotiation/interaction';
import leaderMet from '../Rules/Unit/leader-met';
import { Bronze, Side, Wheel, position } from './lib/position';
import resolved from '../Rules/Proposal/resolved';
import step from '../Rules/Negotiation/step';
import { lastMet } from '../lib/clock';
import restartsClock from '../Rules/Negotiation/restarts-clock';

// A Diplomat's "Meet with King" (civ-clone/web-renderer#1746): the meeting that follows the request is an audience.

type Setup = ReturnType<typeof position>;

// A computer player afraid of the person (fear 2, so not hostile), with nothing to sweeten a peace with, and the two
//  at peace; `hostile`, one far the stronger instead.
const atPeace = (
  hostile = false,
  { peace = true, sides }: { peace?: boolean; sides?: Side[] } = {}
): Setup => {
  const setup = position(
      sides !== undefined
        ? sides
        : hostile
        ? [
            {
              cities: [1, 1],
              units: [{ on: 1, attack: 20, defence: 5 }],
            },
            {
              human: true,
              cities: [1],
              units: [{ on: 1, attack: 4, defence: 4 }],
            },
          ]
        : [
            { cities: [0, 0], units: [{ on: 0, attack: 1, defence: 2 }] },
            { human: true, units: [{ on: 0, attack: 4, defence: 1 }] },
          ]
    ),
    [computer, person] = setup.players;

  if (peace) {
    setup.interactionRegistry.register(
      new Peace(computer, person, new Never(), setup.ruleRegistry)
    );
  }
  // They have met before.
  setup.interactionRegistry.register(
    new Negotiation(computer, person, setup.ruleRegistry)
  );

  setup.ruleRegistry.register(
    ...step(setup.dependencies, () => 0.9),
    ...resolved(setup.dependencies, () => 0.9),
    ...interaction(setup.dependencies),
    ...leaderMet(setup.dependencies)
  );

  return setup;
};

// The person's Diplomat, or the computer player's, asks to meet the other's leader.
const ask = (setup: Setup, by: Player, host: Player): void => {
  setup.ruleRegistry.process(
    LeaderMet,
    { player: () => by } as unknown as Unit,
    host
  );
};

// The meeting, the computer player leading it: the person accepts the peace or refuses it, and otherwise takes the
//  first step on offer.
const meet = async (setup: Setup, accepts: boolean): Promise<string[]> => {
  const [computer, person] = setup.players,
    negotiation = new Negotiation(computer, person, setup.ruleRegistry),
    log: string[] = [];

  for (let i = 0; i < 40 && !negotiation.terminated(); i++) {
    const steps = negotiation.nextSteps(),
      mine = steps.filter((action: IAction) => action.by() === person),
      chosen =
        (mine.length === steps.length && mine.length > 1
          ? steps.find((action) =>
              (action as Resolution).proposal?.().constructor.name ===
              'Initiate'
                ? action instanceof Accept
                : action instanceof (accepts ? Accept : Decline)
            )
          : undefined) ?? steps[0];

    log.push(
      chosen instanceof Dialogue
        ? `${chosen.constructor.name}:${chosen.key()}`
        : chosen.constructor.name
    );

    negotiation.proceed(chosen);

    if (chosen instanceof Resolution) {
      await chosen.proposal().resolve(chosen);
    }
  }

  return log;
};

const active = (setup: Setup, Type: new (...args: any[]) => any) =>
  setup.interactionRegistry
    .getByPlayers(setup.players[0], setup.players[1])
    .filter(
      (interaction) =>
        interaction instanceof Type && (interaction as any).active()
    ).length;

describe('a Diplomat’s audience', (): void => {
  it('is the next meeting of the two after a person’s Diplomat asks, and no meeting after it', async (): Promise<void> => {
    const setup = atPeace(),
      [computer, person] = setup.players;

    ask(setup, person, computer);

    const first = new Negotiation(computer, person, setup.ruleRegistry),
      second = new Negotiation(computer, person, setup.ruleRegistry);

    expect(diplomatAudience(setup.dependencies, first)).true;
    expect(diplomatAudience(setup.dependencies, second)).false;
    expect(diplomatAudience(setup.dependencies, first)).true;
    // Recorded, so that it's saved (#1797).
    expect(audienceRecordOf(setup.dependencies, first)).not.null;
    expect(audienceRecordOf(setup.dependencies, second)).null;
  });

  it('leaves the meeting clock as it was, asked for and held as in a game (#1797)', (): void => {
    const setup = atPeace(),
      [computer, person] = setup.players;

    setup.ruleRegistry.register(...restartsClock(setup.dependencies));

    // Never met before: `atPeace` has them meet once.
    setup.interactionRegistry.unregister(
      ...setup.interactionRegistry
        .getByPlayers(computer, person)
        .filter((interaction) => interaction instanceof Negotiation)
    );

    ask(setup, person, computer);

    const held = new Negotiation(computer, person, setup.ruleRegistry);

    expect(diplomatAudience(setup.dependencies, held)).true;

    setup.interactionRegistry.register(held);

    // Their first meeting, so there's no clock to leave: the leader may hail the person at once, as in v474.05.
    expect(lastMet(setup.dependencies, computer, person)).null;
  });

  it('is known from its record, as in a game saved and loaded, with no request to take up (#1797)', (): void => {
    const setup = atPeace(),
      [computer, person] = setup.players,
      loaded = new Negotiation(computer, person, setup.ruleRegistry);

    setup.interactionRegistry.register(
      new DiplomatAudience(computer, person, loaded, setup.ruleRegistry)
    );

    expect(diplomatAudience(setup.dependencies, loaded)).true;
  });

  it('is not asked for by a computer player’s Diplomat, nor of a person', (): void => {
    const setup = position([{}, { human: true }, {}]),
      [computer, person, other] = setup.players;

    setup.ruleRegistry.register(...leaderMet(setup.dependencies));

    ask(setup, computer, person);
    ask(setup, computer, other);

    [
      [person, computer],
      [other, computer],
      [computer, person],
    ].forEach(
      ([host, asker]) =>
        expect(
          diplomatAudience(
            setup.dependencies,
            new Negotiation(host, asker, setup.ruleRegistry)
          )
        ).false
    );
  });

  it('is forgotten when the turn is over, and asked twice is still one', (): void => {
    let turn = 100;
    const setup = atPeace(),
      [computer, person] = setup.players,
      dependencies = {
        ...setup.dependencies,
        turn: { value: () => turn },
      } as typeof setup.dependencies;

    audienceAsked(dependencies, person, computer);
    turn = 101;

    expect(
      diplomatAudience(
        dependencies,
        new Negotiation(computer, person, setup.ruleRegistry)
      )
    ).false;

    audienceAsked(dependencies, person, computer);
    audienceAsked(dependencies, person, computer);

    expect(
      [1, 2].map(() =>
        diplomatAudience(
          dependencies,
          new Negotiation(computer, person, setup.ruleRegistry)
        )
      )
    ).eql([true, false]);
  });

  it('has a leader at peace offer the peace again: taken, the peace stands and the meeting goes on to the hand-over', async (): Promise<void> => {
    const setup = atPeace(),
      [computer, person] = setup.players;

    ask(setup, person, computer);

    expect((await meet(setup, true)).slice(2)).eql([
      'Dialogue:welcome.peace',
      'Acknowledge',
      'OfferPeace',
      'Accept',
      'Dialogue:accept-peace.neutral',
      'Acknowledge',
      'Dialogue:handover',
      'Terminate',
    ]);
    expect([active(setup, Peace), active(setup, War)]).eql([1, 0]);
  });

  it('ends the peace when the offer is refused with nothing to sweeten it', async (): Promise<void> => {
    const setup = atPeace(),
      [computer, person] = setup.players;

    ask(setup, person, computer);

    expect((await meet(setup, false)).slice(4)).eql([
      'OfferPeace',
      'Decline',
      'Dialogue:declare-war.mobilize',
      'Acknowledge',
      'Terminate',
    ]);
    expect([active(setup, Peace), active(setup, War)]).eql([0, 1]);
  });

  // A leader this much the stronger, at peace, is provoked to war at a border too (its tribute is above v474.05's 50).
  it('has a hostile leader at peace declare war on the Diplomat’s owner', async (): Promise<void> => {
    const setup = atPeace(true),
      [computer, person] = setup.players;

    ask(setup, person, computer);

    const log = await meet(setup, false);

    expect(log[log.length - 3]).match(/^Dialogue:declare-war\./);
    expect([active(setup, Peace), active(setup, War)]).eql([0, 1]);
  });

  // With no peace to provoke it out of and nothing to demand, it only says farewell at a border.
  it('has a hostile leader throw the Diplomat out, where at a border it only says farewell', async (): Promise<void> => {
    const border = atPeace(true, { peace: false }),
      audience = atPeace(true, { peace: false });

    ask(audience, audience.players[1], audience.players[0]);

    expect((await meet(border, false)).slice(-3)).eql([
      'Dialogue:farewell.hostile',
      'Acknowledge',
      'Terminate',
    ]);
    expect((await meet(audience, false)).slice(-3)).eql([
      'Dialogue:declare-war.envoy',
      'Acknowledge',
      'Terminate',
    ]);
  });

  it('keeps the one peace when a sweetened offer is taken, and hands the gift over', async (): Promise<void> => {
    // Afraid (fear 6), with an advance and gold to give.
    const setup = atPeace(false, {
        sides: [
          {
            gold: 200,
            advances: [Bronze],
            cities: [0, 0],
            units: [{ on: 0, attack: 1, defence: 2 }],
          },
          {
            human: true,
            advances: [Wheel],
            units: [{ on: 0, attack: 9, defence: 1 }],
          },
        ],
      }),
      [computer, person] = setup.players;

    ask(setup, person, computer);

    // Refuses the peace, then takes the first gift.
    let refused = false;
    const negotiation = new Negotiation(computer, person, setup.ruleRegistry),
      log: string[] = [];

    for (let i = 0; i < 40 && !negotiation.terminated(); i++) {
      const steps = negotiation.nextSteps(),
        offer = (steps[0] as Resolution).proposal?.().constructor.name,
        chosen =
          offer === 'OfferPeace' && !refused
            ? steps.find((action) => action instanceof Decline)!
            : steps.find((action) => action instanceof Accept) ?? steps[0];

      refused = refused || chosen instanceof Decline;
      log.push(chosen.constructor.name);
      negotiation.proceed(chosen);

      if (chosen instanceof Resolution) {
        await chosen.proposal().resolve(chosen);
      }
    }

    expect(log.filter((entry) => /Peace/.test(entry))).eql([
      'OfferPeace',
      'OfferPeaceWithGift',
    ]);
    expect([active(setup, Peace), active(setup, War)]).eql([1, 0]);
    expect(setup.advances.get(person)).include(Bronze);
  });

  it('has a Republic’s Senate sign the peace it refuses', async (): Promise<void> => {
    const setup = atPeace(false, {
        sides: [
          { cities: [0, 0], units: [{ on: 0, attack: 1, defence: 2 }] },
          {
            human: true,
            republic: true,
            units: [{ on: 0, attack: 4, defence: 1 }],
          },
        ],
      }),
      [computer, person] = setup.players;

    ask(setup, person, computer);

    expect((await meet(setup, false)).slice(4, 7)).eql([
      'OfferPeace',
      'Decline',
      'Dialogue:overruled',
    ]);
    expect([active(setup, Peace), active(setup, War)]).eql([1, 0]);
  });

  it('is held as any meeting at peace without the request: the hand-over, and no offer', async (): Promise<void> => {
    const setup = atPeace();

    expect((await meet(setup, false)).slice(2)).eql([
      'Dialogue:welcome.peace',
      'Acknowledge',
      'Dialogue:handover',
      'Terminate',
    ]);
    expect([active(setup, Peace), active(setup, War)]).eql([1, 0]);
  });

  it('isn’t talks the person opens themselves, which the meeting has no steps for and which leave everything as it was', (): void => {
    const setup = atPeace(true),
      [computer, person] = setup.players,
      { dependencies, ruleRegistry } = setup;

    ask(setup, person, computer);

    const opened = new OpenedTalks(person, computer, ruleRegistry);

    // All there is with no steps, which `core-diplomacy` offers itself.
    const steps = (): string[] =>
      opened.nextSteps().map((action) => action.constructor.name);

    expect(steps()).eql(['Terminate']);
    opened.proceed(new Initiate(person, opened, ruleRegistry));
    expect(steps()).eql(['Terminate']);
    expect(knownMeeting(opened)).equal(null);

    // The Diplomat's audience is still to come.
    expect(
      diplomatAudience(
        dependencies,
        new Negotiation(computer, person, ruleRegistry)
      )
    ).true;
  });

  it('is like any meeting the person’s units start while the game plays for them, which goes as one the leader holds', (): void => {
    const setup = atPeace(),
      [computer, person] = setup.players,
      { ruleRegistry } = setup,
      said = (first: Player, second: Player): string[] => {
        const negotiation = new Negotiation(first, second, ruleRegistry),
          log: string[] = [];

        for (let i = 0; i < 40 && !negotiation.terminated(); i++) {
          const [next] = negotiation.nextSteps();

          log.push(next.constructor.name);
          negotiation.proceed(next);
        }

        return log;
      };

    expect(said(person, computer)).length.greaterThan(2);
  });

  it('names its steps, so that an add-on can find them', (): void => {
    const setup = atPeace(),
      ids = step(setup.dependencies, () => 0.9).map((rule) => rule.id());

    expect(ids).length.greaterThan(20);
    expect(ids).eql(ids.map((_, index) => `${MEETING_STEP_RULE}/${index}`));
  });
});
