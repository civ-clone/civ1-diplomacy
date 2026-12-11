"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Moved_1 = require("@civ-clone/core-unit/Rules/Moved");
const CityRegistry_1 = require("@civ-clone/core-city/CityRegistry");
const InteractionRegistry_1 = require("@civ-clone/core-diplomacy/InteractionRegistry");
const UnitRegistry_1 = require("@civ-clone/core-unit/UnitRegistry");
const contact_1 = require("../../lib/contact");
const PlayerRegistry_1 = require("@civ-clone/core-player/PlayerRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Turn_1 = require("@civ-clone/core-turn-based-game/Turn");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
// A unit that has moved looks round, and makes contact with whoever the rules have it make contact with
//  (`MakesContact`, civd `CONTROL.C` ~945).
//
// Takes the game's registries, or, as it did before (for callers not yet moved on), an interaction registry and a unit
//  registry, with the rest the defaults.
const getRules = (supplied = InteractionRegistry_1.instance, unitRegistry = UnitRegistry_1.instance) => {
    const dependencies = supplied instanceof InteractionRegistry_1.default
        ? {
            cityRegistry: CityRegistry_1.instance,
            interactionRegistry: supplied,
            playerRegistry: PlayerRegistry_1.instance,
            ruleRegistry: RuleRegistry_1.instance,
            turn: Turn_1.instance,
            unitRegistry,
        }
        : supplied;
    return [
        new Moved_1.default('civ1-diplomacy:unit/moved/contact', 
        // Barbarians make contact with no one (civ-clone/web-renderer#169).
        new Criterion_1.default((unit) => !(0, isBarbarian_1.default)(unit.player())), new Effect_1.default((unit) => (0, contact_1.default)(dependencies).lookRound(unit))),
    ];
};
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=moved.js.map