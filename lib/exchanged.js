"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pickAdvance = exports.takenBy = exports.recordTaken = void 0;
const ChoiceMeta_1 = require("@civ-clone/core-client/ChoiceMeta");
var exchanged_1 = require("@civ-clone/base-diplomacy/lib/exchanged");
Object.defineProperty(exports, "recordTaken", { enumerable: true, get: function () { return exchanged_1.recordTaken; } });
Object.defineProperty(exports, "takenBy", { enumerable: true, get: function () { return exchanged_1.takenBy; } });
/** Asks `player` which of `advances` to learn, in the exchange of knowledge `accept` agrees to. */
const pickAdvance = (dependencies, player, advances, accept) => dependencies.clientRegistry
    .getByPlayer(player)
    .chooseFromList(new ChoiceMeta_1.default(advances, 'diplomacy.exchange-knowledge', accept));
exports.pickAdvance = pickAdvance;
//# sourceMappingURL=exchanged.js.map