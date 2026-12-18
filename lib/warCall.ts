import Dependencies from './Dependencies';
import FoughtRecord from '../Records/FoughtRecord';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import WarCall from '../Records/WarCall';
import { WarCallTerms } from '@civ-clone/base-diplomacy/lib/meetingSteps';
import { activeDeclarations } from './declareWar';
import { civilizationNumber } from '../Rules/Player/may-negotiate';
import { diplomatAudience } from './audience';
import isBarbarian from '@civ-clone/base-civilization-barbarian/isBarbarian';
import isHuman from '@civ-clone/civ1-difficulty/isHuman';
import { power } from '@civ-clone/base-diplomacy/lib/standing';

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
export const fought = (
  dependencies: Dependencies,
  fighter: Player,
  foe: Player
): boolean =>
  foughtRecords(dependencies, fighter, foe).some(
    (record: FoughtRecord): boolean => record.fighter() === fighter
  );

const foughtRecords = (
  dependencies: Dependencies,
  player: Player,
  other: Player
): FoughtRecord[] =>
  dependencies.interactionRegistry
    .getByPlayers(player, other)
    .filter(
      (interaction): interaction is FoughtRecord =>
        interaction instanceof FoughtRecord
    );

/** A battle between the two: each has fought the other. Barbarians are never asked about, so not recorded. */
export const markFought = (
  dependencies: Dependencies,
  player: Player,
  other: Player
): void => {
  if (player === other || isBarbarian(player) || isBarbarian(other)) {
    return;
  }

  [
    [player, other],
    [other, player],
  ].forEach(([fighter, foe]): void => {
    if (!fought(dependencies, fighter, foe)) {
      dependencies.interactionRegistry.register(
        new FoughtRecord(
          fighter,
          foe,
          dependencies.ruleRegistry,
          dependencies.turn
        )
      );
    }
  });
};

/** Forgets that `fighter` fought `foe`, and that `foe` fought `fighter` too, unless `oneWay`. */
export const forgetFought = (
  dependencies: Dependencies,
  fighter: Player,
  foe: Player,
  oneWay: boolean = false
): void =>
  foughtRecords(dependencies, fighter, foe)
    .filter(
      (record: FoughtRecord): boolean => !oneWay || record.fighter() === fighter
    )
    .forEach((record: FoughtRecord): void =>
      dependencies.interactionRegistry.unregister(record)
    );

// Which of the 32 turns is `player`'s: civd's civilisation number, 1 to 7, times four. A player's place in the
//  registry moves as players before it are defeated, so a number that holds all game stands in for it
//  (`civilizationNumber`, as the meeting turns use), taken modulo 8.
const turnOf = (player: Player): number => (civilizationNumber(player) % 8) * 4;

const human = (dependencies: Dependencies, player: Player): boolean =>
  isHuman(player, dependencies.clientRegistry);

// Whether the two have held talks before: a call is never their first contact.
const talkedBefore = (
  dependencies: Dependencies,
  caller: Player,
  person: Player
): boolean =>
  dependencies.interactionRegistry
    .getByPlayers(caller, person)
    .some((interaction): boolean => interaction instanceof Negotiation);

const atPeace = (
  dependencies: Dependencies,
  player: Player,
  other: Player
): boolean => activeDeclarations(dependencies, Peace, player, other).length > 0;

/** The calls `caller` has made that wait for an audience with `person` (any person, if not given). */
export const pendingCalls = (
  dependencies: Dependencies,
  caller: Player,
  person: Player | null = null
): WarCall[] =>
  dependencies.interactionRegistry
    .getByPlayer(caller)
    .filter(
      (interaction): interaction is WarCall =>
        interaction instanceof WarCall &&
        interaction.negotiation() === null &&
        interaction.caller() === caller &&
        (person === null || interaction.person() === person)
    );

/**
 * At `caller`'s turn start: on its turn of the 32, the calls it makes, one to each person it has a reason to call,
 *  recorded to wait for its next audience with them. A call still waiting from 32 turns before is dropped, and what
 *  the caller has fought is cleared. Answers the persons called.
 */
