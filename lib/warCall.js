"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.warCallTerms = exports.payForCall = exports.warCallOf = exports.callDue = exports.warCallIn = exports.callToWar = exports.pendingCalls = exports.forgetFought = exports.markFought = exports.fought = void 0;
const FoughtRecord_1 = require("../Records/FoughtRecord");
const Gold_1 = require("@civ-clone/base-city-yield-gold/Gold");
const Negotiation_1 = require("@civ-clone/core-diplomacy/Negotiation");
const Peace_1 = require("@civ-clone/base-diplomacy-declaration-peace/Peace");
const WarCall_1 = require("../Records/WarCall");
const declareWar_1 = require("./declareWar");
const may_negotiate_1 = require("../Rules/Player/may-negotiate");
const audience_1 = require("./audience");
const isBarbarian_1 = require("@civ-clone/base-civilization-barbarian/isBarbarian");
const isHuman_1 = require("@civ-clone/civ1-difficulty/isHuman");
const standing_1 = require("@civ-clone/base-diplomacy/lib/standing");
// A leader's call to a person to join its war (civd `DIPLOMAC.C` ~66-114, civ-clone/web-renderer#1788).
//
// Every battle marks the two players as having fought (`BATTLE.C` ~145: `treaties[a][d] |= 0x20` both ways), until a
//  peace between them (`relation_set`, `DIPLOMAC.C` ~251), the end of an audience between them (`AUDIENCE.C` ~629),
//  or the check below clears it. Once every 32 turns, on its own turn (`(turn_tick & 0x1f) == civ * 4`; `turnOf`), a computer
//  player that has fought another the person is at peace with, and hasn't fought the person, asks the person to join
//  its war on it: with gold if the enemy is more than twice as strong ("*HELPME", 50 for each 100 it holds, from 50 to
//  500), or without if the enemy is stronger but no more than twice as strong ("*CRUSADE"). Accepted, the caller and
//  the person make peace, the person goes to war with the enemy, who holds a Vendetta against them, and the caller
//  pays the gold (civd adds it to the caller's treasury too; Dom ruled that a bug). The check then clears what the
//  caller has fought.
//
// civd can ask about each enemy in turn; the person's client hears a leader once at each hand-over, so the first is
//  asked.
//
// civd makes the call in an audience there and then. Here it waits for the person's next hand-over, so the caller only
//  calls a person it has talked to before, and a call is only made while its terms still hold, no more than a turn
//  after the check (`stillHolds`): otherwise it is dropped.
/** Whether `fighter` has fought `foe` since it was last cleared. */
const fought = (dependencies, fighter, foe) => foughtRecords(dependencies, fighter, foe).some((record) => record.fighter() === fighter);
exports.fought = fought;
const foughtRecords = (dependencies, player, other) => dependencies.interactionRegistry
    .getByPlayers(player, other)
    .filter((interaction) => interaction instanceof FoughtRecord_1.default);
/** A battle between the two: each has fought the other. Barbarians are never asked about, so not recorded. */
const markFought = (dependencies, player, other) => {
    if (player === other || (0, isBarbarian_1.default)(player) || (0, isBarbarian_1.default)(other)) {
        return;
    }
    [
        [player, other],
        [other, player],
    ].forEach(([fighter, foe]) => {
        if (!(0, exports.fought)(dependencies, fighter, foe)) {
            dependencies.interactionRegistry.register(new FoughtRecord_1.default(fighter, foe, dependencies.ruleRegistry, dependencies.turn));
        }
    });
};
exports.markFought = markFought;
/** Forgets that `fighter` fought `foe`, and that `foe` fought `fighter` too, unless `oneWay`. */
const forgetFought = (dependencies, fighter, foe, oneWay = false) => foughtRecords(dependencies, fighter, foe)
    .filter((record) => !oneWay || record.fighter() === fighter)
    .forEach((record) => dependencies.interactionRegistry.unregister(record));
exports.forgetFought = forgetFought;
// Which of the 32 turns is `player`'s: civd's civilisation number, 1 to 7, times four. A player's place in the
//  registry moves as players before it are defeated, so a number that holds all game stands in for it
//  (`civilizationNumber`, as the meeting turns use), taken modulo 8.
const turnOf = (player) => ((0, may_negotiate_1.civilizationNumber)(player) % 8) * 4;
const human = (dependencies, player) => (0, isHuman_1.default)(player, dependencies.clientRegistry);
// Whether the two have held talks before: a call is never their first contact.
const talkedBefore = (dependencies, caller, person) => dependencies.interactionRegistry
    .getByPlayers(caller, person)
    .some((interaction) => interaction instanceof Negotiation_1.default);
const atPeace = (dependencies, player, other) => (0, declareWar_1.activeDeclarations)(dependencies, Peace_1.default, player, other).length > 0;
/** The calls `caller` has made that wait for an audience with `person` (any person, if not given). */
const pendingCalls = (dependencies, caller, person = null) => dependencies.interactionRegistry
    .getByPlayer(caller)
    .filter((interaction) => interaction instanceof WarCall_1.default &&
    interaction.negotiation() === null &&
    interaction.caller() === caller &&
    (person === null || interaction.person() === person));
exports.pendingCalls = pendingCalls;
/**
 * At `caller`'s turn start: on its turn of the 32, the calls it makes, one to each person it has a reason to call,
 *  recorded to wait for its next audience with them. A call still waiting from 32 turns before is dropped, and what
 *  the caller has fought is cleared. Answers the persons called.
 */
