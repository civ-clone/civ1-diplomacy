import { Term, TermType } from '@civ-clone/core-deal/Term';
import { kindIs, termIs } from '@civ-clone/core-deal/criteria';
import AdvanceTerm from '@civ-clone/base-deal-term-advance/AdvanceTerm';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import Criterion from '@civ-clone/core-rule/Criterion';
import DataObject from '@civ-clone/core-data-object/DataObject';
import Deal from '@civ-clone/core-deal/Deal';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import EndTreatyTerm from '@civ-clone/base-deal-term-end-treaty/EndTreatyTerm';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import Game from '@civ-clone/core-game/Game';
import GoldTerm from '@civ-clone/base-deal-term-gold/GoldTerm';
import JoinWar from '@civ-clone/library-diplomacy/Proposals/JoinWar';
import JoinWarWithGift from '@civ-clone/library-diplomacy/Proposals/JoinWarWithGift';
import OfferPeaceWithGift from '@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift';
import OpenTerm from '@civ-clone/core-deal/OpenTerm';
import { Order } from '@civ-clone/core-deal/carryOut';
import PeaceTerm from '@civ-clone/base-deal-term-peace/PeaceTerm';
import Rule from '@civ-clone/core-rule/Rule';
import TermCarriedOut from '@civ-clone/core-deal/Rules/TermCarriedOut';
import TermInRules from '@civ-clone/core-deal/Rules/TermInRules';
import TermOrder from '@civ-clone/core-deal/Rules/TermOrder';
import TermPicked from '@civ-clone/core-deal/Rules/TermPicked';
import TermValid from '@civ-clone/core-deal/Rules/TermValid';
import { payForCall } from '../../lib/warCall';
import { pickAdvance } from '../../lib/exchanged';
import { register as registerAdvance } from '@civ-clone/base-deal-term-advance/registerRules';
import { register as registerEndTreaty } from '@civ-clone/base-deal-term-end-treaty/registerRules';
import { register as registerGold } from '@civ-clone/base-deal-term-gold/registerRules';
import { register as registerPeace } from '@civ-clone/base-deal-term-peace/registerRules';
import treatyTermRules from '@civ-clone/base-diplomacy/lib/rules/terms';

type ProposalType = new (...args: any[]) => DataObject;

const PREFIX = 'civ1-diplomacy:deal',
  // For a rule about a term: what its deal was put as.
  putAsA = (...types: ProposalType[]) =>
    new Criterion((term: Term, deal: Deal, putAs: DataObject | null): boolean =>
      types.some((type) => putAs instanceof type)
    );

/**
 * What the meeting's proposals may put in a deal (`base-diplomacy`'s `meetingDeals`): gold, an advance, peace and the end
 *  of a peace, and how each is given.
 */
export const getRules = (dependencies: Dependencies): Rule[] => [
  ...[
    ['gold', GoldTerm] as [string, TermType],
    ['advance', AdvanceTerm] as [string, TermType],
    ['peace', PeaceTerm] as [string, TermType],
    ['end-treaty', EndTreatyTerm] as [string, TermType],
  ].map(
    ([name, kind]) =>
      new TermInRules(
        `${PREFIX}/in-rules/${name}`,
        kindIs(kind),
        new Effect((): boolean => true)
      )
  ),

  ...treatyTermRules(PREFIX, dependencies),

  // What a leader gives for peace, or for joining its war, is handed over before the peace is made.
  new TermOrder(
    `${PREFIX}/order/gifts-first`,
    new Criterion(
      (term: Term): boolean =>
        term instanceof GoldTerm || term instanceof AdvanceTerm
    ),
    putAsA(OfferPeaceWithGift, JoinWarWithGift),
    new Effect((): number => Order.Treaty - 1)
  ),

  new TermCarriedOut(
    `${PREFIX}/carried-out/gold-for-joining-war`,
    termIs(GoldTerm),
    putAsA(JoinWarWithGift),
    new Effect((term: Term): void =>
      payForCall(
        dependencies,
        term.from(),
        term.to(),
        (term as GoldTerm).amount()
      )
    )
  ),

  // In an exchange of knowledge, each player picks what it learns.
  new TermPicked(
    `${PREFIX}/picked/exchange-knowledge`,
    new Criterion(
      (
        open: OpenTerm,
        choices: Term[],
        deal: Deal,
        putAs: DataObject | null
      ): boolean => putAs instanceof ExchangeKnowledge
    ),
    new Effect(
      async (
        open: OpenTerm,
        choices: Term[],
        deal: Deal,
        putAs: DataObject | null
      ): Promise<Term | null> => {
        const advances = choices as AdvanceTerm[],
          picked = await pickAdvance(
            dependencies,
            open.filledBy(),
            advances.map((term) => term.advance()),
            (putAs as ExchangeKnowledge).answering()!
          );

        return advances.find((term) => term.advance() === picked) ?? null;
      }
    )
  ),
];

// The rule `id` as it was, but for a deal put as any of `types`.
const except = <T extends TermCarriedOut | TermValid>(
  game: Game,
  RuleType: new (...args: any[]) => T,
  id: string,
  ...types: ProposalType[]
): void => {
  const rule = game.rules.getById(id)!;

  game.rules.replace(
    id,
    new RuleType(
      id,
      new Criterion(
        (term: Term, deal: Deal, putAs: DataObject | null): boolean =>
          !types.some((type) => putAs instanceof type) &&
          rule.validate(term, deal, putAs)
      ),
      new Effect((term: Term, deal: Deal, putAs: DataObject | null) =>
        rule.process(term, deal, putAs)
      )
    )
  );
};

/**
 * The terms themselves, in `game`: their own packages' rules, registered here for a game that hasn't got them (importing
 *  those packages registers them in the default one), but for what Civilization's leaders do otherwise.
 */
export const register = (game: Game, dependencies: Dependencies): void => {
  (
    [
      ['base-deal-term-advance:valid', registerAdvance],
      ['base-deal-term-end-treaty:valid', registerEndTreaty],
      ['base-deal-term-gold:valid', registerGold],
      ['base-deal-term-peace:order', registerPeace],
    ] as [string, (game: Game) => void][]
  ).forEach(([id, registerTerm]): void => {
    if (game.rules.getById(id) === null) {
      registerTerm(game);
    }
  });

  // What was asked or offered is what changes hands, whatever the payer has by then: a leader calling for help may offer
  //  more than it has.
  except(
    game,
    TermValid,
    'base-deal-term-gold:valid',
    DemandTribute,
    JoinWarWithGift,
    OfferPeaceWithGift
  );
  except(
    game,
    TermCarriedOut,
    'base-deal-term-gold:carried-out',
    JoinWarWithGift
  );

  // Agreed to, the rest happens all the same where the advance has been learnt, or that peace has ended, since.
  except(
    game,
    TermValid,
    'base-deal-term-advance:valid',
    DemandTribute,
    OfferPeaceWithGift
  );
  except(
    game,
    TermValid,
    'base-deal-term-end-treaty:valid',
    CancelTreaty,
    JoinWar
  );

  game.rules.register(...getRules(dependencies));
};

export default register;
