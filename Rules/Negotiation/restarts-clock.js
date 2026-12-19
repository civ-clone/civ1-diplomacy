"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const audience_1 = require("../../lib/audience");
const warCall_1 = require("../../lib/warCall");
const RuleIds_1 = require("../../RuleIds");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const personLed_1 = require("@civ-clone/base-diplomacy/lib/personLed");
const RestartsClock_1 = require("./RestartsClock");
// A meeting at a border sets the meeting clock to its turn, and a Diplomat's audience doesn't (civd `AUDIENCE.C` ~78:
//  `if (mode == 0) last_met_turn[civ] = turn_tick;`; civ-clone/web-renderer#1797). A peace made in an audience, or
//  tribute paid in one, still sets it. Nor does a leader's call to war, held apart from `AUDIENCE.C` (`DIPLOMAC.C`
//  ~66-114; civ-clone/web-renderer#1788), though a crusade accepted in one sets it 16 turns on (`lib/clock`). Nor do talks a person opens, which
//  Civilization has none of, so a leader still comes when it would have.
const getRules = (dependencies) => [
    new RestartsClock_1.default(RuleIds_1.RESTARTS_CLOCK_RULE, new Criterion_1.default((negotiation) => (0, audience_1.wasAudience)(dependencies, negotiation) ||
        (0, personLed_1.personLed)((player) => (0, isHuman_1.default)(player, dependencies.clientRegistry), negotiation) ||
        (0, warCall_1.warCallIn)(dependencies, negotiation) !== null), new Effect_1.default(() => false)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=restarts-clock.js.map