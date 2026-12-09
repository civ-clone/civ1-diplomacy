"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WarCall = void 0;
const RelationRecord_1 = require("@civ-clone/core-diplomacy/Records/RelationRecord");
/**
 * A leader's call to a person to declare war on `against`, with `gold` if it pays for it (civd `DIPLOMAC.C` ~66-114,
 *  civ-clone/web-renderer#1788; `lib/warCall`). Made at the leader's turn start with no `negotiation`, it waits for
 *  the leader's next audience with the person; that audience then takes it up, and it's made again naming it. Kept
 *  in the `InteractionRegistry` so it's saved: the meeting clock reads it for as long as the game lasts (`lib/clock`).
 */
class WarCall extends RelationRecord_1.default {
    constructor(caller, person, against, gold, negotiation, ...args) {
        super(caller, person, ...args);
        this._against = against;
        this._gold = gold;
        this._negotiation = negotiation;
        this.addKey('against', 'gold', 'negotiation');
    }
    against() {
        return this._against;
    }
    caller() {
        return this.players()[0];
    }
    // The gold the caller pays for the call (civd's "*HELPME"); none for a call to a crusade ("*CRUSADE").
    gold() {
        return this._gold;
    }
    // The audience the call was made in; null while it waits for one.
    negotiation() {
        return this._negotiation;
    }
    person() {
        return this.players()[1];
    }
    value() {
        return 1;
    }
}
exports.WarCall = WarCall;
exports.default = WarCall;
//# sourceMappingURL=WarCall.js.map