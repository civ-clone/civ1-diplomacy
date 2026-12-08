"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = exports.DIPLOMAT_AUDIENCE_RULE = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const LeaderMet_1 = require("@civ-clone/base-unit-action-meet-with-leader/Rules/LeaderMet");
const audience_1 = require("../../lib/audience");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
exports.DIPLOMAT_AUDIENCE_RULE = 'civ1-diplomacy:unit/leader-met/audience';
// The meeting a person's Diplomat asks a computer player's leader for is an audience (`lib/audience`), which v474.05
//  holds differently from a meeting at a border (civd `AUDIENCE.C`'s `mode`, civ-clone/web-renderer#1746): a hostile
//  leader throws the Diplomat out and declares war, whatever the two had (~370), and a leader at peace offers the
//  peace again, so that refusing it, with no Senate to overrule the refusal, ends it (~392-415).
//
// Its own rule so a rule set can take its place: without it a Diplomat's meeting is held as any other.
const getRules = (dependencies) => [
    new LeaderMet_1.default(exports.DIPLOMAT_AUDIENCE_RULE, new Criterion_1.default((unit, player) => (0, isHuman_1.default)(unit.player(), dependencies.clientRegistry) &&
        !(0, isHuman_1.default)(player, dependencies.clientRegistry)), new Effect_1.default((unit, player) => (0, audience_1.audienceAsked)(dependencies, unit.player(), player))),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=leader-met.js.map