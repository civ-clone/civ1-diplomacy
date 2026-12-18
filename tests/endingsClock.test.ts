import {
  Answers,
  MIDDLE,
  EAST,
  afraid,
  keepTheTurn,
  talksGame,
} from './lib/talks';
import { Republic } from '@civ-clone/civ1-government/Governments';
import { expect } from 'chai';

// When a computer player and a person may next meet, and the person next demand tribute, after each way their talks can
//  end: the talks held, the rules registered, as a game has them.
describe('what the end of talks does to the next', (): void => {
  keepTheTurn();

  type Talks = Awaited<ReturnType<typeof talksGame>>;

  // Whether the person is offered a demand for tribute at the hand-over of a meeting held on turn `on`.
  const mayDemandOn = async (game: Talks, on: number): Promise<boolean> => {
      game.turn.set(on);

      return (await game.talk({ handover: 'Terminate' })).log.some((line) =>
        line.endsWith('[Terminate, DemandTribute]')
      );
    },
    // A computer player afraid of the person, with gold enough to pay, and the talks held on turn 100.
    after = async (
      answers: Answers,
      {
        audience = false,
        gold = 2000,
        peace = true,
        republic = false,
      }: {
        audience?: boolean;
        gold?: number;
        peace?: boolean;
        republic?: boolean;
      } = {}
    ): Promise<Talks> => {
      const game = await talksGame(
        afraid({
          attack: 4,
          computer: { gold },
          person: republic ? { government: Republic } : {},
        })
      );

      // Sixteen turns before, so after an audience that leaves the clock alone they may meet at once.
      game.met('Computer', 'Person', 84);

      if (peace) {
        game.peace('Computer', 'Person');
      }

      if (audience) {
        game.askToMeet('Person', 'Computer');
      }

      await game.talk(answers);

      return game;
    },
    // The first turn the two may meet on, and the first on which the person may demand tribute, each told from the
    //  turn before.
    next = async (held: () => Promise<Talks>): Promise<[number, number]> => {
      const game = await held(),
        meet = game.turn.value() + game.meetAgainIn('Computer', 'Person')!;

      for (let on = game.turn.value(); on < 160; on++) {
        if (await mayDemandOn(await held(), on)) {
          return [meet, on];
        }
      }

      throw new Error('No demand may be made by turn 160.');
    };

  (
    [
      [
        'a meeting at peace with nothing asked',
        116,
        { handover: 'Terminate' },
        {},
      ],
      ['tribute paid to the person', 116, { handover: 'DemandTribute' }, {}],
      [
        'tribute refused the person',
        116,
        { handover: 'DemandTribute' },
        { gold: 49 },
      ],
      [
        'a peace accepted',
        132,
        { OfferPeace: 'Accept', handover: 'Terminate' },
        { peace: false },
      ],
      [
        'a peace accepted, and then tribute paid to the person',
        116,
        { OfferPeace: 'Accept', handover: 'DemandTribute' },
        { peace: false },
      ],
      [
        'a Diplomat’s audience turned away',
        100,
        { Initiate: 'Decline' },
        { audience: true },
      ],
      [
        'a peace accepted again in a Diplomat’s audience',
        132,
        { OfferPeace: 'Accept', handover: 'Terminate' },
        { audience: true },
      ],
      [
        'a peace accepted again in a Diplomat’s audience, and then tribute paid',
        116,
        { OfferPeace: 'Accept', handover: 'DemandTribute' },
        { audience: true },
      ],
      ['an emissary turned away', 116, { Initiate: 'Decline' }, {}],
    ] as [string, number, Answers, Parameters<typeof after>[1]][]
  ).forEach(([ending, on, answers, options]): void => {
    it(`after ${ending} on turn 100, the two may meet, and the person demand tribute, from turn ${on}`, async (): Promise<void> => {
      expect(await next(() => after(answers, options))).eql([on, on]);
    });
  });

  it('after a peace signed by a Senate, the two may meet 32 turns on, where a Republic may demand nothing', async (): Promise<void> => {
    const game = await after(
      { OfferPeace: 'Decline' },
      { peace: false, republic: true }
    );

    expect(game.meetAgainIn('Computer', 'Person')).equal(32);
    expect(await mayDemandOn(game, 132)).false;
  });

  it('after a war declared, the two may meet 16 turns on, or at once where a Diplomat asked for the talks', async (): Promise<void> => {
    const declared = (audience: boolean): Promise<Talks> =>
      after({ OfferPeace: 'Decline' }, { audience, gold: 0, peace: audience });

    expect((await declared(false)).meetAgainIn('Computer', 'Person')).eql(16);
    expect((await declared(true)).meetAgainIn('Computer', 'Person')).eql(0);
  });

  it('before the two have met, the person may demand nothing until turn 16', async (): Promise<void> => {
    const firstMeeting = async (on: number): Promise<boolean> => {
      const game = await talksGame(afraid({ attack: 4 }));

      game.peace('Computer', 'Person');

      return mayDemandOn(game, on);
    };

    expect([await firstMeeting(15), await firstMeeting(16)]).eql([false, true]);
  });

  // The caller is a computer player the person is at peace with, and that fears the person.
  (
    [
      [
        'a call to war with gold accepted',
        124,
        4,
        { JoinWarWithGift: 'Accept' },
      ],
      [
        'a call to war with gold declined',
        124,
        4,
        { JoinWarWithGift: 'Decline' },
      ],
      ['a call to war with no gold accepted', 156, 2, { JoinWar: 'Accept' }],
      ['a call to war with no gold declined', 124, 2, { JoinWar: 'Decline' }],
    ] as [string, number, number, Answers][]
  ).forEach(([ending, on, enemy, answers]): void => {
    it(`after ${ending} on turn 124, the two may meet, and the person demand tribute, from turn ${on}`, async (): Promise<void> => {
      expect(
        await next(async () => {
          const game = await talksGame(
            [
              ...afraid({ attack: 4, computer: { gold: 2000 } }),
              { name: 'Enemy', units: [[EAST, 10, enemy * 2, 0]] },
            ],
            { on: 96 }
          );

          game.met('Computer', 'Person', 95);
          game.peace('Computer', 'Person');
          game.peace('Person', 'Enemy');
          game.fight('Computer', 'Enemy');
          game.untilAudienceDue('Computer');
          await game.talk(answers);

          return game;
        })
      ).eql([on, on]);
    });
  });
});
