"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRules = void 0;
const Engine_1 = require("@civ-clone/core-engine/Engine");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const Expired_1 = require("@civ-clone/core-diplomacy/Rules/Declaration/Expired");
const ShamPeace_1 = require("@civ-clone/library-diplomacy/Declarations/ShamPeace");
const Vendetta_1 = require("@civ-clone/library-diplomacy/Declarations/Vendetta");
const shamPeace_1 = require("@civ-clone/base-diplomacy/lib/shamPeace");
const getRules = (engine = Engine_1.instance) => [
    new Expired_1.default('civ1-diplomacy:declaration/expired/announce', 
    // A peace dropped by a player that only pretended to keep it ends unannounced (`Rules/Player/turn-start`), as
    //  does the pretence itself, and a grudge forgotten when its holder's government changes. A peace that ends any
    //  other way, even with a pretence standing, is announced (civ-clone/web-renderer#2285).
    new Criterion_1.default((declaration) => !(declaration instanceof ShamPeace_1.default) &&
        !(declaration instanceof Vendetta_1.default) &&
        !(0, shamPeace_1.isDroppingShamPeace)(declaration)), 
    // `by` is the player who ended it, if one did (civ-clone/web-renderer#641): whoever breaks a treaty isn't told
    //  they've been attacked.
    new Effect_1.default((declaration, by = null) => {
        engine.emit('diplomacy:declaration-expired', declaration, by);
        declaration
            .players()
            .forEach((player) => engine.emit('player:declaration-expired', player, declaration, by));
    })),
];
exports.getRules = getRules;
exports.default = exports.getRules;
//# sourceMappingURL=expired.js.map