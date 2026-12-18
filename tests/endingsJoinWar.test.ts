import { EAST, MIDDLE, Side, WEST, keepTheTurn, talksGame } from './lib/talks';
import { expect } from 'chai';

// How a leader's call to a person to join its war ends (civ-clone/web-renderer#1788): every step, and all that is
//  different afterwards.
describe('how a call to join a war ends', (): void => {
  keepTheTurn();

  // The caller, whose enemy is `enemy` strong in attack to its 1: above twice as strong as the caller in all, with 4,
  //  it offers gold. It has fought its enemy, which the person is at peace with, and it has just asked the person for
  //  an audience.
  const called = async ({
    enemy = 4,
    gold = 350,
    chieftain = false,
    before = () => {},
  }: {
    enemy?: number;
    gold?: number;
    chieftain?: boolean;
    before?: (game: Awaited<ReturnType<typeof talksGame>>) => void;
  } = {}) => {
    const sides: Side[] = [
        {
          name: 'Computer',
          gold,
          units: [[MIDDLE, 14, 1, 1]],
        },
        {
          name: 'Person',
          person: true,
          gold: 10,
          cities: [[MIDDLE, 15]],
          units: [[MIDDLE, 18, 1, 1]],
        },
        { name: 'Enemy', gold: 70, units: [[EAST, 10, enemy, 1]] },
        // No part in it.
        { name: 'Bystander', gold: 5, units: [[WEST, 1, 1, 1]] },
      ],
      game = await talksGame(sides, { chieftain, on: 96 });

    game.met('Computer', 'Person', 95);
    game.peace('Person', 'Enemy');
    game.peace('Person', 'Bystander');
    game.fight('Computer', 'Enemy');
    before(game);
    game.untilAudienceDue('Computer');

    return game;
  };

  it('with gold, accepted: peace with the caller, the peace with its enemy over, a Vendetta, and the gold paid', async (): Promise<void> => {
    expect(await (await called()).talk({ JoinWarWithGift: 'Accept' })).eql({
      changes: {
        relations: [
          '- Peace Enemy and Person, for ever',
          '- WarCall Computer to Person against Enemy, 150 gold, waiting',
          '+ Peace Computer and Person, for ever',
          '+ Vendetta Enemy to Person, for ever',
          '+ WarCall Computer to Person against Enemy, 150 gold, made',
        ],
        "Computer's gold": [350, 200],
        "Person's gold": [10, 160],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: JoinWarWithGift against Enemy: 150 gold',
        'Person: Accept JoinWarWithGift [Decline, Accept]',
        "> Computer's gold: 350 to 200",
        "> Person's gold: 10 to 160",
        '> Peace Computer and Person',
        '> diplomacy:declaration-expired: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Person: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Enemy: Peace of Enemy and Person: Person',
        '> Vendetta Enemy to Person',
        'Computer: Terminate',
      ],
      meetAgainIn: 0,
    });
  });

  it('with gold, accepted from a caller with less than it offered: it pays what it has, and the person gets it all', async (): Promise<void> => {
    expect(
      (await (await called({ gold: 30 })).talk({ JoinWarWithGift: 'Accept' }))
        .changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '- WarCall Computer to Person against Enemy, 50 gold, waiting',
        '+ Peace Computer and Person, for ever',
        '+ Vendetta Enemy to Person, for ever',
        '+ WarCall Computer to Person against Enemy, 50 gold, made',
      ],
      "Computer's gold": [30, 0],
      "Person's gold": [10, 60],
    });
  });

  it('with gold, accepted from a caller in debt: it pays nothing, and the person gets it all', async (): Promise<void> => {
    expect(
      (await (await called({ gold: -10 })).talk({ JoinWarWithGift: 'Accept' }))
        .changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '- WarCall Computer to Person against Enemy, 50 gold, waiting',
        '+ Peace Computer and Person, for ever',
        '+ Vendetta Enemy to Person, for ever',
        '+ WarCall Computer to Person against Enemy, 50 gold, made',
      ],
      "Person's gold": [10, 60],
    });
  });

  it('with gold, declined: nothing changes but the call being made', async (): Promise<void> => {
    expect(await (await called()).talk({ JoinWarWithGift: 'Decline' })).eql({
      changes: {
        relations: [
          '- WarCall Computer to Person against Enemy, 150 gold, waiting',
          '+ WarCall Computer to Person against Enemy, 150 gold, made',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: JoinWarWithGift against Enemy: 150 gold',
        'Person: Decline JoinWarWithGift [Decline, Accept]',
        'Computer: Terminate',
      ],
      meetAgainIn: 0,
    });
  });

  it('with no gold, accepted: the same, with no gold paid', async (): Promise<void> => {
    expect(await (await called({ enemy: 3 })).talk({ JoinWar: 'Accept' })).eql({
      changes: {
        relations: [
          '- Peace Enemy and Person, for ever',
          '- WarCall Computer to Person against Enemy, 0 gold, waiting',
          '+ Peace Computer and Person, for ever',
          '+ Vendetta Enemy to Person, for ever',
          '+ WarCall Computer to Person against Enemy, 0 gold, made',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: JoinWar against Enemy',
        'Person: Accept JoinWar [Decline, Accept]',
        '> Peace Computer and Person',
        '> diplomacy:declaration-expired: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Person: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Enemy: Peace of Enemy and Person: Person',
        '> Vendetta Enemy to Person',
        'Computer: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('with no gold, declined: nothing changes but the call being made', async (): Promise<void> => {
    expect(await (await called({ enemy: 3 })).talk({ JoinWar: 'Decline' })).eql(
      {
        changes: {
          relations: [
            '- WarCall Computer to Person against Enemy, 0 gold, waiting',
            '+ WarCall Computer to Person against Enemy, 0 gold, made',
          ],
        },
        log: [
          'Computer: Initiate',
          'Person: Accept Initiate [Accept, Decline]',
          'Computer: JoinWar against Enemy',
          'Person: Decline JoinWar [Decline, Accept]',
          'Computer: Terminate',
        ],
        meetAgainIn: 0,
      }
    );
  });

  it('with the emissary turned away: nothing changes, and the call isn’t made again', async (): Promise<void> => {
    expect(await (await called()).talk({ Initiate: 'Decline' })).eql({
      changes: {
        relations: [
          '- WarCall Computer to Person against Enemy, 150 gold, waiting',
          '+ WarCall Computer to Person against Enemy, 150 gold, made',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Decline Initiate [Accept, Decline]',
        'Computer: Terminate',
      ],
      meetAgainIn: 0,
    });
  });

  it('accepted with no peace with the enemy left to end: the rest happens all the same', async (): Promise<void> => {
    const game = await called();

    expect(
      await game.talk(
        { JoinWarWithGift: 'Accept' },
        {
          once: {
            JoinWarWithGift: (): void => game.endPeace('Person', 'Enemy'),
          },
        }
      )
    ).eql({
      changes: {
        relations: [
          '- Peace Enemy and Person, for ever',
          '- WarCall Computer to Person against Enemy, 150 gold, waiting',
          '+ Peace Computer and Person, for ever',
          '+ Vendetta Enemy to Person, for ever',
          '+ WarCall Computer to Person against Enemy, 150 gold, made',
        ],
        "Computer's gold": [350, 200],
        "Person's gold": [10, 160],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: JoinWarWithGift against Enemy: 150 gold',
        '> diplomacy:declaration-expired: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Person: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Enemy: Peace of Enemy and Person: Person',
        'Person: Accept JoinWarWithGift [Decline, Accept]',
        "> Computer's gold: 350 to 200",
        "> Person's gold: 10 to 160",
        '> Peace Computer and Person',
        '> Vendetta Enemy to Person',
        'Computer: Terminate',
      ],
      meetAgainIn: 0,
    });
  });

  it('accepted from a caller at peace with the person, against an enemy with a Vendetta already: no second of either', async (): Promise<void> => {
    expect(
      (
        await (
          await called({
            before: (game): void => {
              game.peace('Computer', 'Person');
              game.vendetta('Enemy', 'Person');
            },
          })
        ).talk({ JoinWarWithGift: 'Accept' })
      ).changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '- WarCall Computer to Person against Enemy, 150 gold, waiting',
        '+ WarCall Computer to Person against Enemy, 150 gold, made',
      ],
      "Computer's gold": [350, 200],
      "Person's gold": [10, 160],
    });
  });

  it('accepted, forgets what the caller and the person have fought since, and nothing the caller’s enemy fought', async (): Promise<void> => {
    const game = await called();

    game.peace('Computer', 'Person');

    expect(
      (
        await game.talk(
          { JoinWarWithGift: 'Accept' },
          {
            once: {
              JoinWarWithGift: (): void => game.fight('Person', 'Computer'),
            },
          }
        )
      ).changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '- WarCall Computer to Person against Enemy, 150 gold, waiting',
        '+ Vendetta Enemy to Person, for ever',
        '+ WarCall Computer to Person against Enemy, 150 gold, made',
      ],
      "Computer's gold": [350, 200],
      "Person's gold": [10, 160],
    });
  });

  it('declined, remembers what the caller and the person have fought', async (): Promise<void> => {
    const game = await called();

    expect(
      (
        await game.talk(
          { JoinWarWithGift: 'Decline' },
          {
            once: {
              JoinWarWithGift: (): void => game.fight('Person', 'Computer'),
            },
          }
        )
      ).changes
    ).eql({
      relations: [
        '- WarCall Computer to Person against Enemy, 150 gold, waiting',
        '+ FoughtRecord Computer to Person',
        '+ FoughtRecord Person to Computer',
        '+ WarCall Computer to Person against Enemy, 150 gold, made',
      ],
    });
  });

  it('accepted on Chieftain: the caller’s unit by the person’s city stays', async (): Promise<void> => {
    expect(
      (
        await (
          await called({ chieftain: true })
        ).talk({ JoinWarWithGift: 'Accept' })
      ).changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '- WarCall Computer to Person against Enemy, 150 gold, waiting',
        '+ Peace Computer and Person, for ever',
        '+ Vendetta Enemy to Person, for ever',
        '+ WarCall Computer to Person against Enemy, 150 gold, made',
      ],
      "Computer's gold": [350, 200],
      "Person's gold": [10, 160],
    });
  });
});
