"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiplomatAudience = void 0;
const Interaction_1 = require("@civ-clone/core-diplomacy/Interaction");
/**
 * That `negotiation` was the audience a person's Diplomat asked the leader for, not a meeting at a border (civd
 *  `AUDIENCE.C`'s `mode` 1; `lib/audience`). Kept in the `InteractionRegistry` so it's saved: the meeting clock reads
 *  it for as long as the game lasts (`lib/clock`, civ-clone/web-renderer#1797).
 */
class DiplomatAudience extends Interaction_1.default {
    constructor(host, asker, negotiation, ...args) {
        super(host, asker, ...args);
        this._negotiation = negotiation;
        this.addKey('negotiation');
    }
    negotiation() {
        return this._negotiation;
    }
}
exports.DiplomatAudience = DiplomatAudience;
exports.default = DiplomatAudience;
//# sourceMappingURL=DiplomatAudience.js.map