const callToWar = (dependencies, caller) => {
    if ((0, isBarbarian_1.default)(caller) ||
        human(dependencies, caller) ||
        dependencies.turn.value() % 32 !== turnOf(caller)) {
        return [];
    }
    (0, exports.pendingCalls)(dependencies, caller).forEach((call) => dependencies.interactionRegistry.unregister(call));
    const players = dependencies.playerRegistry
        .entries()
        .filter((player) => player !== caller && !(0, isBarbarian_1.default)(player)), strength = (0, standing_1.power)(dependencies, caller), called = players
        .filter((person) => human(dependencies, person) &&
        !(0, exports.fought)(dependencies, caller, person) &&
        talkedBefore(dependencies, caller, person))
        .filter((person) => {
        const enemy = players.find((enemy) => enemy !== person &&
            (0, exports.fought)(dependencies, caller, enemy) &&
            atPeace(dependencies, person, enemy) &&
            (0, standing_1.power)(dependencies, enemy) > strength);
        if (enemy === undefined) {
            return false;
        }
        const pays = strength * 2 < (0, standing_1.power)(dependencies, enemy), treasury = dependencies.playerTreasuryRegistry
            .getByPlayerAndType(caller, Gold_1.default)
            .value();
        dependencies.interactionRegistry.register(new WarCall_1.default(caller, person, enemy, pays
            ? Math.min(Math.max(Math.floor(treasury / 100), 1), 10) * 50
            : 0, null, dependencies.ruleRegistry, dependencies.turn));
        return true;
    });
    players.forEach((foe) => (0, exports.forgetFought)(dependencies, caller, foe, true));
    return called;
};
exports.callToWar = callToWar;
// The calls known to have been made in a negotiation, kept as they're found: a call is never unmade.
const heard = new WeakMap();
/** The call made in `negotiation`, if it was one, as its record says. */
const warCallIn = (dependencies, negotiation) => {
    var _a;
    const known = heard.get(negotiation);
    if (known !== undefined) {
        return known;
    }
    const call = (_a = dependencies.interactionRegistry
        .getByPlayers(...negotiation.players())
        .find((interaction) => interaction instanceof WarCall_1.default &&
        interaction.negotiation() === negotiation)) !== null && _a !== void 0 ? _a : null;
    if (call !== null) {
        heard.set(negotiation, call);
    }
    return call;
};
exports.warCallIn = warCallIn;
// Whether a waiting call can still be made: no more than a turn after the check, the caller still hasn't fought the
//  person, who is still at peace with the enemy, and the enemy is still the stronger.
const stillHolds = (dependencies, call) => dependencies.turn.value() - call.when() <= 1 &&
    !(0, exports.fought)(dependencies, call.caller(), call.person()) &&
    atPeace(dependencies, call.person(), call.against()) &&
    (0, standing_1.power)(dependencies, call.against()) > (0, standing_1.power)(dependencies, call.caller());
/**
 * Whether `caller` has a call waiting for an audience with `person` that can still be made, as `warCallOf` would take
 *  it up: what the audience the caller asked for (`civ1-diplomacy:audience-due`) is held for. A client asks this as it
 *  holds that audience, so a call that has lapsed doesn't become an ordinary meeting off the clock. Not for a
 *  Diplomat's audience, which the person asked for and which takes up no call. Changes nothing.
 */
const callDue = (dependencies, caller, person) => {
    const [waiting] = (0, exports.pendingCalls)(dependencies, caller, person);
    return waiting !== undefined && stillHolds(dependencies, waiting);
};
exports.callDue = callDue;
/**
 * The call `negotiation` is held for, if it's one: made before, or a call waiting for the leader's next audience with
 *  the person, which this one takes up. Not a Diplomat's audience, which the person asked for.
 */
const warCallOf = (dependencies, negotiation) => {
    const made = (0, exports.warCallIn)(dependencies, negotiation);
    if (made !== null) {
        return made;
    }
    const [caller, person] = negotiation.players(), [waiting] = (0, exports.pendingCalls)(dependencies, caller, person);
    if (waiting === undefined || (0, audience_1.diplomatAudience)(dependencies, negotiation)) {
        return null;
    }
    if (!stillHolds(dependencies, waiting)) {
        dependencies.interactionRegistry.unregister(waiting);
        return null;
    }
    const call = new WarCall_1.default(caller, person, waiting.against(), waiting.gold(), negotiation, dependencies.ruleRegistry, dependencies.turn);
    dependencies.interactionRegistry.unregister(waiting);
    dependencies.interactionRegistry.register(call);
    heard.set(negotiation, call);
    return call;
};
exports.warCallOf = warCallOf;
/** The gold offered with a call, once it's accepted: the caller pays as much of it as it has, and the person gets it all. */
const payForCall = (dependencies, caller, person, gold) => {
    const treasury = dependencies.playerTreasuryRegistry.getByPlayerAndType(caller, Gold_1.default);
    treasury.subtract(Math.min(gold, Math.max(treasury.value(), 0)));
    dependencies.playerTreasuryRegistry
        .getByPlayerAndType(person, Gold_1.default)
        .add(gold);
};
exports.payForCall = payForCall;
/** What the meeting steps ask for a call (`MeetingStepRules.warCall`). */
const warCallTerms = (dependencies, negotiation) => {
    const call = (0, exports.warCallOf)(dependencies, negotiation);
    return call === null
        ? null
        : {
            against: call.against(),
            gift: call.gold() > 0 ? new Gold_1.default(call.gold()) : null,
        };
};
exports.warCallTerms = warCallTerms;
exports.default = exports.callToWar;
//# sourceMappingURL=warCall.js.map