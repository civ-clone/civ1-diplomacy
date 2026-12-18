"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const declareWar_1 = require("../../lib/declareWar");
const Accept_1 = require("@civ-clone/core-diplomacy/Proposal/Accept");
const Acknowledge_1 = require("@civ-clone/core-diplomacy/Proposal/Acknowledge");
const AdvanceTerm_1 = require("@civ-clone/base-deal-term-advance/AdvanceTerm");
const CancelTreaty_1 = require("@civ-clone/library-diplomacy/Proposals/CancelTreaty");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const DemandTribute_1 = require("@civ-clone/library-diplomacy/Proposals/DemandTribute");
const Dialogue_1 = require("@civ-clone/core-diplomacy/Negotiation/Dialogue");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const ExchangeKnowledge_1 = require("@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge");
const JoinWar_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWar");
const JoinWarWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWarWithGift");
const OfferPeace_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeace");
const OfferPeaceWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift");
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const Resolved_1 = require("@civ-clone/core-diplomacy/Rules/Proposal/Resolved");
const Vendetta_1 = require("@civ-clone/library-diplomacy/Declarations/Vendetta");
const holds_1 = require("@civ-clone/library-diplomacy/lib/holds");
const Never_1 = require("@civ-clone/core-diplomacy/Expiries/Never");
const declareWar_2 = require("../../lib/declareWar");
const knowledge_1 = require("@civ-clone/base-diplomacy/lib/knowledge");
const meeting_1 = require("@civ-clone/base-diplomacy/lib/meeting");
const warCall_1 = require("../../lib/warCall");
const exchanged_1 = require("../../lib/exchanged");
const withdraw_1 = require("../../lib/withdraw");
// What each answer in a meeting means (`Rules/Negotiation/step`). What an accepted proposal gives is its deal's, given by
//  the time these rules hear of it (`Rules/Deal/terms`). One that put no deal, as a proposal in a game saved before there
//  were any, has it given here.
const getRules = (dependencies, random) => {
    const { playerResearchRegistry, ruleRegistry } = dependencies, accepted = (ProposalType) => new Criterion_1.default((resolution, proposal) => resolution instanceof Accept_1.default && proposal instanceof ProposalType), acknowledged = (...keys) => new Criterion_1.default((resolution, proposal) => resolution instanceof Acknowledge_1.default &&
        proposal instanceof Dialogue_1.default &&
        keys.some((key) => proposal.key() === key || proposal.key().startsWith(`${key}.`)));
    // What was given as `proposal` was accepted, or `null` if it put no deal.
    const given = (proposal) => proposal.settled();
    return [
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/peace', accepted(OfferPeace_1.default), new Effect_1.default(async (resolution, proposal) => {
            if (given(proposal) === null) {
                if (proposal instanceof OfferPeaceWithGift_1.default) {
                    proposal
                        .gifts()
                        .forEach((gift) => (0, knowledge_1.give)(dependencies, gift, proposal.by(), resolution.by()));
                }
                (0, declareWar_1.makePeace)(dependencies, proposal.by(), resolution.by());
            }
            // On Chieftain, the computer player's units leave the person's cities alone (`lib/withdraw`): whenever the
            //  offer is accepted, as in Civ1, even between two already at peace.
            (0, withdraw_1.withdrawOnPeace)(dependencies, proposal.by(), resolution.by());
        })),
        // The person answers a leader's call to war (`lib/warCall`; civd `DIPLOMAC.C` ~78-108,
        //  civ-clone/web-renderer#1788): the two make peace, the person's peace with the leader's enemy ends, as a
        //  cancelled treaty does (`accord`), and the enemy won't forget it. The leader pays any gold it offered, as much as
        //  it has, and the person gets all of it.
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/join-war', new Criterion_1.default((resolution, proposal) => resolution instanceof Accept_1.default &&
            proposal instanceof JoinWar_1.default &&
            (0, warCall_1.warCallIn)(dependencies, (0, meeting_1.negotiationOf)(proposal)) !== null), new Effect_1.default(async (resolution, proposal) => {
            const caller = proposal.by(), person = resolution.by(), enemy = proposal.against();
            // Only the relation changes (`relation_set`): the caller's units near the person's cities stay, as a peace
            //  made in an audience would withdraw them (`make_peace`, `AUDIENCE.C` ~773-789).
            if (given(proposal) === null) {
                if (proposal instanceof JoinWarWithGift_1.default) {
                    (0, warCall_1.payForCall)(dependencies, caller, person, proposal.gift().value());
                }
                (0, declareWar_1.makePeace)(dependencies, caller, person);
                (0, declareWar_2.activeDeclarations)(dependencies, Peace_1.default, person, enemy).forEach((peace) => peace.expire(person));
            }
            (0, warCall_1.forgetFought)(dependencies, caller, person);
            if (!(0, holds_1.hasVendetta)(enemy, person, dependencies.interactionRegistry)) {
                dependencies.interactionRegistry.register(new Vendetta_1.default(enemy, person, new Never_1.default(), ruleRegistry));
            }
        })),
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/tribute', accepted(DemandTribute_1.default), new Effect_1.default(async (resolution, proposal) => {
            if (given(proposal) === null) {
                (0, knowledge_1.give)(dependencies, proposal.tribute(), resolution.by(), proposal.by());
            }
            (0, meeting_1.calm)(proposal);
        })),
        // The other player cancels its treaty with the computer player's enemy, who won't forget it. Half the time the
        //  computer player then waives its tribute (L853-930).
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/cancel-treaty', accepted(CancelTreaty_1.default), new Effect_1.default(async (resolution, proposal) => {
            const enemy = proposal.with(), meeting = (0, meeting_1.knownMeeting)((0, meeting_1.negotiationOf)(proposal));
            if (given(proposal) === null) {
                (0, declareWar_2.activeDeclarations)(dependencies, Peace_1.default, resolution.by(), enemy).forEach((peace) => peace.expire(resolution.by()));
            }
            if (!(0, holds_1.hasVendetta)(enemy, resolution.by(), dependencies.interactionRegistry)) {
                dependencies.interactionRegistry.register(new Vendetta_1.default(enemy, resolution.by(), new Never_1.default(), ruleRegistry));
            }
            (0, meeting_1.calm)(proposal);
            if (meeting !== null && random() < 0.5) {
                meeting.stance.tribute = 0;
            }
        })),
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/exchange-knowledge', accepted(ExchangeKnowledge_1.default), new Effect_1.default(async (resolution, proposal) => {
            const exchanged = given(proposal);
            if (exchanged !== null) {
                exchanged.terms().forEach((term) => {
                    if (term instanceof AdvanceTerm_1.default) {
                        (0, exchanged_1.recordTaken)(proposal, term.to(), term.advance());
                    }
                });
            }
            else {
                // `resolution.by()` agreed to the exchange; each side picks what it takes.
                const [by, other] = [resolution.by(), resolution.for()[0]], choose = (player, from) => (0, exchanged_1.pickAdvance)(dependencies, player, (0, knowledge_1.advancesLacked)(dependencies, from, player).map((advance) => advance.sourceClass()), resolution), byAdvance = await choose(by, other), otherAdvance = await choose(other, by);
                playerResearchRegistry.getByPlayer(by).addAdvance(byAdvance);
                playerResearchRegistry.getByPlayer(other).addAdvance(otherAdvance);
                (0, exchanged_1.recordTaken)(proposal, by, byAdvance);
                (0, exchanged_1.recordTaken)(proposal, other, otherAdvance);
            }
            (0, meeting_1.calm)(proposal);
        })),
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/declare-war', acknowledged('declare-war', 'computer.war'), new Effect_1.default(async (resolution, proposal) => (0, declareWar_1.declareWar)(dependencies, proposal.by(), resolution.by()))),
        // The other player's senate signs the peace it refused (`meetingSteps`' `overruled`; civd `AUDIENCE.C` ~409, "You
        //  are overruled by the Senate. Treaty signed.", then `make_peace(civ)`). civ-clone/web-renderer#133.
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/overruled', acknowledged('overruled'), new Effect_1.default(async (resolution, proposal) => {
            (0, declareWar_1.makePeace)(dependencies, proposal.by(), resolution.by());
            (0, withdraw_1.withdrawOnPeace)(dependencies, proposal.by(), resolution.by());
        })),
        // Two computer players make peace, each giving the other an advance first if both have one to give
        //  (`Segment_2517.cs` `F0_2517_0cef`).
        new Resolved_1.default('civ1-diplomacy:proposal/resolved/computer-peace', acknowledged('computer.peace'), new Effect_1.default(async (resolution, proposal) => {
            const [player, other] = [proposal.by(), resolution.by()], theirs = (0, knowledge_1.advancesLacked)(dependencies, other, player), ours = (0, knowledge_1.advancesLacked)(dependencies, player, other);
            if (theirs.length > 0 && ours.length > 0) {
                (0, knowledge_1.give)(dependencies, theirs[theirs.length - 1], other, player);
                (0, knowledge_1.give)(dependencies, ours[ours.length - 1], player, other);
            }
            (0, declareWar_1.makePeace)(dependencies, player, other);
        })),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=resolved.js.map