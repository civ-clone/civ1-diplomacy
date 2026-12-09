"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.audienceRecordOf = exports.wasAudience = exports.diplomatAudience = exports.audienceAsked = void 0;
const DiplomatAudience_1 = require("../Records/DiplomatAudience");
const requests = new WeakMap(), audiences = new WeakMap(), recorded = new WeakMap();
const pending = (dependencies) => {
    var _a;
    const turn = dependencies.turn.value(), current = ((_a = requests.get(dependencies.interactionRegistry)) !== null && _a !== void 0 ? _a : []).filter((request) => request.turn === turn);
    requests.set(dependencies.interactionRegistry, current);
    return current;
};
/** `asker`'s Diplomat has asked to meet `host`'s leader. Asked twice before the talks, it is still one audience. */
const audienceAsked = (dependencies, asker, host) => {
    const current = pending(dependencies);
    if (current.some((request) => request.asker === asker && request.host === host)) {
        return;
    }
    current.push({ asker, host, turn: dependencies.turn.value() });
};
exports.audienceAsked = audienceAsked;
/**
 * Whether `negotiation`, a meeting the computer player leads, is the audience the other player's Diplomat asked for.
 *  Settled the first time it's asked of a negotiation, which takes the request up, and the same from then on.
 */
const diplomatAudience = (dependencies, negotiation) => {
    const known = audiences.get(negotiation);
    if (known !== undefined) {
        return known;
    }
    // Settled before, in a game since saved and loaded.
    if ((0, exports.audienceRecordOf)(dependencies, negotiation) !== null) {
        audiences.set(negotiation, true);
        return true;
    }
    const [host, asker] = negotiation.players(), current = pending(dependencies), index = current.findIndex((request) => request.asker === asker && request.host === host);
    if (index !== -1) {
        current.splice(index, 1);
        dependencies.interactionRegistry.register(new DiplomatAudience_1.default(host, asker, negotiation, dependencies.ruleRegistry, dependencies.turn));
    }
    audiences.set(negotiation, index !== -1);
    return index !== -1;
};
exports.diplomatAudience = diplomatAudience;
/**
 * Whether `negotiation`, a meeting held and registered, was a Diplomat's audience, as its record says. Kept once known:
 *  the record is registered as the meeting begins, before the meeting itself, and never removed, so the answer for a
 *  meeting in the history doesn't change, and the meeting clock needn't search for it again each time it's worked out.
 */
const wasAudience = (dependencies, negotiation) => {
    const known = recorded.get(negotiation);
    if (known !== undefined) {
        return known;
    }
    const answer = (0, exports.audienceRecordOf)(dependencies, negotiation) !== null;
    recorded.set(negotiation, answer);
    return answer;
};
exports.wasAudience = wasAudience;
/** The record that `negotiation` was a Diplomat's audience, if it was one. */
const audienceRecordOf = (dependencies, negotiation) => {
    var _a;
    return (_a = dependencies.interactionRegistry
        .getByPlayers(...negotiation.players())
        .find((interaction) => interaction instanceof DiplomatAudience_1.default &&
        interaction.negotiation() === negotiation)) !== null && _a !== void 0 ? _a : null;
};
exports.audienceRecordOf = audienceRecordOf;
exports.default = exports.diplomatAudience;
//# sourceMappingURL=audience.js.map