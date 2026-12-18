"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.getRules = void 0;
const criteria_1 = require("@civ-clone/core-deal/criteria");
const AdvanceTerm_1 = require("@civ-clone/base-deal-term-advance/AdvanceTerm");
const CancelTreaty_1 = require("@civ-clone/library-diplomacy/Proposals/CancelTreaty");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const DemandTribute_1 = require("@civ-clone/library-diplomacy/Proposals/DemandTribute");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const EndTreatyTerm_1 = require("@civ-clone/base-deal-term-end-treaty/EndTreatyTerm");
const ExchangeKnowledge_1 = require("@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge");
const GoldTerm_1 = require("@civ-clone/base-deal-term-gold/GoldTerm");
const JoinWar_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWar");
const JoinWarWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWarWithGift");
const OfferPeaceWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift");
const carryOut_1 = require("@civ-clone/core-deal/carryOut");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const TermCarriedOut_1 = require("@civ-clone/core-deal/Rules/TermCarriedOut");
const TermInRules_1 = require("@civ-clone/core-deal/Rules/TermInRules");
const TermOrder_1 = require("@civ-clone/core-deal/Rules/TermOrder");
const TermPicked_1 = require("@civ-clone/core-deal/Rules/TermPicked");
const TermValid_1 = require("@civ-clone/core-deal/Rules/TermValid");
const warCall_1 = require("../../lib/warCall");
const exchanged_1 = require("../../lib/exchanged");
const registerRules_1 = require("@civ-clone/base-deal-term-advance/registerRules");
const registerRules_2 = require("@civ-clone/base-deal-term-end-treaty/registerRules");
const registerRules_3 = require("@civ-clone/base-deal-term-gold/registerRules");
const registerRules_4 = require("@civ-clone/base-deal-term-peace/registerRules");
const terms_1 = require("@civ-clone/base-diplomacy/lib/rules/terms");
const PREFIX = 'civ1-diplomacy:deal', 
// For a rule about a term: what its deal was put as.
putAsA = (...types) => new Criterion_1.default((term, deal, putAs) => types.some((type) => putAs instanceof type));
/**
 * What the meeting's proposals may put in a deal (`base-diplomacy`'s `meetingDeals`): gold, an advance, peace and the end
 *  of a peace, and how each is given.
 */
const getRules = (dependencies) => [
    ...[
        ['gold', GoldTerm_1.default],
        ['advance', AdvanceTerm_1.default],
        ['peace', PeaceTerm_1.default],
        ['end-treaty', EndTreatyTerm_1.default],
    ].map(([name, kind]) => new TermInRules_1.default(`${PREFIX}/in-rules/${name}`, (0, criteria_1.kindIs)(kind), new Effect_1.default(() => true))),
    ...(0, terms_1.default)(PREFIX, dependencies),
    // What a leader gives for peace, or for joining its war, is handed over before the peace is made.
    new TermOrder_1.default(`${PREFIX}/order/gifts-first`, new Criterion_1.default((term) => term instanceof GoldTerm_1.default || term instanceof AdvanceTerm_1.default), putAsA(OfferPeaceWithGift_1.default, JoinWarWithGift_1.default), new Effect_1.default(() => carryOut_1.Order.Treaty - 1)),
    new TermCarriedOut_1.default(`${PREFIX}/carried-out/gold-for-joining-war`, (0, criteria_1.termIs)(GoldTerm_1.default), putAsA(JoinWarWithGift_1.default), new Effect_1.default((term) => (0, warCall_1.payForCall)(dependencies, term.from(), term.to(), term.amount()))),
    // In an exchange of knowledge, each player picks what it learns.
    new TermPicked_1.default(`${PREFIX}/picked/exchange-knowledge`, new Criterion_1.default((open, choices, deal, putAs) => putAs instanceof ExchangeKnowledge_1.default), new Effect_1.default(async (open, choices, deal, putAs) => {
        var _a;
        const advances = choices, picked = await (0, exchanged_1.pickAdvance)(dependencies, open.filledBy(), advances.map((term) => term.advance()), putAs.answering());
        return (_a = advances.find((term) => term.advance() === picked)) !== null && _a !== void 0 ? _a : null;
    })),
];
exports.getRules = getRules;
// The rule `id` as it was, but for a deal put as any of `types`.
const except = (game, RuleType, id, ...types) => {
    const rule = game.rules.getById(id);
    game.rules.replace(id, new RuleType(id, new Criterion_1.default((term, deal, putAs) => !types.some((type) => putAs instanceof type) &&
        rule.validate(term, deal, putAs)), new Effect_1.default((term, deal, putAs) => rule.process(term, deal, putAs))));
};
/**
 * The terms themselves, in `game`: their own packages' rules, registered here for a game that hasn't got them (importing
 *  those packages registers them in the default one), but for what Civilization's leaders do otherwise.
 */
const register = (game, dependencies) => {
    [
        ['base-deal-term-advance:valid', registerRules_1.register],
        ['base-deal-term-end-treaty:valid', registerRules_2.register],
        ['base-deal-term-gold:valid', registerRules_3.register],
        ['base-deal-term-peace:order', registerRules_4.register],
    ].forEach(([id, registerTerm]) => {
        if (game.rules.getById(id) === null) {
            registerTerm(game);
        }
    });
    // What was asked or offered is what changes hands, whatever the payer has by then: a leader calling for help may offer
    //  more than it has.
    except(game, TermValid_1.default, 'base-deal-term-gold:valid', DemandTribute_1.default, JoinWarWithGift_1.default, OfferPeaceWithGift_1.default);
    except(game, TermCarriedOut_1.default, 'base-deal-term-gold:carried-out', JoinWarWithGift_1.default);
    // Agreed to, the rest happens all the same where the advance has been learnt, or that peace has ended, since.
    except(game, TermValid_1.default, 'base-deal-term-advance:valid', DemandTribute_1.default, OfferPeaceWithGift_1.default);
    except(game, TermValid_1.default, 'base-deal-term-end-treaty:valid', CancelTreaty_1.default, JoinWar_1.default);
    game.rules.register(...(0, exports.getRules)(dependencies));
};
exports.register = register;
exports.default = exports.register;
//# sourceMappingURL=terms.js.map