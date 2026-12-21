import {
  Bronze,
  MIDDLE,
  Side,
  afraid,
  hostile,
  keepTheTurn,
  talksGame,
} from './lib/talks';
import { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import { Republic } from '@civ-clone/civ1-government/Governments';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import { expect } from 'chai';

// How talks end in war or with a peace meant to be broken, and how they end with nothing said: every step, and all
//  that is different afterwards.

// The person hasn't the gold the computer player wants, nor anything else to ask for.
const penniless = (): Side[] => hostile({ person: { gold: 40 } });

describe('how talks end in war', (): void => {
  keepTheTurn();

  it('at first contact, with a hostile computer player that has nothing to demand', async (): Promise<void> => {
    expect(await (await talksGame(penniless())).talk()).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: "declare-war.first-contact"',
        'Person: Acknowledge "declare-war.first-contact"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('at peace, with a hostile computer player that wanted more than 50 gold and couldn’t ask', async (): Promise<void> => {
    const game = await talksGame(penniless());

    game.met('Computer', 'Person', 80);
    game.peace('Computer', 'Person');

    expect(await game.talk()).eql({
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

  it('with the emissary turned away, all the same', async (): Promise<void> => {
    expect(
      await (await talksGame(hostile())).talk({ Initiate: 'Decline' })
    ).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Decline Initiate [Accept, Decline]',
        'Computer: "declare-war.first-contact"',
        'Person: Acknowledge "declare-war.first-contact"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('in a Diplomat’s audience with a hostile leader, where at a border it would only say farewell', async (): Promise<void> => {
    const game = await talksGame(penniless());

    game.met('Computer', 'Person', 80);
    game.askToMeet('Person', 'Computer');

    expect(await game.talk()).eql({
      changes: {
        relations: [
          '+ DiplomatAudience Computer to Person',
          '+ War Computer to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: "declare-war.envoy"',
        'Person: Acknowledge "declare-war.envoy"',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 1)',
        'Computer: Terminate',
      ],
      meetAgainIn: 0,
    });
  });

  it('with a peace declined by one it has a Vendetta against, with no gift offered', async (): Promise<void> => {
    const game = await talksGame(afraid({ computer: { advances: [Bronze] } }));

    game.vendetta('Computer', 'Person');

    expect(await game.talk({ OfferPeace: 'Decline' })).eql({
      changes: { relations: ['+ War Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.vendetta"',
        'Person: Acknowledge "welcome.vendetta"',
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

  it('when the two are at war already: a second war beside the first, and what they fought forgotten', async (): Promise<void> => {
    const game = await talksGame(hostile());

    game.war('Person', 'Computer');
    game.fight('Computer', 'Person');

    expect(await game.talk({ DemandTribute: 'Decline' })).eql({
      changes: {
        relations: [
          '- FoughtRecord Computer to Person',
          '- FoughtRecord Person to Computer',
          '+ War Computer to Person, for ever',
        ],
      },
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
        '> Computer declares war on Person (treaty level 0)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('in a ceasefire, which ends', async (): Promise<void> => {
    const game = await talksGame(hostile());

    game.ceasefire('Computer', 'Person');

    expect(await game.talk({ DemandTribute: 'Decline' })).eql({
      changes: {
        relations: [
          '- Ceasefire Computer and Person, for ever',
          '+ War Computer to Person, for ever',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: DemandTribute: 100 gold',
        'Person: Decline DemandTribute [Decline, Accept]',
        'Computer: "declare-war.rejected"',
        'Person: Acknowledge "declare-war.rejected"',
        '> diplomacy:declaration-expired: Ceasefire of Computer and Person: Computer',
        '> player:declaration-expired: Computer: Ceasefire of Computer and Person: Computer',
        '> player:declaration-expired: Person: Ceasefire of Computer and Person: Computer',
        '> War Computer to Person',
        '> Computer declares war on Person (treaty level 2)',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('with a Republic that can’t win its Senate over, which becomes a Monarchy', async (): Promise<void> => {
    expect(
      await (
        await talksGame(hostile({ computer: { government: Republic } }))
      ).talk({ DemandTribute: 'Decline' })
    ).eql({
      changes: {
        relations: ['+ War Computer to Person, for ever'],
        "Computer's government": ['Republic', 'Monarchy'],
      },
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
});

describe('how talks end with no war and no peace', (): void => {
  keepTheTurn();

  it('with a hostile farewell between two at peace, when it wanted no more than 50 gold: the peace stands', async (): Promise<void> => {
    const game = await talksGame(
      hostile({
        computer: { units: [[MIDDLE, 10, 10, 5]] },
        person: { gold: 10, units: [[MIDDLE + 4, 10, 1, 1]] },
      })
    );

    game.met('Computer', 'Person', 80);
    game.peace('Computer', 'Person');

    expect(await game.talk()).eql({
      changes: {},
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: "farewell.hostile"',
        'Person: Acknowledge "farewell.hostile"',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('with a hostile farewell, when the two have met and there is nothing to demand: what they fought is forgotten', async (): Promise<void> => {
    const game = await talksGame(penniless());

    game.met('Computer', 'Person', 80);
    game.fight('Computer', 'Person');

    expect(await game.talk()).eql({
      changes: {
        relations: [
          '- FoughtRecord Computer to Person',
          '- FoughtRecord Person to Computer',
        ],
      },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.no-peace"',
        'Person: Acknowledge "welcome.no-peace"',
        'Computer: "farewell.hostile"',
        'Person: Acknowledge "farewell.hostile"',
        'Computer: Terminate',
      ],
      meetAgainIn: 16,
    });
  });

  it('with the emissary of one that isn’t hostile turned away', async (): Promise<void> => {
    expect(await (await talksGame(afraid())).talk({ Initiate: 'Decline' })).eql(
      {
        changes: {},
        log: [
          'Computer: Initiate',
          'Person: Decline Initiate [Accept, Decline]',
          'Computer: Terminate',
        ],
        meetAgainIn: 16,
      }
    );
  });

  it('keeps every step taken, in order', async (): Promise<void> => {
    const { game, player, talk } = await talksGame(afraid());

    await talk({ OfferPeace: 'Accept', handover: 'DemandTribute' });

    const held = game.interactions.getByPlayers(
        player('Computer'),
        player('Person')
      ),
      [negotiation] = held.filter(
        (interaction): interaction is Negotiation =>
          interaction instanceof Negotiation
      ),
      steps = held.filter(
        (interaction) =>
          (interaction as unknown as IAction).negotiation instanceof Function
      );

    expect(steps).eql(negotiation.interactions());
    expect(steps.map((step) => step.constructor.name)).eql([
      'Initiate',
      'Accept',
      'Dialogue',
      'Acknowledge',
      'OfferPeace',
      'Accept',
      'Dialogue',
      'Acknowledge',
      'Dialogue',
      'DemandTribute',
      'Accept',
      'Terminate',
    ]);
  });
});

describe('how talks end in a sham peace', (): void => {
  keepTheTurn();

  // Attack for attack it would win, but the person is the stronger in all: it keeps the peace for now.
  const bluffing = async (coins: number[] = []) => {
    const game = await talksGame(
      hostile({ person: { units: [[MIDDLE + 4, 10, 4, 40]] } }),
      { coins }
    );

    game.peace('Computer', 'Person');

    return game;
  };

  it('kept by the weaker of two at peace, with nothing said of it', async (): Promise<void> => {
    expect(await (await bluffing()).talk({ handover: 'Terminate' })).eql({
      changes: { relations: ['+ ShamPeace Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Accept Initiate [Accept, Decline]',
        'Computer: "welcome.peace"',
        'Person: Acknowledge "welcome.peace"',
        'Computer: "handover"',
        'Person: Terminate [Terminate, DemandTribute]',
        '> ShamPeace Computer to Person',
      ],
      meetAgainIn: 16,
    });
  });

  it('kept once, however often they talk', async (): Promise<void> => {
    const game = await bluffing();

    await game.talk({ handover: 'Terminate' });
    game.turn.set(120);

    expect((await game.talk({ handover: 'Terminate' })).changes).eql({});
  });

  it('kept though the emissary was turned away', async (): Promise<void> => {
    expect(await (await bluffing()).talk({ Initiate: 'Decline' })).eql({
      changes: { relations: ['+ ShamPeace Computer to Person, for ever'] },
      log: [
        'Computer: Initiate',
        'Person: Decline Initiate [Accept, Decline]',
        'Computer: Terminate',
        '> ShamPeace Computer to Person',
      ],
      meetAgainIn: 16,
    });
  });

  it('not kept once the person provokes a war, demanding tribute of it', async (): Promise<void> => {
    expect(await (await bluffing()).talk({ handover: 'DemandTribute' })).eql({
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

  it('ended with the peace by a war declared in a Diplomat’s audience', async (): Promise<void> => {
    const game = await bluffing();

    await game.talk({ handover: 'Terminate' });
    game.turn.set(120);
    game.askToMeet('Person', 'Computer');

    expect(await game.talk({ OfferPeace: 'Decline' })).eql({
      changes: {
        relations: [
          '- Peace Computer and Person, for ever',
          '- ShamPeace Computer to Person, for ever',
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

  it('dropped with the peace as a later turn starts, one time in three, and no one told, the sham kept for the next battle', async (): Promise<void> => {
    const game = await bluffing();

    await game.talk({ handover: 'Terminate' });

    const before = game.snapshot();

    game.toss(0.34);
    game.game.rules.process(TurnStart, game.player('Computer'));

    expect(game.changesSince(before)).eql({});

    game.toss(0.33);

    const heard = game.listen((): void => {
      game.game.rules.process(TurnStart, game.player('Computer'));
    });

    expect(heard).eql([]);
    expect(game.changesSince(before)).eql({
      relations: ['- Peace Computer and Person, for ever'],
    });
  });

  // civ-clone/web-renderer#2283: Civ1's "Sneak attack by <nation> forces!" (civd `BATTLE.C`, flag 0x200).
  it('makes the first battle after it a sneak attack, told to the person once, whoever wins', async (): Promise<void> => {
    const game = await bluffing();

    await game.talk({ handover: 'Terminate' });

    game.toss(0);
    game.game.rules.process(TurnStart, game.player('Computer'));

    const before = game.snapshot(),
      heard = game.listen((): void => {
        // The person's unit wins against the computer player's attack.
        game.fight('Computer', 'Person', 'Computer');
      });

    expect(heard).eql([
      '> player:sneak-attacked: Person: Computer: [object Object]',
    ]);
    expect(game.changesSince(before)).eql({
      relations: [
        '- ShamPeace Computer to Person, for ever',
        '+ FoughtRecord Computer to Person',
        '+ FoughtRecord Person to Computer',
      ],
    });

    expect(
      game.listen((): void => game.fight('Person', 'Computer', 'Computer'))
    ).eql([]);
  });

  // Review of civ-clone/web-renderer#2283: a sham whose peace the person broke (a sneak attack of their own, say)
  //  marks nothing.
  it('marks no sneak attack where the person broke the peace under it', async (): Promise<void> => {
    const game = await bluffing();

    await game.talk({ handover: 'Terminate' });

    const before = game.snapshot();

    game.endPeace('Person', 'Computer');

    expect(
      game.listen((): void => game.fight('Person', 'Computer', 'Computer'))
    ).not.include('> player:sneak-attacked: Person: Computer: [object Object]');
    expect(game.changesSince(before).relations).include(
      '- ShamPeace Computer to Person, for ever'
    );
  });

  it('ends quietly where the person attacks first', async (): Promise<void> => {
    const game = await bluffing();

    await game.talk({ handover: 'Terminate' });

    game.toss(0);
    game.game.rules.process(TurnStart, game.player('Computer'));

    const before = game.snapshot(),
      heard = game.listen((): void => {
        game.fight('Computer', 'Person', 'Person');
        game.fight('Person', 'Computer', 'Computer');
      });

    expect(heard).eql([]);
    expect(game.changesSince(before)).eql({
      relations: [
        '- ShamPeace Computer to Person, for ever',
        '+ FoughtRecord Computer to Person',
        '+ FoughtRecord Person to Computer',
      ],
    });
  });
});
