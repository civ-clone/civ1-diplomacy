"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FoughtRecord = void 0;
const RelationRecord_1 = require("@civ-clone/core-diplomacy/Records/RelationRecord");
/**
 * That `fighter`'s units have fought `foe`'s since it was last cleared: civd's `treaties[fighter][foe] & 0x20`, set
 *  both ways by every battle (`BATTLE.C` ~145) and read by a leader's call to war (`lib/warCall`,
 *  civ-clone/web-renderer#1788). Kept in the `InteractionRegistry` so it's saved.
 */
class FoughtRecord extends RelationRecord_1.default {
    constructor(fighter, foe, ...args) {
        super(fighter, foe, ...args);
    }
    fighter() {
        return this.players()[0];
    }
    foe() {
        return this.players()[1];
    }
    value() {
        return 1;
    }
}
exports.FoughtRecord = FoughtRecord;
exports.default = FoughtRecord;
//# sourceMappingURL=FoughtRecord.js.map