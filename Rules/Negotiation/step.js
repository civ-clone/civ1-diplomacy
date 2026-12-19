"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.stepNumbers = void 0;
const meetingSteps_1 = require("@civ-clone/base-diplomacy/lib/meetingSteps");
const AdvanceTaken_1 = require("../../Dialogues/AdvanceTaken");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Step_1 = require("@civ-clone/core-diplomacy/Rules/Negotiation/Step");
const audience_1 = require("../../lib/audience");
const clock_1 = require("../../lib/clock");
const meetingDeals_1 = require("@civ-clone/base-diplomacy/lib/meetingDeals");
const meeting_1 = require("../../lib/meeting");
const RuleIds_1 = require("../../RuleIds");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const standing_1 = require("../../lib/standing");
const exchanged_1 = require("../../lib/exchanged");
const warCall_1 = require("../../lib/warCall");
// v474.05's numbers (OpenCivOne `MeetWithKing.cs`): knowledge is offered while the computer player knows six advances
//  or fewer, or isn't hostile (L664-822); v474.05 marks a demand made by setting the tribute to 999, so a tribute
//  above 50 provokes war at peace (L1036-1453); gold goes in fifties; a refused peace is sweetened with an advance at
//  fear 4, then with 2 × fear − 4 fifties (L1300-1453); and at a border meeting, a leader at peace that fears the
//  person above 2 says nothing but the knowledge it swaps, with no welcome and no hand-over (civd `AUDIENCE.C` ~278; civ-clone/web-renderer#1797).
exports.stepNumbers = {
    openKnowledge: 6,
    provokingTribute: 50,
    goldUnit: 50,
    advanceGiftFear: 4,
    goldGift: (fear) => 2 * fear - 4,
    quietFear: 2,
};
// A meeting between a computer player and another, as v474.05 holds one (OpenCivOne `MeetWithKing.cs`
//  `F6_0000_0000`; civ-clone/web-renderer#427). The computer player, the first of the negotiation's players, came to
//  talk. It has one thing to say at each turn, in v474.05's order, and the other player answers:
//
//  1. Its greeting, then knowledge to swap, for as long as both have something new for the other.
//  2. A call to cancel the other's treaty with its enemy; tribute in gold; failing that, an advance.
//  3. Still hostile, war: when it's provoked (at peace, with a demand made), its demand was refused, or at first
//     contact. Otherwise peace: offered, and signed all the same when the other player's senate overrules its
//     refusal (civ-clone/web-renderer#133); otherwise sweetened when it's refused (an advance, then gold, then
//     everything it has), and war if it's still refused. At peace already, it hands over to the other player, who
//     may demand tribute in turn.
//  4. In the audience a person's Diplomat asks for, a hostile leader always declares war, and a leader at peace
//     offers the peace again before it hands over (civ-clone/web-renderer#1746).
//
// A meeting a person leads isn't one of these, and has no steps here.
//
// Two computer players don't parley: they meet, and the game decides war or peace (`wouldGoToWar`).
//
// The answers on offer come in the order of `meetingSteps`' rows, the one that costs the answering player nothing first, so
//  a client taking the first takes the safe one (civ-clone/web-renderer#674): receiving the emissary, refusing a
//  demand, an exchange or a call to cancel a treaty, accepting peace, and leaving rather than demanding in turn.
//
// Nothing here changes the meeting: what has been said so far is read from the negotiation, so the steps can be
//  asked for as often as a client likes. What each proposal gives is its deal's (`Rules/Deal/terms`), and what an answer
//  means is in `Rules/Proposal/resolved`.
const getRules = (dependencies, random) => (0, meetingSteps_1.meetingSteps)(dependencies, {
    // None of this is for talks a person opens with a computer player, which an add-on may allow (`MayOpenTalks`).
    isHuman: (player) => (0, isHuman_1.default)(player, dependencies.clientRegistry),
    // Whether it's a Diplomat's audience is settled as the meeting is first worked out, so that the request is
    //  taken up by this negotiation and no later one.
    meeting: (negotiation) => {
        (0, audience_1.diplomatAudience)(dependencies, negotiation);
        return (0, meeting_1.meetingFor)(dependencies, negotiation, random);
    },
    // civd `AUDIENCE.C`'s `mode` (`lib/audience`, `Rules/Unit/leader-met`).
    envoyAudience: (negotiation) => (0, audience_1.diplomatAudience)(dependencies, negotiation),
    hasSenate: (player) => (0, standing_1.republican)(dependencies, player),
    // civd `AUDIENCE.C` ~536: the demand is greyed until 16 turns after the two last met (`lib/clock`).
    mayDemand: (negotiation) => (0, clock_1.mayDemand)(dependencies, negotiation),
    // civd `DIPLOMAC.C` ~66-114: a leader's call to war, held for nothing else (`lib/warCall`,
    //  civ-clone/web-renderer#1788).
    warCall: (negotiation) => (0, warCall_1.warCallTerms)(dependencies, negotiation),
    // civd `AUDIENCE.C` ~408: `else if (civ_gov[civnow] >= 4)`, a Republic or a Democracy that turns the peace down.
    overruled: (player) => (0, standing_1.republican)(dependencies, player),
    // civd `AUDIENCE.C` `closing:`: with a treaty in place and the leader not hostile, the audience goes on to its
    //  welcome and the reply menu, whether the treaty is an old one or was signed a moment ago.
    carriesOnAfterPeace: true,
    // What each proposal has the two give, which `Rules/Deal/terms` gives as it's accepted.
    deals: (0, meetingDeals_1.meetingDeals)(dependencies),
    advanceTaken: (player, advance, negotiation) => new AdvanceTaken_1.default(player, advance, negotiation, dependencies.ruleRegistry),
    takenBy: exchanged_1.takenBy,
}, exports.stepNumbers).map(([applies, next], index) => new Step_1.default(`${RuleIds_1.MEETING_STEP_RULE}/${index}`, new Criterion_1.default((negotiation) => applies(negotiation) && next(negotiation) !== null), new Effect_1.default((negotiation) => next(negotiation))));
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=step.js.map