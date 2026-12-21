import answer from '@civ-clone/core-diplomacy/Negotiation/answer';
import AIClient from '@civ-clone/core-ai-client/AIClient';
import Advance from '@civ-clone/core-science/Advance';
import AdvanceTaken from '../../Dialogues/AdvanceTaken';
import CancelTreaty from '@civ-clone/library-diplomacy/Proposals/CancelTreaty';
import { Chieftain, King } from '@civ-clone/civ1-difficulty/Difficulties';
import Ceasefire from '@civ-clone/library-diplomacy/Declarations/Ceasefire';
import City from '@civ-clone/core-city/City';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Client from '@civ-clone/core-client/Client';
import Complete from '@civ-clone/core-science/Rules/Complete';
import Created from '@civ-clone/core-diplomacy/Rules/Interaction/Created';
import Cost from '@civ-clone/core-science/Rules/Cost';
import Criterion from '@civ-clone/core-rule/Criterion';
import Declaration from '@civ-clone/core-diplomacy/Declaration';
import DeclaredWar from '@civ-clone/base-diplomacy/Rules/DeclaredWar';
import Defeated from '@civ-clone/core-unit/Rules/Defeated';
import UnitAction from '@civ-clone/core-unit/Action';
import DemandTribute from '@civ-clone/library-diplomacy/Proposals/DemandTribute';
import Dialogue from '@civ-clone/core-diplomacy/Negotiation/Dialogue';
import Effect from '@civ-clone/core-rule/Effect';
import Engine from '@civ-clone/core-engine/Engine';
import ExchangeKnowledge from '@civ-clone/library-diplomacy/Proposals/ExchangeKnowledge';
import FillGenerator from '@civ-clone/simple-world-generator/tests/lib/FillGenerator';
import { Game } from '@civ-clone/core-game';
import Gold from '@civ-clone/base-city-yield-gold/Gold';
import Government from '@civ-clone/core-government/Government';
import { Grassland } from '@civ-clone/base-terrain-grassland/Grassland';
import Action, { IAction } from '@civ-clone/core-diplomacy/Negotiation/Action';
import { IInteraction } from '@civ-clone/core-diplomacy/Interaction';
import Initiate from '@civ-clone/core-diplomacy/Negotiation/Initiate';
import Interaction from '@civ-clone/core-diplomacy/Interaction';
import JoinWar from '@civ-clone/library-diplomacy/Proposals/JoinWar';
import JoinWarWithGift from '@civ-clone/library-diplomacy/Proposals/JoinWarWithGift';
import LandMass from '@civ-clone/core-world/LandMass';
import LeaderMet from '@civ-clone/base-unit-action-meet-with-leader/Rules/LeaderMet';
import MilitaryStrength from '@civ-clone/core-power/Rules/MilitaryStrength';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import OfferPeaceWithGift from '@civ-clone/library-diplomacy/Proposals/OfferPeaceWithGift';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import Player from '@civ-clone/core-player/Player';
import PlayerGovernment from '@civ-clone/core-government/PlayerGovernment';
import PlayerResearch from '@civ-clone/core-science/PlayerResearch';
import PlayerTreasury from '@civ-clone/core-treasury/PlayerTreasury';
import { Research } from '@civ-clone/core-science/Yields';
import Resolution from '@civ-clone/core-diplomacy/Proposal/Resolution';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import TurnStart from '@civ-clone/core-player/Rules/TurnStart';
import Unit from '@civ-clone/core-unit/Unit';
import Vendetta from '@civ-clone/library-diplomacy/Declarations/Vendetta';
import War from '@civ-clone/base-diplomacy-declaration-war/War';
import WarCall from '../../Records/WarCall';
import World from '@civ-clone/core-world/World';
import destroyed from '@civ-clone/civ1-unit/Rules/Unit/destroyed';
import mayNegotiate from '@civ-clone/library-diplomacy/lib/mayNegotiate';
import { instance as turn } from '@civ-clone/core-turn-based-game/Turn';
import { register } from '../../registerRules';
import unitTraits from '@civ-clone/civ1-unit/Rules/Unit/traits';

// A whole game, with every registry its own and civ1-diplomacy's rules registered as a game registers them
//  (`registerRules`), to hold talks in and see all that they leave behind.

