"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mayDemand = exports.lastMet = void 0;
const Accept_1 = require("@civ-clone/core-diplomacy/Proposal/Accept");
const Acknowledge_1 = require("@civ-clone/core-diplomacy/Proposal/Acknowledge");
const DemandTribute_1 = require("@civ-clone/library-diplomacy/Proposals/DemandTribute");
const Dialogue_1 = require("@civ-clone/core-diplomacy/Negotiation/Dialogue");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const JoinWar_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWar");
const JoinWarWithGift_1 = require("@civ-clone/library-diplomacy/Proposals/JoinWarWithGift");
const Negotiation_1 = require("@civ-clone/core-diplomacy/Negotiation");
const OfferPeace_1 = require("@civ-clone/library-diplomacy/Proposals/OfferPeace");
const OpenedTalks_1 = require("@civ-clone/base-diplomacy/OpenedTalks");
const PeaceTerm_1 = require("@civ-clone/base-deal-term-peace/PeaceTerm");
const ProposeDeal_1 = require("@civ-clone/core-diplomacy/Negotiation/ProposeDeal");
const RestartsClock_1 = require("../Rules/Negotiation/RestartsClock");
// v474.05's `last_met_turn` for a computer player and the person it meets (civd `GLOBALS.C`), worked out from the two
//  players' meetings, and which of them were a Diplomat's audience (`DiplomatAudience`), so that the clock itself need
//  not be saved. Each meeting writes it, in the order things happen in it:
//
//  - the meeting itself, the turn it's held (civd `AUDIENCE.C` ~78);
//  - a peace made in it, accepted, re-accepted or signed by a senate, 16 turns on (`make_peace`, ~406);
//  - tribute the person demanded and was paid, the turn it's held (~557);
//  - a leader's call to war with no gold, accepted, 16 turns on (`DIPLOMAC.C` ~106; `lib/warCall`).
//
// The next meeting is due 16 turns after it (civd `DIPLOMAC.C` ~192), and the person may demand tribute in a meeting
//  only 16 turns after it stood as the meeting began (~536; civ-clone/web-renderer#1790).
//
// A meeting writes its turn only where the `RestartsClock` rules say so: a Diplomat's audience doesn't, as in v474.05
//  (~78: only `mode == 0`; civ-clone/web-renderer#1797), though a peace made in one, or tribute paid in one, does; nor
//  does a call to war (civ-clone/web-renderer#1788).
//
// `null` when the two haven't met, or hadn't before `before`.
const lastMet = (dependencies, player, other, before = null) => {
    const negotiations = dependencies.interactionRegistry
        .getByPlayers(player, other)
        .filter((interaction) => interaction instanceof Negotiation_1.default)
        // In the order they were held: a stable sort keeps a turn's meetings in the order they were registered.
        .sort((a, b) => a.when() - b.when()), until = before === null ? negotiations.length : negotiations.indexOf(before);
    return negotiations
        .slice(0, until === -1 ? negotiations.length : until)
        .reduce((clock, negotiation) => {
        const turn = negotiation.when(), players = negotiation.players(), 
        // The person comes first in talks they opened.
        leader = players[negotiation instanceof OpenedTalks_1.default ? 1 : 0], restarts = dependencies.ruleRegistry
            .process(RestartsClock_1.default, negotiation)
            .every((answer) => answer);
        return negotiation.interactions().reduce((clock, action) => {
            var _a;
            if (action instanceof Accept_1.default) {
                const proposal = action.proposal();
                // A crusade, a call to war with no gold (`lib/warCall`; civd `DIPLOMAC.C` ~106).
                if (proposal instanceof OfferPeace_1.default ||
                    // Or one on any deal an add-on lets the person put, in talks they opened or the leader's own. A call to
                    //  war has a rule of its own below, and one it pays for doesn't move the clock.
                    (proposal instanceof ProposeDeal_1.default &&
                        !(proposal instanceof JoinWar_1.default) &&
                        (
                        // What was carried out, so one that lapsed as it was accepted made no peace.
                        (_a = proposal
                            .settled()) === null || _a === void 0 ? void 0 : _a.terms().some((term) => term instanceof PeaceTerm_1.default))) ||
                    (proposal instanceof JoinWar_1.default &&
                        !(proposal instanceof JoinWarWithGift_1.default) &&
                        proposal.by() === leader)) {
                    return turn + 16;
                }
                if (proposal instanceof DemandTribute_1.default &&
                    proposal.by() !== leader &&
                    proposal.tribute() instanceof Gold_1.default &&
                    proposal.tribute().value() > 0) {
                    return turn;
                }
            }
            if (action instanceof Acknowledge_1.default &&
                action.proposal() instanceof Dialogue_1.default &&
                action.proposal().key() === 'overruled') {
                return turn + 16;
            }
            return clock;
        }, restarts ? turn : clock);
    }, null);
};
exports.lastMet = lastMet;
// Whether the person may demand tribute in `negotiation`, 16 turns after the clock stood as it began; before the two
//  have met, after v474.05's -1, from the 16th turn (civ-clone/web-renderer#1790).
const mayDemand = (dependencies, negotiation) => {
    var _a;
    const [player, other] = negotiation.players(), clock = (_a = (0, exports.lastMet)(dependencies, player, other, negotiation)) !== null && _a !== void 0 ? _a : 0;
    return dependencies.turn.value() - clock >= 16;
};
exports.mayDemand = mayDemand;
exports.default = exports.lastMet;
//# sourceMappingURL=clock.js.map