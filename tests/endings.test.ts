import {
  Alphabet,
  Bronze,
  EAST,
  Side,
  WEST,
  Wheel,
  Writing,
  afraid,
  hostile,
  keepTheTurn,
  talksGame,
} from './lib/talks';
import Created from '@civ-clone/core-diplomacy/Rules/Interaction/Created';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { IInteraction } from '@civ-clone/core-diplomacy/Interaction';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import { Republic } from '@civ-clone/civ1-government/Governments';
import { expect } from 'chai';

// How a computer player's proposals to a person, and the person's to it, end: every step, and all that is different
//  afterwards (web-renderer `docs/diplomacy-deals.md`).

describe('how an exchange of knowledge ends', (): void => {
  keepTheTurn();

  const scholars = (): Side[] => [
    { name: 'Computer', advances: [Bronze, Wheel], cities: [[WEST, 1]] },
    {
      name: 'Person',
      person: true,
      advances: [Alphabet, Writing],
      cities: [[WEST, 8]],
    },
  ];

  it('accepted, the person picks first and the computer player second, and both learn what they picked', async (): Promise<void> => {
    const game = await talksGame(scholars());

    game.picks.set('Person', Wheel);
    game.picks.set('Computer', Writing);

    const outcome = await game.talk({
      ExchangeKnowledge: ['Accept', 'Decline'],
      DemandTribute: 'Decline',
      OfferPeace: 'Accept',
      handover: 'Terminate',
    });

    expect(outcome).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's advances": ['+ Writing'],
        "Person's advances": ['+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: ExchangeKnowledge: Bronze, Wheel',
        'Person: Accept ExchangeKnowledge [Decline, Accept]',
        '> Person picks Wheel of Bronze, Wheel (diplomacy.exchange-knowledge)',
        '> Computer picks Writing of Alphabet, Writing (diplomacy.exchange-knowledge)',
        '> Person learns Wheel',
        '> Computer learns Writing',
        'Computer: "exchange-knowledge.taken" (Writing)',
        'Person: Acknowledge "exchange-knowledge.taken"',
        'Computer: ExchangeKnowledge: Bronze',
        'Person: Decline ExchangeKnowledge [Decline, Accept]',
        'Computer: DemandTribute: Alphabet',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted twice, offers what is left the second time', async (): Promise<void> => {
    const game = await talksGame(scholars()),
      outcome = await game.talk({
        ExchangeKnowledge: 'Accept',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      });

    expect(outcome).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's advances": ['+ Alphabet', '+ Writing'],
        "Person's advances": ['+ Bronze', '+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: ExchangeKnowledge: Bronze, Wheel',
        'Person: Accept ExchangeKnowledge [Decline, Accept]',
        '> Person picks Bronze of Bronze, Wheel (diplomacy.exchange-knowledge)',
        '> Computer picks Alphabet of Alphabet, Writing (diplomacy.exchange-knowledge)',
        '> Person learns Bronze',
        '> Computer learns Alphabet',
        'Computer: "exchange-knowledge.taken" (Alphabet)',
        'Person: Acknowledge "exchange-knowledge.taken"',
        'Computer: ExchangeKnowledge: Wheel',
        'Person: Accept ExchangeKnowledge [Decline, Accept]',
        '> Person picks Wheel of Wheel (diplomacy.exchange-knowledge)',
        '> Computer picks Writing of Writing (diplomacy.exchange-knowledge)',
        '> Person learns Wheel',
        '> Computer learns Writing',
        'Computer: "exchange-knowledge.taken" (Writing)',
        'Person: Acknowledge "exchange-knowledge.taken"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('declined, nothing is picked or learnt, and it asks for an advance instead', async (): Promise<void> => {
    const game = await talksGame(scholars()),
      outcome = await game.talk({
        ExchangeKnowledge: 'Decline',
        DemandTribute: 'Decline',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      });

    expect(outcome).eql({
      changes: { relations: ['+ Peace Computer and Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: ExchangeKnowledge: Bronze, Wheel',
        'Person: Decline ExchangeKnowledge [Decline, Accept]',
        'Computer: DemandTribute: Writing',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted by a person it came hostile to, calms it: refused its tribute, it offers peace rather than declare war', async (): Promise<void> => {
    const game = await talksGame(
      hostile({
        computer: { advances: [Bronze] },
        person: { advances: [Alphabet] },
      })
    );

    expect(
      await game.talk({
        ExchangeKnowledge: 'Accept',
        DemandTribute: 'Decline',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's advances": ['+ Alphabet'],
        "Person's advances": ['+ Bronze'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: ExchangeKnowledge: Bronze',
        'Person: Accept ExchangeKnowledge [Decline, Accept]',
        '> Person picks Bronze of Bronze (diplomacy.exchange-knowledge)',
        '> Computer picks Alphabet of Alphabet (diplomacy.exchange-knowledge)',
        '> Person learns Bronze',
        '> Computer learns Alphabet',
        'Computer: "exchange-knowledge.taken" (Alphabet)',
        'Person: Acknowledge "exchange-knowledge.taken"',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });
});

describe('what knowledge given does to research', (): void => {
  keepTheTurn();

  it('stops the research of an advance as it’s learnt, and keeps the progress', async (): Promise<void> => {
    const game = await talksGame([
      {
        name: 'Computer',
        advances: [Bronze],
        cities: [[WEST, 1]],
        researching: [Alphabet, 30],
      },
      {
        name: 'Person',
        person: true,
        advances: [Alphabet],
        cities: [[WEST, 8]],
        researching: [Wheel, 40],
      },
    ]);

    expect(
      await game.talk({
        ExchangeKnowledge: 'Accept',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's advances": ['+ Alphabet'],
        "Computer's research": ['Alphabet', null],
        "Person's advances": ['+ Bronze'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: ExchangeKnowledge: Bronze',
        'Person: Accept ExchangeKnowledge [Decline, Accept]',
        '> Person picks Bronze of Bronze (diplomacy.exchange-knowledge)',
        '> Computer picks Alphabet of Alphabet (diplomacy.exchange-knowledge)',
        '> Person learns Bronze',
        '> Computer learns Alphabet',
        'Computer: "exchange-knowledge.taken" (Alphabet)',
        'Person: Acknowledge "exchange-knowledge.taken"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });
});

describe('how a call to cancel a treaty ends', (): void => {
  keepTheTurn();

  // The computer player has met its enemy and made no peace with it, and the person is at peace with it.
  const allied = async (coins: number[]) => {
    const game = await talksGame(
      [...hostile(), { name: 'Enemy', gold: 70, units: [[EAST, 10, 5, 5]] }],
      { coins }
    );

    game.met('Computer', 'Enemy', 90);
    game.peace('Person', 'Enemy');

    return game;
  };

  it('accepted, ends the peace with the enemy, who holds a Vendetta, and half the time waives the tribute', async (): Promise<void> => {
    expect(
      await (
        await allied([0.49])
      ).talk({
        CancelTreaty: 'Accept',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: {
        relations: [
          '- Peace Enemy and Person, for ever',
          '+ Peace Computer and Person, for ever',
          '+ Vendetta Enemy to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: CancelTreaty with Enemy',
        'Person: Accept CancelTreaty [Decline, Accept]',
        '> diplomacy:declaration-expired: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Person: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Enemy: Peace of Enemy and Person: Person',
        '> Vendetta Enemy to Person',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted, asks for the tribute all the same the other half', async (): Promise<void> => {
    expect(
      await (
        await allied([0.5])
      ).talk({
        CancelTreaty: 'Accept',
        DemandTribute: 'Decline',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: {
        relations: [
          '- Peace Enemy and Person, for ever',
          '+ Peace Computer and Person, for ever',
          '+ Vendetta Enemy to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: CancelTreaty with Enemy',
        'Person: Accept CancelTreaty [Decline, Accept]',
        '> diplomacy:declaration-expired: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Person: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Enemy: Peace of Enemy and Person: Person',
        '> Vendetta Enemy to Person',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted when the enemy already holds a Vendetta, adds no second', async (): Promise<void> => {
    const game = await allied([0.49]);

    game.vendetta('Enemy', 'Person');

    expect(
      (
        await game.talk({
          CancelTreaty: 'Accept',
          OfferPeace: 'Accept',
          handover: 'Terminate',
        })
      ).changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '+ Peace Computer and Person, for ever',
      ],
    });
  });

  it('accepted once the peace is over, still leaves the enemy a Vendetta', async (): Promise<void> => {
    const game = await allied([0.49]);

    expect(
      (
        await game.talk(
          {
            CancelTreaty: 'Accept',
            OfferPeace: 'Accept',
            handover: 'Terminate',
          },
          {
            once: {
              CancelTreaty: (): void => game.endPeace('Person', 'Enemy'),
            },
          }
        )
      ).changes
    ).eql({
      relations: [
        '- Peace Enemy and Person, for ever',
        '+ Peace Computer and Person, for ever',
        '+ Vendetta Enemy to Person, for ever',
      ],
    });
  });

  it('accepted by a person at peace with the caller, who then demands tribute of it: both peaces end', async (): Promise<void> => {
    const game = await allied([0.49]);

    game.peace('Computer', 'Person');

    expect(
      await game.talk({ CancelTreaty: 'Accept', handover: 'DemandTribute' })
    ).eql({
      changes: {
        relations: [
          '- Peace Computer and Person, for ever',
          '- Peace Enemy and Person, for ever',
          '+ Vendetta Enemy to Person, for ever',
          '+ War Computer to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: CancelTreaty with Enemy',
        'Person: Accept CancelTreaty [Decline, Accept]',
        '> diplomacy:declaration-expired: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Person: Peace of Enemy and Person: Person',
        '> player:declaration-expired: Enemy: Peace of Enemy and Person: Person',
        '> Vendetta Enemy to Person',
        'Computer: "handover"',
        'Person: DemandTribute: 0 gold [Terminate, DemandTribute]',
        'Computer: "declare-war.provoked"',
        'Person: Acknowledge "declare-war.provoked"',
        '> diplomacy:declaration-expired: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Person: Peace of Computer and Person: Computer',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 3)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('declined, leaves the treaty alone and the computer player as hostile as it came', async (): Promise<void> => {
    expect(
      await (
        await allied([])
      ).talk({ CancelTreaty: 'Decline', DemandTribute: 'Decline' })
    ).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: CancelTreaty with Enemy',
        'Person: Decline CancelTreaty [Decline, Accept]',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: "declare-war.rejected"',
        'Person: Acknowledge "declare-war.rejected"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });
});

describe('how a demand for tribute ends', (): void => {
  keepTheTurn();

  // Hostile but for two enemies stronger than it, which leave it wanting peace.
  const beset = async (coins: number[]) => {
    const game = await talksGame(
      [
        ...hostile(),
        { name: 'Enemy', units: [[EAST, 10, 20, 20]] },
        { name: 'Other enemy', units: [[EAST, 14, 20, 20]] },
      ],
      { coins }
    );

    game.met('Computer', 'Enemy', 90);
    game.met('Computer', 'Other enemy', 90);

    return game;
  };

  it('by one that wants peace for its stronger enemies, waived half the time: it offers peace', async (): Promise<void> => {
    expect(
      await (
        await beset([0.49])
      ).talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: { relations: ['+ Peace Computer and Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('by one that wants peace for its stronger enemies, refused the other half: it offers peace, not war', async (): Promise<void> => {
    expect(
      await (
        await beset([0.5])
      ).talk({
        DemandTribute: 'Decline',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: { relations: ['+ Peace Computer and Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('for gold, paid with no treaty: the gold changes hands, and the computer player offers peace', async (): Promise<void> => {
    expect(
      await (
        await talksGame(hostile())
      ).talk({
        DemandTribute: 'Accept',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's gold": [20, 120],
        "Person's gold": [500, 400],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Accept DemandTribute [Decline, Accept]',
        "> Person's gold: 500 to 400",
        "> Computer's gold: 20 to 120",
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('for gold, paid at peace: the peace stands', async (): Promise<void> => {
    const game = await talksGame(hostile());

    game.peace('Computer', 'Person');

    expect(
      await game.talk({ DemandTribute: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: { "Computer's gold": [20, 120], "Person's gold": [500, 400] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Accept DemandTribute [Decline, Accept]',
        "> Person's gold: 500 to 400",
        "> Computer's gold: 20 to 120",
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 16,
    });
  });

  it('for gold, refused with no treaty: war', async (): Promise<void> => {
    expect(
      await (await talksGame(hostile())).talk({ DemandTribute: 'Decline' })
    ).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: "declare-war.rejected"',
        'Person: Acknowledge "declare-war.rejected"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('for gold, refused at peace: the peace ends in war', async (): Promise<void> => {
    const game = await talksGame(hostile());

    game.peace('Computer', 'Person');

    expect(await game.talk({ DemandTribute: 'Decline' })).eql({
      changes: {
        relations: [
          '- Peace Computer and Person, for ever',
          '+ War Computer to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: "declare-war.provoked"',
        'Person: Acknowledge "declare-war.provoked"',
        '> diplomacy:declaration-expired: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Person: Peace of Computer and Person: Computer',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 3)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  // The person hasn't the 100 gold, so it's asked for its latest advance.
  const poor = (): Side[] =>
    hostile({ person: { gold: 40, advances: [Alphabet, Writing] } });

  it('for an advance, given: the computer player learns it, the person keeps it, and no gold moves', async (): Promise<void> => {
    expect(
      await (
        await talksGame(poor())
      ).talk({
        DemandTribute: 'Accept',
        OfferPeace: 'Accept',
        handover: 'Terminate',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's advances": ['+ Writing'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: DemandTribute: Writing',
        'Person: Accept DemandTribute [Decline, Accept]',
        '> Computer learns Writing',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('for an advance, refused when the two have met before: a hostile farewell, and no war', async (): Promise<void> => {
    const game = await talksGame(poor());

    game.met('Computer', 'Person', 80);

    expect(await game.talk({ DemandTribute: 'Decline' })).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: DemandTribute: Writing',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: "farewell.hostile"',
        'Person: Acknowledge "farewell.hostile"',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('for an advance, refused at peace: war, for the gold it wanted', async (): Promise<void> => {
    const game = await talksGame(poor());

    game.peace('Computer', 'Person');

    expect(await game.talk({ DemandTribute: 'Decline' })).eql({
      changes: {
        relations: [
          '- Peace Computer and Person, for ever',
          '+ War Computer to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: DemandTribute: Writing',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: "declare-war.provoked"',
        'Person: Acknowledge "declare-war.provoked"',
        '> diplomacy:declaration-expired: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Person: Peace of Computer and Person: Computer',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 3)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('by the person at the hand-over, paid: 50 gold for each step of the fear', async (): Promise<void> => {
    const game = await talksGame(afraid({ attack: 4 }));

    game.peace('Computer', 'Person');

    expect(await game.talk({ handover: 'DemandTribute' })).eql({
      changes: { "Computer's gold": [200, 100], "Person's gold": [10, 110] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: "handover"',
        'Person: DemandTribute: 100 gold [Terminate, DemandTribute]',
        'Computer: Accept DemandTribute',
        "> Computer's gold: 200 to 100",
        "> Person's gold: 10 to 110",
        'Person: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('by the person, paid with no more than the computer player has, in fifties', async (): Promise<void> => {
    const game = await talksGame(afraid({ attack: 4, computer: { gold: 99 } }));

    game.peace('Computer', 'Person');

    expect((await game.talk({ handover: 'DemandTribute' })).changes).eql({
      "Computer's gold": [99, 49],
      "Person's gold": [10, 60],
    });
  });

  it('by the person, refused by a computer player with nothing to pay that came in peace', async (): Promise<void> => {
    const game = await talksGame(afraid({ attack: 4, computer: { gold: 49 } }));

    game.peace('Computer', 'Person');

    expect(await game.talk({ handover: 'DemandTribute' })).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: "handover"',
        'Person: DemandTribute: 0 gold [Terminate, DemandTribute]',
        'Computer: Decline DemandTribute',
        'Person: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('by the person, of a computer player that came hostile and was paid: war, with the gold kept', async (): Promise<void> => {
    const game = await talksGame(hostile());

    game.peace('Computer', 'Person');

    expect(
      await game.talk({ DemandTribute: 'Accept', handover: 'DemandTribute' })
    ).eql({
      changes: {
        relations: [
          '- Peace Computer and Person, for ever',
          '+ War Computer to Person, for ever',
        ],
        "Computer's gold": [20, 120],
        "Person's gold": [500, 400],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Accept DemandTribute [Decline, Accept]',
        "> Person's gold: 500 to 400",
        "> Computer's gold: 20 to 120",
        'Computer: "handover"',
        'Person: DemandTribute: 0 gold [Terminate, DemandTribute]',
        'Computer: "declare-war.provoked"',
        'Person: Acknowledge "declare-war.provoked"',
        '> diplomacy:declaration-expired: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Person: Peace of Computer and Person: Computer',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 3)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });
});

describe('how an offer of peace ends', (): void => {
  keepTheTurn();

  it('accepted: the two are at peace, and nothing else changes', async (): Promise<void> => {
    expect(
      await (
        await talksGame(afraid())
      ).talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: { relations: ['+ Peace Computer and Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted after a war was declared: the peace stands beside the war, and what the two fought is forgotten', async (): Promise<void> => {
    const game = await talksGame(afraid());

    game.war('Person', 'Computer');
    game.fight('Person', 'Computer');

    expect(
      await game.talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: {
        relations: [
          '- FoughtRecord Computer to Person',
          '- FoughtRecord Person to Computer',
          '+ Peace Computer and Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted during a ceasefire: the ceasefire ends', async (): Promise<void> => {
    const game = await talksGame(afraid());

    game.ceasefire('Computer', 'Person');

    expect(
      await game.talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: {
        relations: [
          '- Ceasefire Computer and Person, for ever',
          '+ Peace Computer and Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> diplomacy:declaration-expired: Ceasefire of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Ceasefire of Computer and Person: Computer',
        '> player:declaration-expired: Person: Ceasefire of Computer and Person: Computer',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('declined, by a person the computer player has nothing to give: war', async (): Promise<void> => {
    expect(
      await (
        await talksGame(afraid({ computer: { gold: 49 } }))
      ).talk({ OfferPeace: 'Decline' })
    ).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: "declare-war.mobilize"',
        'Person: Acknowledge "declare-war.mobilize"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('accepted between two already at peace, as a Diplomat’s audience offers it: the one peace stands', async (): Promise<void> => {
    const game = await talksGame(afraid());

    game.peace('Computer', 'Person');
    game.askToMeet('Person', 'Computer');

    expect(
      await game.talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: { relations: ['+ DiplomatAudience Computer to Person'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('declined between two already at peace, in a Diplomat’s audience: the peace ends in war', async (): Promise<void> => {
    const game = await talksGame(afraid({ computer: { gold: 0 } }));

    game.peace('Computer', 'Person');
    game.askToMeet('Person', 'Computer');

    expect(await game.talk({ OfferPeace: 'Decline' })).eql({
      changes: {
        relations: [
          '- Peace Computer and Person, for ever',
          '+ DiplomatAudience Computer to Person',
          '+ War Computer to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: "declare-war.mobilize"',
        'Person: Acknowledge "declare-war.mobilize"',
        '> diplomacy:declaration-expired: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Peace of Computer and Person: Computer',
        '> player:declaration-expired: Person: Peace of Computer and Person: Computer',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 3)',
        'Computer: Terminate',
      ],
      meetAgainIn: 0,
    });
  });

  it('declined by a Republic, whose Senate overrules it: peace all the same, with nothing given for it', async (): Promise<void> => {
    expect(
      await (
        await talksGame(
          afraid({
            computer: { advances: [Bronze] },
            person: { government: Republic },
          })
        )
      ).talk({ OfferPeace: 'Decline' })
    ).eql({
      changes: { relations: ['+ Peace Computer and Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: "overruled"',
        'Person: Acknowledge "overruled"',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('declined by a Republic already at peace, in a Diplomat’s audience: its Senate keeps the one peace', async (): Promise<void> => {
    const game = await talksGame(afraid({ person: { government: Republic } }));

    game.peace('Computer', 'Person');
    game.askToMeet('Person', 'Computer');

    expect(await game.talk({ OfferPeace: 'Decline' })).eql({
      changes: { relations: ['+ DiplomatAudience Computer to Person'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: "overruled"',
        'Person: Acknowledge "overruled"',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });
});

describe('how an offer of peace with a gift ends', (): void => {
  keepTheTurn();

  // One city, so it will give everything: an advance, then gold, then all it has.
  const desperate = (attack: number = 9): Side[] =>
    afraid({
      attack,
      computer: {
        gold: 230,
        advances: [Bronze, Wheel],
        cities: [[WEST, 1]],
      },
    });

  it('accepted with an advance: the person learns the latest, then peace is made, and no tribute can be demanded', async (): Promise<void> => {
    expect(
      await (
        await talksGame(desperate())
      ).talk({ OfferPeace: 'Decline', 'OfferPeaceWithGift advance': 'Accept' })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Person's advances": ['+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift advance: Wheel',
        'Person: Accept OfferPeaceWithGift advance [Accept, Decline]',
        '> Person learns Wheel',
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted with gold, the advance declined', async (): Promise<void> => {
    expect(
      await (
        await talksGame(desperate())
      ).talk({
        OfferPeace: 'Decline',
        'OfferPeaceWithGift advance': 'Decline',
        'OfferPeaceWithGift gold': 'Accept',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's gold": [230, 30],
        "Person's gold": [10, 210],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift advance: Wheel',
        'Person: Decline OfferPeaceWithGift advance [Accept, Decline]',
        'Computer: OfferPeaceWithGift gold: 200 gold',
        'Person: Accept OfferPeaceWithGift gold [Accept, Decline]',
        "> Computer's gold: 230 to 30",
        "> Person's gold: 10 to 210",
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted with everything, the rest declined: every advance and all the gold', async (): Promise<void> => {
    expect(
      await (
        await talksGame(desperate())
      ).talk({
        OfferPeace: 'Decline',
        'OfferPeaceWithGift advance': 'Decline',
        'OfferPeaceWithGift gold': 'Decline',
        'OfferPeaceWithGift everything': 'Accept',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's gold": [230, 0],
        "Person's gold": [10, 240],
        "Person's advances": ['+ Bronze', '+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift advance: Wheel',
        'Person: Decline OfferPeaceWithGift advance [Accept, Decline]',
        'Computer: OfferPeaceWithGift gold: 200 gold',
        'Person: Decline OfferPeaceWithGift gold [Accept, Decline]',
        'Computer: OfferPeaceWithGift everything: Bronze, Wheel, 230 gold',
        'Person: Accept OfferPeaceWithGift everything [Accept, Decline]',
        '> Person learns Bronze',
        '> Person learns Wheel',
        "> Computer's gold: 230 to 0",
        "> Person's gold: 10 to 240",
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted with everything at once, by a computer player too little afraid to offer less', async (): Promise<void> => {
    expect(
      await (
        await talksGame(desperate(4))
      ).talk({
        OfferPeace: 'Decline',
        'OfferPeaceWithGift everything': 'Accept',
      })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's gold": [230, 0],
        "Person's gold": [10, 240],
        "Person's advances": ['+ Bronze', '+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift everything: Bronze, Wheel, 230 gold',
        'Person: Accept OfferPeaceWithGift everything [Accept, Decline]',
        '> Person learns Bronze',
        '> Person learns Wheel',
        "> Computer's gold: 230 to 0",
        "> Person's gold: 10 to 240",
        '> Peace Computer and Person',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('declined each time: nothing is given, and it’s war', async (): Promise<void> => {
    expect(
      await (
        await talksGame(desperate())
      ).talk({
        OfferPeace: 'Decline',
        'OfferPeaceWithGift advance': 'Decline',
        'OfferPeaceWithGift gold': 'Decline',
        'OfferPeaceWithGift everything': 'Decline',
      })
    ).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift advance: Wheel',
        'Person: Decline OfferPeaceWithGift advance [Accept, Decline]',
        'Computer: OfferPeaceWithGift gold: 200 gold',
        'Person: Decline OfferPeaceWithGift gold [Accept, Decline]',
        'Computer: OfferPeaceWithGift everything: Bronze, Wheel, 230 gold',
        'Person: Decline OfferPeaceWithGift everything [Accept, Decline]',
        'Computer: "declare-war.mobilize"',
        'Person: Acknowledge "declare-war.mobilize"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('hands every gift over before the peace is made', async (): Promise<void> => {
    const game = await talksGame(desperate(4)),
      asPeaceIsMade: unknown[] = [];

    game.game.rules.register(
      new Created(
        new Criterion(
          (interaction: IInteraction): boolean => interaction instanceof Peace
        ),
        new Effect((): void => {
          asPeaceIsMade.push(
            game.gold('Computer'),
            game.gold('Person'),
            game.advances('Person')
          );
        })
      )
    );

    await game.talk({
      OfferPeace: 'Decline',
      'OfferPeaceWithGift everything': 'Accept',
    });

    expect(asPeaceIsMade).eql([0, 240, ['Bronze', 'Wheel']]);
  });

  it('accepted between two already at peace, in a Diplomat’s audience: the gift is given and the one peace stands', async (): Promise<void> => {
    const game = await talksGame(desperate());

    game.peace('Computer', 'Person');
    game.askToMeet('Person', 'Computer');

    expect(
      await game.talk({
        OfferPeace: 'Decline',
        'OfferPeaceWithGift advance': 'Accept',
      })
    ).eql({
      changes: {
        relations: ['+ DiplomatAudience Computer to Person'],
        "Person's advances": ['+ Wheel'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift advance: Wheel',
        'Person: Accept OfferPeaceWithGift advance [Accept, Decline]',
        '> Person learns Wheel',
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });
});

describe('what a peace does with units on Chieftain', (): void => {
  keepTheTurn();

  // The computer player's second and third units are within two tiles of the person's city, and its first and last
  //  aren't; the enemy's is too.
  const beside = ({
    chieftain = true,
    government,
  }: { chieftain?: boolean; government?: Side['government'] } = {}) =>
    talksGame(
      [
        ...afraid({
          computer: {
            advances: [Bronze],
            units: [
              [WEST, 10, 1, 2],
              [WEST + 5, 15, 0, 0],
              [WEST + 4, 17, 0, 0],
              [WEST + 4, 18, 0, 0],
            ],
          },
          person: { cities: [[WEST + 4, 15]], government },
        }),
        { name: 'Enemy', units: [[WEST + 5, 16, 1, 1]] },
      ],
      { chieftain }
    );

  it('accepted: the computer player’s units by the person’s city are gone, and no others', async (): Promise<void> => {
    expect(
      await (
        await beside()
      ).talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's units": ['- 5, 15', '- 4, 17'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        '> Peace Computer and Person',
        "> unit:destroyed: Computer's unit at 5, 15: null",
        "> unit:destroyed: Computer's unit at 4, 17: null",
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted with a gift: the same, once the gift is given and the peace made', async (): Promise<void> => {
    expect(
      await (
        await beside()
      ).talk({ OfferPeace: 'Decline', 'OfferPeaceWithGift advance': 'Accept' })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's units": ['- 5, 15', '- 4, 17'],
        "Person's advances": ['+ Bronze'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: OfferPeaceWithGift advance: Bronze',
        'Person: Accept OfferPeaceWithGift advance [Accept, Decline]',
        '> Person learns Bronze',
        '> Peace Computer and Person',
        "> unit:destroyed: Computer's unit at 5, 15: null",
        "> unit:destroyed: Computer's unit at 4, 17: null",
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('accepted between two already at peace: the same, though no peace is made', async (): Promise<void> => {
    const game = await beside();

    game.peace('Computer', 'Person');
    game.askToMeet('Person', 'Computer');

    expect(
      await game.talk({ OfferPeace: 'Accept', handover: 'Terminate' })
    ).eql({
      changes: {
        relations: ['+ DiplomatAudience Computer to Person'],
        "Computer's units": ['- 5, 15', '- 4, 17'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: OfferPeace',
        'Person: Accept OfferPeace [Accept, Decline]',
        "> unit:destroyed: Computer's unit at 5, 15: null",
        "> unit:destroyed: Computer's unit at 4, 17: null",
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
      ],
      meetAgainIn: 32,
    });
  });

  it('signed by a Senate: the same', async (): Promise<void> => {
    expect(
      await (
        await beside({ government: Republic })
      ).talk({ OfferPeace: 'Decline' })
    ).eql({
      changes: {
        relations: ['+ Peace Computer and Person, for ever'],
        "Computer's units": ['- 5, 15', '- 4, 17'],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: OfferPeace',
        'Person: Decline OfferPeace [Accept, Decline]',
        'Computer: "overruled"',
        'Person: Acknowledge "overruled"',
        '> Peace Computer and Person',
        "> unit:destroyed: Computer's unit at 5, 15: null",
        "> unit:destroyed: Computer's unit at 4, 17: null",
        'Computer: "accept-peace.neutral"',
        'Person: Acknowledge "accept-peace.neutral"',
        'Computer: "handover"',
        'Person: Terminate',
      ],
      meetAgainIn: 32,
    });
  });

  it('declined: they stay', async (): Promise<void> => {
    expect(
      (
        await (
          await beside()
        ).talk({
          OfferPeace: 'Decline',
          'OfferPeaceWithGift advance': 'Decline',
          'OfferPeaceWithGift gold': 'Decline',
        })
      ).changes
    ).eql({ relations: ['+ War Computer to Person, for ever'] });
  });

  it('accepted on King: they stay', async (): Promise<void> => {
    expect(
      (
        await (
          await beside({ chieftain: false })
        ).talk({ OfferPeace: 'Accept', handover: 'Terminate' })
      ).changes
    ).eql({ relations: ['+ Peace Computer and Person, for ever'] });
  });
});