export class Bronze extends Advance {}
export class Wheel extends Advance {}
export class Alphabet extends Advance {}
export class Writing extends Advance {}

// The world is 24 tiles wide. Three land masses, each seven columns: `EAST` is the last.
export const WEST = 0,
  MIDDLE = 8,
  EAST = 16;

export interface Side {
  name: string;
  // Whether a person plays it; a computer player otherwise.
  person?: boolean;
  gold?: number;
  government?: typeof Government;
  advances?: (typeof Advance)[];
  // What it is researching, and how far it has got.
  researching?: [advance: typeof Advance, progress: number];
  // Where each unit stands, and its attack and defence.
  units?: [x: number, y: number, attack: number, defence: number][];
  cities?: [x: number, y: number][];
}

// What is answered to each proposal, by its name, or said at the hand-over, as a step's name. With several, one for
//  each time it's asked. A player with a choice that has no answer here fails the test.
export type Answers = { [proposal: string]: string | string[] };

// What changed, by what it is: a number or a government as it was and as it is, what was added to a list as `+`, and
//  what was taken from it as `-`.
export type Changes = { [what: string]: unknown[] };

export interface Outcome {
  // Each step taken, with the steps it was picked from where there was a choice, and after `>` what it did, in order.
  log: string[];
  changes: Changes;
  // How many turns after the talks the two may next meet.
  meetAgainIn: number | null;
}

export class RecordingEngine extends Engine {
  constructor(private _heard: (event: string, ...args: unknown[]) => void) {
    super();
  }

  emit(event: string | number, ...args: any[]): void {
    this._heard(String(event), ...args);

    return super.emit(event, ...args);
  }
}

// A number, or a yield.
type Amount = Parameters<PlayerTreasury['add']>[0];

// Says each change to a treasury as it happens.
class RecordingTreasury extends PlayerTreasury {
  heard: (from: number, to: number) => void = () => {};

  add(value: Amount): void {
    this._change(value, () => super.add(value));
  }

  subtract(value: Amount): void {
    this._change(value, () => super.subtract(value));
  }

  // A yield is added, or taken, by its value, which comes through here again.
  private _change(value: Amount, change: () => void): void {
    const was = this.value();

    change();

    if (typeof value === 'number' && this.value() !== was) {
      this.heard(was, this.value());
    }
  }
}

// The turn is the one thing a game shares with everything else, as interactions take theirs from it: it's put back.
export const keepTheTurn = (): void => {
  let was: number;

  beforeEach((): void => {
    was = turn.value();
  });

  afterEach((): void => {
    turn.set(was);
  });
};

// A computer player that fears the person, so it isn't hostile: the person's attack, doubled, over its defence of 2 and
//  one more. With `attack` 9 it fears them 6, and with 4, 2.
export const afraid = ({
  attack = 9,
  computer = {},
  person = {},
}: {
  attack?: number;
  computer?: Partial<Side>;
  person?: Partial<Side>;
} = {}): Side[] => [
  {
    name: 'Computer',
    gold: 200,
    cities: [
      [WEST, 1],
      [WEST, 5],
    ],
    units: [[WEST, 10, 1, 2]],
    ...computer,
  },
  {
    name: 'Person',
    person: true,
    gold: 10,
    units: [[WEST + 3, 15, attack, 1]],
    ...person,
  },
];

// A computer player much the stronger where both stand, so it's hostile: it wants 100 gold.
export const hostile = ({
  computer = {},
  person = {},
}: { computer?: Partial<Side>; person?: Partial<Side> } = {}): Side[] => [
  {
    name: 'Computer',
    gold: 20,
    cities: [
      [MIDDLE, 1],
      [MIDDLE, 5],
    ],
    units: [[MIDDLE, 10, 20, 5]],
    ...computer,
  },
  {
    name: 'Person',
    person: true,
    gold: 500,
    cities: [[MIDDLE + 4, 1]],
    units: [[MIDDLE + 4, 10, 4, 4]],
    ...person,
  },
];

// Every game has a world of its own, as a tile remembers its neighbours and a city its land.
const worldOf = (game: Game): Promise<World> =>
  new World(new FillGenerator(24, 24, Grassland), game.rules).build();

