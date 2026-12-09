"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const audience_1 = require("../../lib/audience");
const RuleIds_1 = require("../../RuleIds");
const RestartsClock_1 = require("./RestartsClock");
// A meeting at a border sets the meeting clock to its turn, and a Diplomat's audience doesn't (civd `AUDIENCE.C` ~78:
//  `if (mode == 0) last_met_turn[civ] = turn_tick;`; civ-clone/web-renderer#1797). A peace made in an audience, or
//  tribute paid in one, still sets it.
const getRules = (dependencies) => [
    new RestartsClock_1.default(RuleIds_1.RESTARTS_CLOCK_RULE, new Criterion_1.default((negotiation) => (0, audience_1.audienceRecordOf)(dependencies, negotiation) !== null), new Effect_1.default(() => false)),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=restarts-clock.js.map