import { Side, keepTheTurn, talksGame } from './lib/talks';
import {
  OfferRefused,
  answerOffer,
  makeOffer,
  offersOf,
  startTurn,
  takeNews,
} from '@civ-clone/base-diplomacy/lib/offers';
import Contact from '@civ-clone/base-diplomacy-interaction-contact/Contact';
import Deal from '@civ-clone/core-deal/Deal';
import Democracy from '@civ-clone/base-government-democracy/Democracy';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import Monarchy from '@civ-clone/base-government-monarchy/Monarchy';
import Offer from '@civ-clone/base-diplomacy/Offer';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Player from '@civ-clone/core-player/Player';
import Republic from '@civ-clone/base-government-republic/Republic';
import { atPeace } from '../lib/standing';
import { dependenciesOf } from '../registerRules';
import { expect } from 'chai';
import { gameForLoad } from '@civ-clone/core-save-game/gameForLoad';
import { hydrate } from '@civ-clone/core-save-game/hydrate';
import { lastMet } from '../lib/clock';
import makeContact from '@civ-clone/base-diplomacy-interaction-contact/makeContact';
import { registerClasses } from '@civ-clone/core-save-game/registerClasses';
import { save } from '@civ-clone/core-save-game/save';

// Peace one person offers another, outside any meeting.

const people = async (government?: Side['government']) => {
    const { game } = await talksGame([
        { name: 'By', person: true, gold: 100 },
        { name: 'To', person: true, gold: 100, government },
        { name: 'Stranger', person: true },
      ]),
      dependencies = dependenciesOf(game),
      [by, to, stranger] = game.players.entries();

    makeContact(game.interactions, by, to, game.rules);

    return { by, dependencies, game, stranger, to };
  },
  peace = (by: Player, to: Player): Deal =>
    new Deal(by, to, new PeaceTerm(by, to), new PeaceTerm(to, by));

describe('peace one person offers another (civ-clone/web-renderer#1835)', (): void => {
  keepTheTurn();

  it('is made when it’s accepted, and doesn’t count as a meeting', async (): Promise<void> => {
    const { by, dependencies, to } = await people(Monarchy),
      offer = makeOffer(dependencies, peace(by, to)) as Offer;

    expect(offer).instanceof(Offer);
    expect(await startTurn(dependencies, to)).eql([]);
    expect(atPeace(dependencies, by, to)).false;
    expect(await answerOffer(dependencies, offer, true)).equal('accepted');
    expect(atPeace(dependencies, by, to)).true;
    expect(lastMet(dependencies, by, to)).null;
  });

  it('is all that can be offered, to someone met, while there is no peace', async (): Promise<void> => {
    const { by, dependencies, stranger, to } = await people(),
      why = (deal: Deal): string | null => {
        const offer = makeOffer(dependencies, deal);

        return offer instanceof OfferRefused
          ? `${offer.reason} ${offer.failure?.reason ?? ''}`.trim()
          : null;
      };

    expect(why(peace(by, stranger))).equal('may-not-offer');
    expect(why(new Deal(by, to, new GoldTerm(by, to, 10)))).equal(
      'deal unavailable'
    );
    expect(why(peace(by, to))).null;
    await startTurn(dependencies, to);
    await answerOffer(dependencies, offersOf(dependencies, to)[0], true);
    expect(why(peace(by, to))).equal('deal unavailable');
  });

  [Republic, Democracy].forEach((government) =>
    it(`is accepted by the Senate of a ${government.name}`, async (): Promise<void> => {
      const { by, dependencies, to } = await people(government),
        offer = makeOffer(dependencies, peace(by, to)) as Offer;

      expect(await startTurn(dependencies, to)).eql([offer]);
      expect([offer.outcome(), offer.forced()]).eql(['accepted', true]);
      expect(atPeace(dependencies, by, to)).true;
    })
  );

  it('is kept in a saved game, waiting on its answer', async (): Promise<void> => {
    const { by, dependencies, game, to } = await people();

    makeOffer(dependencies, peace(by, to));
    await startTurn(dependencies, to);
    registerClasses(game);
    game.classes.register(
      Contact as any,
      Offer as any,
      Peace as any,
      PeaceTerm as any,
      ...game.players
        .entries()
        .map((player) => player.civilization().sourceClass() as any)
    );
    game.engine.registerPlugins({ '@civ-clone/civ1-diplomacy': 'test' });

    // Only who they are, and what has passed between them.
    const parts = {
        classes: game.classes,
        engine: game.engine,
        rules: game.rules,
      },
      bare = gameForLoad(parts),
      loaded = gameForLoad(parts);

    bare.players.register(...game.players.entries());
    bare.interactions.register(...game.interactions.entries());
    hydrate(
      JSON.parse(JSON.stringify(save(bare, { name: 'test', createdAt: 0 }))),
      loaded
    );

    const again = dependenciesOf(loaded),
      [first, second] = loaded.players.entries(),
      [offer] = offersOf(again, second);

    expect([offer.by(), offer.to(), offer.isPut()]).eql([first, second, true]);
    expect(await answerOffer(again, offer, true)).equal('accepted');
    // The rules are the first game's, and so is where they write the peace down.
    expect(atPeace(dependencies, first, second)).true;
    expect(takeNews(again, first)).eql([offer]);
  });
});