export const talksGame = async (
  sides: Side[],
  {
    chieftain = false,
    // What each toss of the coin gives, in order. One too many or too few fails the test.
    coins = [],
    on = 100,
  }: { chieftain?: boolean; coins?: number[]; on?: number } = {}
) => {
  let listening = false;
  const log: string[] = [],
    heard = (line: string): void => {
      if (listening) {
        log.push(`> ${line}`);
      }
    },
    tosses = [...coins],
    rng = Object.assign(
      (): number => {
        const toss = tosses.shift();

        if (toss === undefined) {
          throw new Error('A coin was tossed that the test gave no toss for.');
        }

        return toss;
      },
      { calls: () => 0, restore: (): void => {}, seed: () => 0 }
    ),
    names = new Map<Player, string>(),
    nameOf = (player: Player): string => names.get(player) ?? 'nobody',
    both = (interaction: IInteraction): string =>
      interaction.players().map(nameOf).sort().join(' and '),
    oneWay = (interaction: IInteraction): string =>
      interaction.players().map(nameOf).join(' to '),
    // A declaration one player makes to another names them in that order; one both hold, in neither's.
    declarationName = (interaction: IInteraction): string =>
      interaction instanceof Vendetta ||
      interaction instanceof ShamPeace ||
      interaction instanceof War
        ? `${interaction.constructor.name} ${oneWay(interaction)}`
        : `${interaction.constructor.name} ${both(interaction)}`,
    unitName = (unit: Unit): string => {
      const tile = unit.tile();

      return `${nameOf(unit.player())}'s unit at ${tile.x()}, ${tile.y()}`;
    },
    thing = (value: unknown): string =>
      value instanceof Player
        ? nameOf(value)
        : value instanceof Unit
        ? unitName(value)
        : value instanceof Interaction
        ? `${value.constructor.name} of ${both(value)}`
        : String(value),
    game = new Game({
      engine: new RecordingEngine((event, ...args) =>
        heard([event, ...args.map(thing)].join(': '))
      ),
      rng,
      turn,
    }),
    { rules } = game,
    strengths = new WeakMap<Unit, { attack: number; defence: number }>(),
    // What each player picks, by its name, when it's asked to: the first it may, unless the test says.
    picks = new Map<string, typeof Advance>();

  turn.set(on);

  const world = await worldOf(game);

  game.difficulty.set(chieftain ? Chieftain : King);

  [WEST, MIDDLE, EAST].forEach((from: number): void =>
    game.landMasses.register(
      new LandMass(
        world
          .entries()
          .filter((tile) => tile.x() >= from && tile.x() < from + 7)
      )
    )
  );

  rules.register(
    ...unitTraits(),
    ...destroyed(
      game.units,
      game.unitImprovements,
      game.engine,
      game.transports,
      game.unitLosses
    ),
    new Cost(new Effect((): number => 100)),
    new MilitaryStrength(
      new Effect(
        (unit: Unit) => strengths.get(unit) ?? { attack: 0, defence: 0 }
      )
    )
  );

  const players = sides.map((side: Side): Player => {
    const player = new Player(rules),
      // A civilization named for the side, as the turns two computer players meet on go by its name.
      CivilizationType = {
        [side.name]: class extends Civilization {},
      }[side.name],
      ClientType = side.person ? Client : AIClient,
      client = new ClientType(player),
      research = new PlayerResearch(player, game.advances, rules),
      treasury = new RecordingTreasury(player, Gold, game.cityBuilds, rules);

    names.set(player, side.name);
    player.setCivilization(new CivilizationType());
    game.players.register(player);

    client.chooseFromList = async (meta: any): Promise<any> => {
      const choices = meta
          .choices()
          .map((choice: any): typeof Advance => choice.value()),
        choice = picks.get(side.name) ?? choices[0];

      heard(
        `${side.name} picks ${choice.name} of ${choices
          .map(({ name }: typeof Advance) => name)
          .join(', ')} (${meta.key()})`
      );

      return choice;
    };

    game.clients.register(client);

    treasury.set(side.gold ?? 0);
    treasury.heard = (from: number, to: number): void =>
      heard(`${side.name}'s gold: ${from} to ${to}`);
    game.playerTreasuries.register(treasury);

    (side.advances ?? []).forEach((AdvanceType) =>
      research.addAdvance(AdvanceType)
    );

    if (side.researching) {
      const [AdvanceType, progress] = side.researching;

      research.research(AdvanceType);
      research.add(new Research(progress));
    }

    game.playerResearch.register(research);

    const government = new PlayerGovernment(
      player,
      game.availableGovernments,
      rules
    );

    if (side.government) {
      government.set(new (side.government as any)());
    }

    game.playerGovernments.register(government);

    (side.units ?? []).forEach(([x, y, attack, defence]): void => {
      const unit = new Unit(null, player, world.get(x, y), rules);

      strengths.set(unit, { attack, defence });
      game.units.register(unit);
    });

    (side.cities ?? []).forEach(([x, y]): void =>
      game.cities.register(
        new City(player, world.get(x, y), `${side.name} ${x}`, rules)
      )
    );

    return player;
  });

  register(game);

  // What talks change, as they change it: an advance learnt, a declaration made, and a war declared.
  rules.register(
    new Complete(
      new Effect((research: PlayerResearch, advance: Advance): void =>
        heard(`${nameOf(research.player())} learns ${advance.constructor.name}`)
      )
    ),
    new Created(
      new Criterion(
        (interaction: Interaction): boolean =>
          interaction instanceof Declaration
      ),
      new Effect((interaction: Interaction): void =>
        heard(declarationName(interaction))
      )
    ),
    new DeclaredWar(
      new Effect(
        (by: Player, against: Player, forced: boolean, broken: number): void =>
          heard(
            `${nameOf(by)} declares war on ${nameOf(against)}${
              forced ? ', forced to' : ''
            } (treaty level ${broken})`
          )
      )
    )
  );

  const player = (name: string): Player => {
      const index = sides.findIndex((side: Side) => side.name === name);

      if (index === -1) {
        throw new Error(`No player is called ${name}.`);
      }

      return players[index];
    },
    gold = (name: string): number =>
      game.playerTreasuries.getByPlayerAndType(player(name), Gold).value(),
    advances = (name: string): string[] =>
      game.playerResearch
        .getByPlayer(player(name))
        .complete()
        .map((advance: Advance): string => advance.constructor.name),
    // Every lasting thing between players but their talks: declarations in force, whichever kind, and the records.
    relations = (): string[] =>
      game.interactions.entries().flatMap((interaction): string[] => {
        const kind = interaction.constructor.name;

        if (interaction instanceof Declaration) {
          return interaction.active()
            ? [
                `${declarationName(interaction)}, ${
                  interaction.expiry().expiry() === Infinity
                    ? 'for ever'
                    : `until turn ${interaction.expiry().expiry()}`
                }`,
              ]
            : [];
        }

        if (interaction instanceof WarCall) {
          return [
            `${kind} ${oneWay(interaction)} against ${nameOf(
              interaction.against()
            )}, ${interaction.gold()} gold, ${
              interaction.negotiation() === null ? 'waiting' : 'made'
            }`,
          ];
        }

        return interaction instanceof Negotiation ||
          interaction instanceof Action
          ? []
          : [`${kind} ${oneWay(interaction)}`];
      }),
    snapshot = (): { [what: string]: number | string | null | string[] } =>
      sides.reduce(
        (all, { name }) => ({
          ...all,
          [`${name}'s gold`]: gold(name),
          [`${name}'s government`]:
            game.playerGovernments.getByPlayer(player(name)).current()
              ?.constructor.name ?? null,
          [`${name}'s advances`]: advances(name),
          [`${name}'s research`]:
            game.playerResearch.getByPlayer(player(name)).researching()?.name ??
            null,
          [`${name}'s research progress`]: game.playerResearch
            .getByPlayer(player(name))
            .progress()
            .value(),
          [`${name}'s units`]: game.units
            .getByPlayer(player(name))
            .filter((unit: Unit): boolean => !unit.destroyed())
            .map((unit: Unit): string => {
              const tile = unit.tile();

              return `${tile.x()}, ${tile.y()}`;
            }),
          [`${name}'s cities`]: game.cities
            .getByPlayer(player(name))
            .map((city: City): string => city.name()),
        }),
        // Sorted: which was registered first is nothing a game sees.
        { relations: relations().sort() }
      ),
    changesSince = (before: ReturnType<typeof snapshot>): Changes => {
      const after = snapshot(),
        changes: Changes = {};

      Object.keys(after).forEach((what: string): void => {
        const [was, is] = [before[what], after[what]];

        if (!Array.isArray(was) || !Array.isArray(is)) {
          if (was !== is) {
            changes[what] = [was, is];
          }

          return;
        }

        const left = [...was],
          added = is.filter((entry: string): boolean => {
            const index = left.indexOf(entry);

            if (index !== -1) {
              left.splice(index, 1);
            }

            return index === -1;
          });

        if (left.length + added.length > 0) {
          changes[what] = [
            ...left.map((entry: string) => `- ${entry}`),
            ...added.map((entry: string) => `+ ${entry}`),
          ];
        }
      });

      return changes;
    },
    // How many turns from now the two may meet, up to 40, without moving the game on.
    meetAgainIn = (one: string, other: string): number | null => {
      const now = turn.value();

      try {
        for (let wait = 0; wait <= 40; wait++) {
          turn.set(now + wait);

          if (
            mayNegotiate(
              player(one),
              player(other),
              rules,
              game.interactions,
              turn
            )
          ) {
            return wait;
          }
        }

        return null;
      } finally {
        turn.set(now);
      }
    },
    given = (gift: Advance | Gold): string =>
      gift instanceof Gold ? `${gift.value()} gold` : gift.constructor.name,
    // A proposal's name, as `Answers` has it.
    proposalName = (proposal: unknown): string =>
      proposal instanceof OfferPeaceWithGift
        ? `OfferPeaceWithGift ${proposal.kind()}`
        : proposal instanceof Dialogue
        ? `"${proposal.key()}"`
        : (proposal as object).constructor.name,
    describeStep = (step: IAction): string =>
      step instanceof AdvanceTaken
        ? `"${step.key()}" (${
            (step.advance() as unknown as typeof Advance).name
          })`
        : step instanceof Dialogue
        ? `"${step.key()}"`
        : step instanceof Resolution
        ? `${step.constructor.name} ${proposalName(step.proposal())}`
        : step instanceof ExchangeKnowledge
        ? `${proposalName(step)}: ${step.advances().map(given).join(', ')}`
        : step instanceof OfferPeaceWithGift
        ? `${proposalName(step)}: ${step.gifts().map(given).join(', ')}`
        : step instanceof DemandTribute
        ? `${proposalName(step)}: ${given(step.tribute())}`
        : step instanceof CancelTreaty
        ? `${proposalName(step)} with ${nameOf(step.with())}`
        : step instanceof JoinWar
        ? `${proposalName(step)} against ${nameOf(step.against())}${
            step instanceof JoinWarWithGift ? `: ${given(step.gift())}` : ''
          }`
        : step.constructor.name,
    // Holds talks between the first two players, the first leading, as a client does: `Initiate`, then each step on
    //  offer picked by the player whose step it is, each answer seen through, and the talks registered at their end.
    //  `once` does something as a proposal of that name has just been made.
    talk = async (
      answers: Answers = {},
      {
        between = [sides[0].name, sides[1].name],
        once = {},
      }: {
        between?: [string, string];
        once?: { [proposal: string]: () => void };
      } = {}
    ): Promise<Outcome> => {
      const [leader, other] = between,
        before = snapshot(),
        negotiation = new Negotiation(player(leader), player(other), rules),
        asked = new Map<string, number>(),
        take = async (step: IAction, offered: IAction[]): Promise<void> => {
          log.push(
            `${nameOf(step.by())}: ${describeStep(step)}${
              offered.length > 1
                ? ` [${offered
                    .map((each: IAction) => each.constructor.name)
                    .join(', ')}]`
                : ''
            }`
          );

          // As both who run a meeting do it: web-renderer's worker and simple-ai-client.
          if (step instanceof Resolution) {
            await answer(step, rules);
          } else {
            negotiation.proceed(step);
          }
        },
        pick = (offered: IAction[]): IAction => {
          if (offered.length === 1) {
            return offered[0];
          }

          if (new Set(offered.map((step) => step.by())).size > 1) {
            throw new Error('Both players were offered a step at once.');
          }

          const about = negotiation.lastInteraction()!,
            name =
              about instanceof Dialogue ? about.key() : proposalName(about),
            time = asked.get(name) ?? 0,
            answer = [
              answers[name] ?? (about instanceof Initiate ? 'Accept' : []),
            ].flat(),
            wanted = answer[Math.min(time, answer.length - 1)],
            step = offered.find(
              (step: IAction): boolean => step.constructor.name === wanted
            );

          asked.set(name, time + 1);

          if (step === undefined) {
            throw new Error(
              `${name} was answered ${wanted}, of ${offered
                .map((each) => each.constructor.name)
                .join(', ')}.`
            );
          }

          return step;
        };

      log.splice(0);
      listening = true;

      try {
        await take(new Initiate(player(leader), negotiation, rules), []);

        for (let steps = 0; !negotiation.terminated(); steps++) {
          if (steps === 60) {
            throw new Error(`Talks without an end:\n${log.join('\n')}`);
          }

          const offered = negotiation.nextSteps(),
            step = pick(offered);

          await take(step, offered);
          once[proposalName(step)]?.();
        }
      } finally {
        listening = false;
      }

      game.interactions.register(negotiation);

      if (tosses.length > 0) {
        throw new Error(`${tosses.length} tosses of the coin were never made.`);
      }

      return {
        changes: changesSince(before),
        log: [...log],
        meetAgainIn: meetAgainIn(leader, other),
      };
    };

  // What has gone before the talks.
  const declare =
      (
        DeclarationType: new (...args: any[]) => Declaration
      ): ((one: string, other: string) => void) =>
      (one: string, other: string): void =>
        game.interactions.register(
          new DeclarationType(player(one), player(other), new Never(), rules)
        ),
    // The two have talked before, on turn `when`, with nothing said.
    met = (one: string, other: string, when: number): void => {
      const now = turn.value();

      turn.set(when);
      game.interactions.register(
        new Negotiation(player(one), player(other), rules)
      );
      turn.set(now);
    },
    // A battle between the two, as the rules hear of one.
    // `one`'s unit loses to `other`'s; in an attack by `attacker`'s unit, if it's given.
    fight = (one: string, other: string, attacker?: string): void => {
      const unitOf = (name: string): Unit =>
          game.units.getByPlayer(player(name))[0],
        attack =
          attacker === undefined
            ? null
            : (Object.assign(Object.create(UnitAction.prototype), {
                unit: () => unitOf(attacker),
              }) as UnitAction);

      rules.process(Defeated, unitOf(one), unitOf(other), attack as any);
    },
    // A Diplomat of `asker`'s asks to meet `host`'s leader.
    askToMeet = (asker: string, host: string): void => {
      rules.process(
        LeaderMet,
        game.units.getByPlayer(player(asker))[0],
        player(host)
      );
    },
    // `name`'s turns start, up to the first in which it asks for an audience.
    untilAudienceDue = (name: string): void => {
      let due = false;

      game.engine.once('civ1-diplomacy:audience-due', (): void => {
        due = true;
      });

      for (let turns = 0; !due; turns++) {
        if (turns === 32) {
          throw new Error(`${name} asked for no audience in 32 turns.`);
        }

        turn.set(turn.value() + 1);
        rules.process(TurnStart, player(name));
      }
    };

  return {
    advances,
    askToMeet,
    ceasefire: declare(Ceasefire),
    changesSince,
    endPeace: (one: string, other: string): void =>
      game.interactions
        .getByPlayers(player(one), player(other))
        .forEach((interaction): void => {
          if (interaction instanceof Peace && interaction.active()) {
            interaction.expire(player(one));
          }
        }),
    fight,
    game,
    gold,
    // What a game hears of while `happens` does.
    listen: (happens: () => void): string[] => {
      log.splice(0);
      listening = true;

      try {
        happens();
      } finally {
        listening = false;
      }

      return [...log];
    },
    met,
    meetAgainIn,
    peace: declare(Peace),
    picks,
    player,
    snapshot,
    talk,
    // What the next toss of the coin gives.
    toss: (coin: number): void => {
      tosses.push(coin);
    },
    turn,
    untilAudienceDue,
    vendetta: declare(Vendetta),
    war: declare(War),
  };
};
