import { Bronze, Wheel, afraid, keepTheTurn, talksGame } from './lib/talks';
import Accept from '@civ-clone/core-diplomacy/Proposal/Accept';
import Deal from '@civ-clone/core-deal/Deal';
import { Game, defaultGame } from '@civ-clone/core-game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import JoinWar from '@civ-clone/library-diplomacy/Proposals/JoinWar';
import JoinWarWithGift from '@civ-clone/library-diplomacy/Proposals/JoinWarWithGift';
import OfferPeace from '@civ-clone/library-diplomacy/Proposals/OfferPeace';
import OfferPeaceWithGift from '@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import ProposeDeal from '@civ-clone/core-diplomacy/Negotiation/ProposeDeal';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import answer from '@civ-clone/core-diplomacy/Negotiation/answer';
import { carryOut } from '@civ-clone/core-deal/carryOut';
import { choicesOf } from '@civ-clone/core-deal/terms';
import { expect } from 'chai';
import { gameForLoad } from '@civ-clone/core-save-game/gameForLoad';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { meetingDeals } from '@civ-clone/base-diplomacy/lib/meetingDeals';
import { register } from '../registerRules';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';

const proposals = [
  CancelTreaty,
  DemandTribute,
  ExchangeKnowledge,
  JoinWar,
  JoinWarWithGift,
  OfferPeace,
  OfferPeaceWithGift,
];

const sides = () => [
  ...afraid({
    computer: { advances: [Bronze] },
    person: { advances: [Wheel] },
  }),
  { name: 'Enemy', gold: 100 },
];

// Every proposal a leader or a person makes in a meeting, with its deal.
const put = (
  { game }: { game: Game },
  negotiation: Negotiation
): ProposeDeal[] => {
  const [by, other] = negotiation.players(),
    enemy = game.players.entries()[2],
    { rules } = game,
    deals = meetingDeals({ ruleRegistry: rules }),
    gold = new Gold(50);

  return [
    new CancelTreaty(
      enemy,
      by,
      negotiation,
      rules,
      deals.cancelTreaty(by, other, enemy)
    ),
    new DemandTribute(
      gold,
      by,
      negotiation,
      rules,
      deals.tribute(by, other, gold)
    ),
    new ExchangeKnowledge(
      [],
      by,
      negotiation,
      rules,
      deals.exchange(by, other)
    ),
    new JoinWar(
      enemy,
      by,
      negotiation,
      rules,
      deals.joinWar(by, other, enemy, null)
    ),
    new JoinWarWithGift(
      enemy,
      gold,
      by,
      negotiation,
      rules,
      deals.joinWar(by, other, enemy, gold)
    ),
    new OfferPeace(by, negotiation, rules, deals.peace(by, other)),
    new OfferPeaceWithGift(
      'gold',
      [gold],
      by,
      negotiation,
      rules,
      deals.peace(by, other, [gold])
    ),
  ];
};

describe('the deals Civilization’s proposals put', (): void => {
  keepTheTurn();

  it('have each term given by one rule, and no more', async (): Promise<void> => {
    const talks = await talksGame(sides()),
      { rules } = talks.game,
      [by, other] = talks.game.players.entries(),
      negotiation = new Negotiation(by, other, rules);

    put(talks, negotiation).forEach((proposal): void => {
      const deal = proposal.deal();

      expect(deal, proposal.constructor.name).instanceof(Deal);

      const terms = deal!.isOpen()
        ? choicesOf(by, other, AdvanceTerm, rules)
        : deal!.terms();

      expect(terms).not.length(0);

      terms.forEach((term): void => {
        expect(
          rules
            .get(TermCarriedOut)
            .filter((rule) => rule.validate(term, deal!, proposal)),
          `${proposal.constructor.name}: ${term.constructor.name}`
        ).length(1);
      });
    });
  });

  it('are registered for each game once, and leave the default game’s alone', (): void => {
    const ids = (game: Game): (string | null)[] =>
        game.rules
          .entries()
          .map((rule) => rule.id())
          .filter((id) => id !== null && /deal/.test(id))
          .sort(),
      game = new Game();

    register(game);

    expect(ids(game)).eql(ids(defaultGame));
    expect(new Set(ids(game)).size).equal(ids(game).length);
    expect(ids(game)).include('base-deal-term-gold:valid');
  });

  it('hold a person to what they have in a deal that isn’t a leader’s own proposal', async (): Promise<void> => {
    const talks = await talksGame(sides()),
      { rules } = talks.game,
      // The person has 10 gold.
      [computer, person] = talks.game.players.entries(),
      negotiation = new Negotiation(computer, person, rules),
      deal = meetingDeals({ ruleRegistry: rules }).tribute(
        computer,
        person,
        new Gold(50)
      ),
      asked = new ProposeDeal(deal, computer, negotiation, {}, rules);

    negotiation.proceed(asked);
    await answer(new Accept(person, asked, rules), rules);

    expect(asked.resolution()!.constructor.name).equal('Lapsed');
    expect([talks.gold('Computer'), talks.gold('Person')]).eql([200, 10]);

    // A tribute is paid whatever the payer has.
    const demanded = new DemandTribute(
        new Gold(50),
        computer,
        negotiation,
        rules,
        deal
      ),
      again = new Negotiation(computer, person, rules);

    again.proceed(demanded);
    await carryOut(demanded.deal()!, rules, demanded);

    expect([talks.gold('Computer'), talks.gold('Person')]).eql([250, -40]);
  });

  it('go on where the advance asked for has been learnt since', async (): Promise<void> => {
    const talks = await talksGame(sides()),
      { rules, playerResearch } = talks.game,
      [computer, person] = talks.game.players.entries(),
      wheel = playerResearch.getByPlayer(person).complete()[0],
      negotiation = new Negotiation(computer, person, rules),
      demand = new DemandTribute(
        wheel,
        computer,
        negotiation,
        rules,
        meetingDeals({ ruleRegistry: rules }).tribute(computer, person, wheel)
      );

    negotiation.proceed(demand);
    playerResearch.getByPlayer(computer).addAdvance(Wheel);
    await answer(new Accept(person, demand, rules), rules);

    expect(demand.resolution()).instanceof(Accept);
  });
});