export const callToWar = (
  dependencies: Dependencies,
  caller: Player
): Player[] => {
  if (
    isBarbarian(caller) ||
    human(dependencies, caller) ||
    dependencies.turn.value() % 32 !== turnOf(caller)
  ) {
    return [];
  }

  pendingCalls(dependencies, caller).forEach((call: WarCall): void =>
    dependencies.interactionRegistry.unregister(call)
  );

  const players = dependencies.playerRegistry
      .entries()
      .filter(
        (player: Player): boolean => player !== caller && !isBarbarian(player)
      ),
    strength = power(dependencies, caller),
    called = players
      .filter(
        (person: Player): boolean =>
          human(dependencies, person) &&
          !fought(dependencies, caller, person) &&
          talkedBefore(dependencies, caller, person)
      )
      .filter((person: Player): boolean => {
        const enemy = players.find(
          (enemy: Player): boolean =>
            enemy !== person &&
            fought(dependencies, caller, enemy) &&
            atPeace(dependencies, person, enemy) &&
            power(dependencies, enemy) > strength
        );

        if (enemy === undefined) {
          return false;
        }

        const pays = strength * 2 < power(dependencies, enemy),
          treasury = dependencies.playerTreasuryRegistry
            .getByPlayerAndType(caller, Gold)
            .value();

        dependencies.interactionRegistry.register(
          new WarCall(
            caller,
            person,
            enemy,
            pays
              ? Math.min(Math.max(Math.floor(treasury / 100), 1), 10) * 50
              : 0,
            null,
            dependencies.ruleRegistry,
            dependencies.turn
          )
        );

        return true;
      });

  players.forEach((foe: Player): void =>
    forgetFought(dependencies, caller, foe, true)
  );

  return called;
};

// The calls known to have been made in a negotiation, kept as they're found: a call is never unmade.
const heard: WeakMap<Negotiation, WarCall> = new WeakMap();

/** The call made in `negotiation`, if it was one, as its record says. */
export const warCallIn = (
  dependencies: Dependencies,
  negotiation: Negotiation
): WarCall | null => {
  const known = heard.get(negotiation);

  if (known !== undefined) {
    return known;
  }

  const call =
    (dependencies.interactionRegistry
      .getByPlayers(...negotiation.players())
      .find(
        (interaction): boolean =>
          interaction instanceof WarCall &&
          interaction.negotiation() === negotiation
      ) as WarCall | undefined) ?? null;

  if (call !== null) {
    heard.set(negotiation, call);
  }

  return call;
};

// Whether a waiting call can still be made: no more than a turn after the check, the caller still hasn't fought the
//  person, who is still at peace with the enemy, and the enemy is still the stronger.
const stillHolds = (dependencies: Dependencies, call: WarCall): boolean =>
  dependencies.turn.value() - call.when() <= 1 &&
  !fought(dependencies, call.caller(), call.person()) &&
  atPeace(dependencies, call.person(), call.against()) &&
  power(dependencies, call.against()) > power(dependencies, call.caller());

/**
 * Whether `caller` has a call waiting for an audience with `person` that can still be made, as `warCallOf` would take
 *  it up: what the audience the caller asked for (`civ1-diplomacy:audience-due`) is held for. A client asks this as it
 *  holds that audience, so a call that has lapsed doesn't become an ordinary meeting off the clock. Not for a
 *  Diplomat's audience, which the person asked for and which takes up no call. Changes nothing.
 */
export const callDue = (
  dependencies: Dependencies,
  caller: Player,
  person: Player
): boolean => {
  const [waiting] = pendingCalls(dependencies, caller, person);

  return waiting !== undefined && stillHolds(dependencies, waiting);
};

/**
 * The call `negotiation` is held for, if it's one: made before, or a call waiting for the leader's next audience with
 *  the person, which this one takes up. Not a Diplomat's audience, which the person asked for.
 */
export const warCallOf = (
  dependencies: Dependencies,
  negotiation: Negotiation
): WarCall | null => {
  const made = warCallIn(dependencies, negotiation);

  if (made !== null) {
    return made;
  }

  const [caller, person] = negotiation.players(),
    [waiting] = pendingCalls(dependencies, caller, person);

  if (waiting === undefined || diplomatAudience(dependencies, negotiation)) {
    return null;
  }

  if (!stillHolds(dependencies, waiting)) {
    dependencies.interactionRegistry.unregister(waiting);

    return null;
  }

  const call = new WarCall(
    caller,
    person,
    waiting.against(),
    waiting.gold(),
    negotiation,
    dependencies.ruleRegistry,
    dependencies.turn
  );

  dependencies.interactionRegistry.unregister(waiting);
  dependencies.interactionRegistry.register(call);
  heard.set(negotiation, call);

  return call;
};

/** The gold offered with a call, once it's accepted: the caller pays as much of it as it has, and the person gets it all. */
export const payForCall = (
  dependencies: Dependencies,
  caller: Player,
  person: Player,
  gold: number
): void => {
  const treasury = dependencies.playerTreasuryRegistry.getByPlayerAndType(
    caller,
    Gold
  );

  treasury.subtract(Math.min(gold, Math.max(treasury.value(), 0)));
  dependencies.playerTreasuryRegistry
    .getByPlayerAndType(person, Gold)
    .add(gold);
};

/** What the meeting steps ask for a call (`MeetingStepRules.warCall`). */
export const warCallTerms = (
  dependencies: Dependencies,
  negotiation: Negotiation
): WarCallTerms | null => {
  const call = warCallOf(dependencies, negotiation);

  return call === null
    ? null
    : {
        against: call.against(),
        gift: call.gold() > 0 ? new Gold(call.gold()) : null,
      };
};

export default callToWar;
