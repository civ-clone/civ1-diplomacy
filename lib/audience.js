"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.diplomatAudience = exports.audienceAsked = void 0;
const requests = new WeakMap(), audiences = new WeakMap();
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
    const [host, asker] = negotiation.players(), current = pending(dependencies), index = current.findIndex((request) => request.asker === asker && request.host === host);
    if (index !== -1) {
        current.splice(index, 1);
    }
    audiences.set(negotiation, index !== -1);
    return index !== -1;
};
exports.diplomatAudience = diplomatAudience;
exports.default = exports.diplomatAudience;
//# sourceMappingURL=audience.js.map