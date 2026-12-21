"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.register = exports.dependenciesOf = void 0;
const captured_1 = require("./Rules/City/captured");
const created_1 = require("./Rules/City/created");
const transferred_1 = require("./Rules/City/transferred");
const expired_1 = require("./Rules/Declaration/expired");
const interaction_1 = require("./Rules/Negotiation/interaction");
const restarts_clock_1 = require("./Rules/Negotiation/restarts-clock");
const step_1 = require("./Rules/Negotiation/step");
const government_changed_1 = require("./Rules/Player/government-changed");
const may_negotiate_1 = require("./Rules/Player/may-negotiate");
const turn_start_1 = require("./Rules/Player/turn-start");
const visibility_changed_1 = require("./Rules/Player/visibility-changed");
const resolved_1 = require("./Rules/Proposal/resolved");
const offers_1 = require("@civ-clone/base-diplomacy/lib/rules/offers");
const shamPeaceEnded_1 = require("@civ-clone/base-diplomacy/lib/rules/shamPeaceEnded");
const terms_1 = require("./Rules/Deal/terms");
const created_2 = require("./Rules/Interaction/created");
const defeated_1 = require("./Rules/Unit/defeated");
const detonated_1 = require("./Rules/Unit/detonated");
const leader_met_1 = require("./Rules/Unit/leader-met");
const meets_1 = require("./Rules/Unit/meets");
const built_1 = require("./Rules/TileImprovement/built");
const created_3 = require("./Rules/Unit/created");
const makes_contact_1 = require("./Rules/Unit/makes-contact");
const moved_1 = require("./Rules/Unit/moved");
const CityImprovements_1 = require("@civ-clone/library-city/CityImprovements");
const core_game_1 = require("@civ-clone/core-game");
const standing_1 = require("./lib/standing");
const dependenciesOf = (game) => ({
    cityRegistry: game.cities,
    clientRegistry: game.clients,
    gameDifficultyRegistry: game.difficulty,
    interactionRegistry: game.interactions,
    landMassRegistry: game.landMasses,
    playerGovernmentRegistry: game.playerGovernments,
    playerRegistry: game.players,
    playerResearchRegistry: game.playerResearch,
    playerTreasuryRegistry: game.playerTreasuries,
    ruleRegistry: game.rules,
    traitRegistry: game.traits,
    turn: game.turn,
    unitRegistry: game.units,
});
exports.dependenciesOf = dependenciesOf;
const register = (game) => {
    const dependencies = (0, exports.dependenciesOf)(game), sightingDependencies = {
        cityRegistry: game.cities,
        interactionRegistry: game.interactions,
        playerWorldRegistry: game.playerWorlds,
        ruleRegistry: game.rules,
        turn: game.turn,
    };
    (0, terms_1.default)(game, dependencies);
    game.rules.register(...(0, captured_1.default)(game.interactions, sightingDependencies), ...(0, created_1.default)(sightingDependencies), ...(0, transferred_1.default)(sightingDependencies), ...(0, expired_1.default)(game.engine, game.interactions), ...(0, created_2.default)(dependencies), ...(0, interaction_1.default)(dependencies), ...(0, restarts_clock_1.default)(dependencies), ...(0, step_1.default)(dependencies, game.rng), 
    // Peace one person offers another. A Republic's or a Democracy's Senate makes it accept, as in a leader's meeting
    //  (civd `AUDIENCE.C` ~408, `overruled`).
    ...(0, offers_1.default)('civ1-diplomacy', dependencies, {
        senateAccepts: (player) => (0, standing_1.republican)(dependencies, player),
    }), ...(0, government_changed_1.default)(dependencies), ...(0, may_negotiate_1.default)(dependencies), ...(0, turn_start_1.default)(dependencies, game.rng, game.engine), ...(0, visibility_changed_1.default)(sightingDependencies), ...(0, resolved_1.default)(dependencies, game.rng), ...(0, defeated_1.default)(dependencies, game.engine), 
    // A sham peace only marks a sneak attack where its holder dropped the peace (civ-clone/web-renderer#2283).
    ...(0, shamPeaceEnded_1.default)('civ1-diplomacy', dependencies), ...(0, leader_met_1.default)(dependencies), ...(0, detonated_1.default)(dependencies, (city) => game.cityImprovements
        .getByCity(city)
        .some((improvement) => improvement instanceof CityImprovements_1.SdiDefence)), ...(0, meets_1.default)(dependencies), ...(0, built_1.default)(dependencies), ...(0, created_3.default)(dependencies), ...(0, makes_contact_1.default)(dependencies), ...(0, moved_1.default)(dependencies));
};
exports.register = register;
// The plugin loader imports each package for this side effect. Until it passes
// a `Game` of its own, dropping it would produce a game with silently absent
// rules — no error, just wrong behaviour.
(0, exports.register)(core_game_1.defaultGame);
exports.default = exports.register;
//# sourceMappingURL=registerRules.js.map