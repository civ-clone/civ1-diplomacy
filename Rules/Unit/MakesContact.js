"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = exports.MakesContact = void 0;
// The other players `unit` makes contact with where it stands (`lib/contact`): every rule's players, together. Which
//  they are is for a rule set to say: civ1-diplomacy's are v474.05's (`Rules/Unit/makes-contact`), and an add-on may
//  add to them. The rule is library-diplomacy's, so that any rule set can ask it and an add-on's rules count in each.
var MakesContact_1 = require("@civ-clone/library-diplomacy/Rules/Unit/MakesContact");
Object.defineProperty(exports, "MakesContact", { enumerable: true, get: function () { return MakesContact_1.MakesContact; } });
Object.defineProperty(exports, "default", { enumerable: true, get: function () { return MakesContact_1.default; } });
//# sourceMappingURL=MakesContact.js.map