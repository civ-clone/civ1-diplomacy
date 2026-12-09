"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RestartsClock = void 0;
const Rule_1 = require("@civ-clone/core-rule/Rule");
// Whether a meeting held sets the meeting clock to its turn (`lib/clock`, civ-clone/web-renderer#1797). Every answer
//  must be true; with none, every meeting does.
class RestartsClock extends Rule_1.default {
}
exports.RestartsClock = RestartsClock;
exports.default = RestartsClock;
//# sourceMappingURL=RestartsClock.js.map