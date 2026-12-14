"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = void 0;
// Moved to base-diplomacy-interaction-contact, for Civilization II's rules too (civ-clone/web-renderer#2042).
__exportStar(require("@civ-clone/base-diplomacy-interaction-contact/sightings"), exports);
var sightings_1 = require("@civ-clone/base-diplomacy-interaction-contact/sightings");
Object.defineProperty(exports, "default", { enumerable: true, get: function () { return sightings_1.default; } });
//# sourceMappingURL=sightings.js.map