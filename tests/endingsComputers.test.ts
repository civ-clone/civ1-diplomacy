import {
  Alphabet,
  Bronze,
  Side,
  WEST,
  Wheel,
  Writing,
  keepTheTurn,
  talksGame,
} from './lib/talks';
import { Republic } from '@civ-clone/civ1-government/Governments';
import { expect } from 'chai';

// How two computer players' meeting ends: they don't parley, so every step, and all that is different afterwards.
describe('how two computer players’ meeting ends', (): void => {
  keepTheTurn();

  // Both on the same land with a city each: with `attack` 1 neither can take the other on, and with 40 the first can.
  const pair = (
    attack: number,
    first: Partial<Side> = {},
    second: Partial<Side> = {}
  ): Side[] => [
    {
      name: 'Computer',
      gold: 30,
      cities: [[WEST, 1]],
      units: [[WEST, 3, attack, 5]],
      ...first,
    },
    {
      name: 'Rival',
      gold: 40,
      cities: [[WEST + 1, 4]],
      units: [[WEST + 6, 10, 1, 5]],
      ...second,
    },
  ];

  it('in peace, each learning the other’s latest advance it lacks, before the peace is made', async (): Promise<void> => {
    expect(
      await (
        await talksGame(
          pair(
            1,
            { advances: [Bronze, Wheel] },
            { advances: [Alphabet, Writing] }
          )
        )
      ).talk()
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Rival, for ever'],
        "Computer's advances": ['+ Writing'],
        "Rival's advances": ['+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.peace"',
        'Rival: Acknowledge "computer.peace"',
        '> Computer learns Writing',
        '> Rival learns Wheel',
        '> Peace Computer and Rival',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('in peace, with no advance given when only one has one to give', async (): Promise<void> => {
    expect(await (await talksGame(pair(1, { advances: [Bronze] }))).talk()).eql(
      {
        changes: { relations: ['+ Peace Computer and Rival, for ever'] },
        log: [
          'Computer: Initiate',
          'Rival: Accept Initiate [Accept, Decline]',
          'Computer: "computer.peace"',
          'Rival: Acknowledge "computer.peace"',
          '> Peace Computer and Rival',
          'Computer: Terminate',
        ],
        meetAgainIn: 3,
      }
    );
    expect(
      (
        await (
          await talksGame(
            pair(1, { advances: [Bronze] }, { advances: [Bronze, Wheel] })
          )
        ).talk()
      ).changes
    ).eql({ relations: ['+ Peace Computer and Rival, for ever'] });
  });

  it('in the peace they have, still swapping advances', async (): Promise<void> => {
    const game = await talksGame(
      pair(1, { advances: [Bronze, Wheel] }, { advances: [Alphabet] })
    );

    game.peace('Rival', 'Computer');

    expect(await game.talk()).eql({
      changes: {
        "Computer's advances": ['+ Alphabet'],
        "Rival's advances": ['+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.peace"',
        'Rival: Acknowledge "computer.peace"',
        '> Computer learns Alphabet',
        '> Rival learns Wheel',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('in peace, with what they fought forgotten and the war left beside it', async (): Promise<void> => {
    const game = await talksGame(pair(1));

    game.war('Computer', 'Rival');
    game.fight('Computer', 'Rival');

    expect(await game.talk()).eql({
      changes: {
        relations: [
          '- FoughtRecord Computer to Rival',
          '- FoughtRecord Rival to Computer',
          '+ Peace Computer and Rival, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.peace"',
        'Rival: Acknowledge "computer.peace"',
        '> Peace Computer and Rival',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('in peace on Chieftain, with no unit withdrawn', async (): Promise<void> => {
    expect(
      (await (await talksGame(pair(1), { chieftain: true })).talk()).changes
    ).eql({ relations: ['+ Peace Computer and Rival, for ever'] });
  });

  it('in war, at first contact', async (): Promise<void> => {
    expect(
      await (
        await talksGame(
          pair(40, { advances: [Bronze] }, { advances: [Alphabet] })
        )
      ).talk()
    ).eql({
      changes: { relations: ['+ War Computer to Rival, for ever'] },
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.war"',
        'Rival: Acknowledge "computer.war"',
        '> War Computer to Rival',
        '> Computer declares war on Rival (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('in war, the peace between them ended and what they fought remembered', async (): Promise<void> => {
    const game = await talksGame(pair(40));

    game.met('Computer', 'Rival', 80);
    game.peace('Computer', 'Rival');
    game.fight('Computer', 'Rival');

    expect(await game.talk()).eql({
      changes: {
        relations: [
          '- Peace Computer and Rival, for ever',
          '+ War Computer to Rival, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.war"',
        'Rival: Acknowledge "computer.war"',
        '> diplomacy:declaration-expired: Peace of Computer and Rival: Computer',
        '> player:declaration-expired: Computer: Peace of Computer and Rival: Computer',
        '> player:declaration-expired: Rival: Peace of Computer and Rival: Computer',
        '> War Computer to Rival',
        '> Computer declares war on Rival (treaty level 3)',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('in war declared by the one that came to talk, though the other wanted it', async (): Promise<void> => {
    expect(
      await (
        await talksGame(pair(40))
      ).talk({}, { between: ['Rival', 'Computer'] })
    ).eql({
      changes: { relations: ['+ War Rival to Computer, for ever'] },
      log: [
        'Rival: Initiate',
        'Computer: Accept Initiate [Accept, Decline]',
        'Rival: "computer.war"',
        'Computer: Acknowledge "computer.war"',
        '> War Rival to Computer',
        '> Rival declares war on Computer (treaty level 1)',
        'Rival: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('in peace, where the one that wants war is a Republic, which stays one', async (): Promise<void> => {
    expect(
      (await (await talksGame(pair(40, { government: Republic }))).talk())
        .changes
    ).eql({ relations: ['+ Peace Computer and Rival, for ever'] });
  });

  it('with nothing done, where one wants war and they have met with no peace to break', async (): Promise<void> => {
    const game = await talksGame(pair(40));

    game.met('Computer', 'Rival', 80);

    expect(await game.talk()).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.nothing"',
        'Rival: Acknowledge "computer.nothing"',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });

  it('with nothing done, and not to meet for 40 turns at least, where either holds a Vendetta', async (): Promise<void> => {
    const held = await talksGame(
        pair(1, { advances: [Bronze] }, { advances: [Alphabet] })
      ),
      faced = await talksGame(
        pair(1, { advances: [Bronze] }, { advances: [Alphabet] })
      );

    held.vendetta('Computer', 'Rival');
    faced.vendetta('Rival', 'Computer');

    expect(await held.talk()).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.nothing"',
        'Rival: Acknowledge "computer.nothing"',
        'Computer: Terminate',
      ],
      meetAgainIn: null,
    });
    expect(await faced.talk()).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.nothing"',
        'Rival: Acknowledge "computer.nothing"',
        'Computer: Terminate',
      ],
      meetAgainIn: null,
    });
  });

  it('with nothing done, where the emissary is turned away', async (): Promise<void> => {
    expect(await (await talksGame(pair(40))).talk({ Initiate: 'Decline' })).eql(
      {
        changes: {},
        log: [
          'Computer: Initiate',
          'Rival: Decline Initiate [Accept, Decline]',
          'Computer: Terminate',
        ],
        meetAgainIn: 3,
      }
    );
  });

  it('with no sham peace kept, where one at peace is hostile but the weaker', async (): Promise<void> => {
    const game = await talksGame(
      pair(
        20,
        {
          cities: [
            [WEST, 1],
            [WEST, 3],
          ],
        },
        { gold: 500, units: [[WEST + 6, 10, 4, 40]] }
      )
    );

    game.peace('Computer', 'Rival');

    expect(await game.talk()).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Rival: Accept Initiate [Accept, Decline]',
        'Computer: "computer.peace"',
        'Rival: Acknowledge "computer.peace"',
        'Computer: Terminate',
      ],
      meetAgainIn: 3,
    });
  });
});
