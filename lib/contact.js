"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactMaker = void 0;
const Contact_1 = require("@civ-clone/base-diplomacy-interaction-contact/Contact");
const MakesContact_1 = require("../Rules/Unit/MakesContact");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
// One record of who has met for each game, shared by every rule that makes contact with the same registries.
const makers = new WeakMap();
const sameRegistries = (one, other) => one.cityRegistry === other.cityRegistry &&
    one.playerRegistry === other.playerRegistry &&
    one.ruleRegistry === other.ruleRegistry &&
    one.turn === other.turn &&
    one.unitRegistry === other.unitRegistry;
// Contact made by a unit where it stands, for the rules that have a unit look round: after a move, when it's made, as
//  its player's turn starts, and when Settlers finish a road or a fortress (civ-clone/web-renderer#1811, #1812).
const contactMaker = (dependencies) => {
    const known = makers.get(dependencies.interactionRegistry);
    if (known && sameRegistries(known.dependencies, dependencies)) {
        return known.maker;
    }
    // The players each player has a `Contact` with, filled in from the registry the first time a pair is asked about.
    //  One is all "having met" needs: a late game held tens of thousands when every step added one, each slowing every
    //  search of the registry (civ-clone/web-renderer#377).
    const met = new WeakMap(), metOf = (player) => {
        if (!met.has(player)) {
            met.set(player, new WeakSet());
        }
        return met.get(player);
    }, inContact = (player, other) => {
        if (metOf(player).has(other)) {
            return true;
        }
        const found = dependencies.interactionRegistry
            .getByPlayers(player, other)
            .some((interaction) => interaction instanceof Contact_1.default);
        if (found) {
            metOf(player).add(other);
            metOf(other).add(player);
        }
        return found;
    }, 
    // The players in the registry when `player` was last found, as its turn started, to have no one left to meet
    //  (civ-clone/web-renderer#1914). While the registry holds just these, no one has come to meet since: a civil war
    //  or a respawn registers a new player. A unit's look round is skipped then. Any change to the registry ends it,
    //  a defeated player leaving included, until the player's next turn start finds everyone met again.
    metEveryone = new WeakMap(), hasMetEveryone = (player) => {
        const players = metEveryone.get(player);
        if (players === undefined) {
            return false;
        }
        const entries = dependencies.playerRegistry.entries();
        return (entries.length === players.length &&
            entries.every((entry, index) => entry === players[index]));
    }, lookRound = (unit) => {
        const player = unit.player();
        if ((0, isBarbarian_1.default)(player) || hasMetEveryone(player)) {
            return;
        }
        new Set(dependencies.ruleRegistry.process(MakesContact_1.default, unit).flat()).forEach((other) => {
            if (other === player ||
                (0, isBarbarian_1.default)(other) ||
                inContact(player, other)) {
                return;
            }
            dependencies.interactionRegistry.register(new Contact_1.default(player, other, dependencies.ruleRegistry, dependencies.turn));
            metOf(player).add(other);
            metOf(other).add(player);
        });
    }, 
    // Whether there is anyone left for `player` to meet: another player, not a barbarian, with a unit or a city.
    leftToMeet = (player) => dependencies.playerRegistry
        .entries()
        .some((other) => other !== player &&
        !(0, isBarbarian_1.default)(other) &&
        !inContact(player, other) &&
        (dependencies.unitRegistry.getByPlayer(other).length > 0 ||
            dependencies.cityRegistry.getByPlayer(other).length > 0)), maker = {
        lookRound,
        lookRoundAll: (player) => {
            if ((0, isBarbarian_1.default)(player)) {
                return;
            }
            if (!leftToMeet(player)) {
                metEveryone.set(player, [...dependencies.playerRegistry.entries()]);
                return;
            }
            metEveryone.delete(player);
            dependencies.unitRegistry.getByPlayer(player).forEach(lookRound);
        },
    };
    makers.set(dependencies.interactionRegistry, { dependencies, maker });
    return maker;
};
exports.contactMaker = contactMaker;
exports.default = exports.contactMaker;
//# sourceMappingURL=contact.js.map