describe('Civilization’s talks in a saved game', (): void => {
  keepTheTurn();

  // `game`'s players and talks saved through JSON, and loaded.
  const reload = (game: Game): Game => {
    registerClasses(game);
    game.classes.register(
      Bronze,
      Wheel,
      Gold,
      ...(proposals as any[]),
      ...game.players
        .entries()
        .map((player) => player.civilization().sourceClass() as any),
      Peace as any
    );
    game.engine.registerPlugins({ '@civ-clone/civ1-diplomacy': 'test' });

    // Only who talked, and what they said.
    const players = game.players.entries(),
      bare = gameForLoad({
        classes: game.classes,
        engine: game.engine,
        rules: game.rules,
      });

    bare.players.register(...players);
    bare.interactions.register(
      ...game.interactions
        .entries()
        .filter((interaction) => interaction instanceof Negotiation)
    );

    const file = JSON.parse(
        JSON.stringify(save(bare, { name: 'test', createdAt: 0 }))
      ),
      loaded = gameForLoad({
        classes: game.classes,
        engine: game.engine,
        rules: game.rules,
      });

    hydrate(file, loaded);

    return loaded;
  };

  it('keep each proposal’s deal, put and given', async (): Promise<void> => {
    const talks = await talksGame(sides()),
      { rules } = talks.game,
      [by, other] = talks.game.players.entries(),
      negotiation = new Negotiation(by, other, rules),
      read = (proposal: ProposeDeal): unknown[] => [
        proposal.constructor.name,
        proposal.manner(),
        proposal
          .deal()!
          .terms()
          .map((term) => [term.constructor.name, term.from().id()]),
        proposal
          .settled()
          ?.terms()
          .map((term) => [
            term.constructor.name,
            (term as any).advance?.().name ?? (term as any).amount?.() ?? null,
            (term as any).treaty?.().name ?? null,
            (term as any).with?.().id() ?? null,
          ]) ?? null,
      ],
      made = put(talks, negotiation);

    for (const proposal of made) {
      negotiation.proceed(proposal);
      await answer(new Accept(other, proposal, rules), rules);
    }

    talks.game.interactions.register(negotiation);

    const [loaded] = reload(talks.game).interactions.entries() as Negotiation[],
      proposed = loaded
        .interactions()
        .filter(
          (action): action is ProposeDeal => action instanceof ProposeDeal
        );

    expect(made.every((proposal) => proposal.settled() !== null)).true;
    expect(proposed.map(read)).eql(made.map(read));
  });

  it('answer a proposal put before there were deals as they did', async (): Promise<void> => {
    const talks = await talksGame(sides()),
      { rules } = talks.game,
      [by, other] = talks.game.players.entries(),
      negotiation = new Negotiation(by, other, rules),
      offer = new OfferPeaceWithGift(
        'gold',
        [new Gold(50)],
        by,
        negotiation,
        rules
      );

    // Loading runs no constructor, so what an older save hasn't got is missing.
    ['_about', '_deal', '_manner', '_settled'].forEach(
      (field) => delete (offer as any)[field]
    );
    negotiation.proceed(offer);
    await answer(new Accept(other, offer, rules), rules);

    expect(offer.settled()).null;
    expect([talks.gold('Computer'), talks.gold('Person')]).eql([150, 60]);
    expect(talks.snapshot().relations).eql([
      'Peace Computer and Person, for ever',
    ]);
  });
});
