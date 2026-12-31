import {
  AggressionScale,
  MilitarismScale,
} from '@civ-clone/core-civilization/LeaderScale';
import { daring } from '../lib/standing';
import { BoldnessScale } from '@civ-clone/base-leader-personality/Scales';
import Personality, {
  personalities,
} from '@civ-clone/base-leader-personality/Personality';
import defaultGame from '@civ-clone/core-game/defaultGame';
import { expect } from 'chai';
import { makePeace } from '../lib/declareWar';
import position from './lib/position';
import readers from '../lib/readers';
import wouldGoToWar from '../lib/wouldGoToWar';

// Two computer players on the same land, the first with `attack` against a strength of 4: four times the one over the
//  other, which v474.05 compares, is `attack` itself.
//  The first has three cities, enough to be as bold as its place says.
const pair = (attack: number, leaderMood: -1 | 0 | 1 = 0, cities = 3) =>
  position([
    {
      mood: leaderMood,
      cities: Array(cities).fill(0),
      units: [{ on: 0, attack, defence: 1 }],
    },
    { cities: [0], units: [{ on: 0, attack: 0, defence: 3 }] },
  ]);

// The least attack at which the first goes to war with the second.
const least = (
  leaderMood: -1 | 0 | 1,
  place: (personality: Personality) => void = () => {},
  cities?: number
): number => {
  const registry = defaultGame.extension(personalities);

  for (let attack = 1; attack < 20; attack++) {
    const {
        dependencies,
        players: [player, other],
      } = pair(attack, leaderMood, cities),
      personality = registry.forPlayer(player);

    try {
      place(personality);

      if (wouldGoToWar(dependencies, player, other)) {
        return attack;
      }
    } finally {
      registry.unregister(personality);
    }
  }

  throw new Error('It never goes to war.');
};

describe('how a leader’s boldness moves war or peace between two computer players (civ-clone/web-renderer#2361)', (): void => {
  it('is a step for v474.05’s leaders', (): void => {
    expect([least(-1), least(0), least(1)]).eql([5, 4, 3]);
  });

  it('is up to four for a player with a place of its own, in whole steps, whatever its leader', (): void => {
    ([-1, 0, 1] as (-1 | 0 | 1)[]).forEach((leaderMood): void => {
      expect(
        [-1, -0.5, 0, 0.5, 0.75].map((place: number): number =>
          least(leaderMood, (personality) =>
            personality.setPlace(BoldnessScale, place)
          )
        )
      ).eql([8, 6, 4, 2, 1]);
    });
  });

  it('is one step at most towards war until it has three cities, and as many as ever towards peace', (): void => {
    [0, 1, 2].forEach((cities): void => {
      expect(
        [-1, -0.5, 0, 0.5, 1].map((place: number): number =>
          least(
            0,
            (personality) => personality.setPlace(BoldnessScale, place),
            cities
          )
        ),
        `${cities} cities`
      ).eql(cities === 0 ? [1, 1, 1, 1, 1] : [8, 6, 4, 3, 3]);
    });
    // On its aggression, just the same.
    expect(
      least(1, (personality) => personality.setPlace(AggressionScale, 1), 1)
    ).equal(3);
  });

  it('goes by a place on aggression, which boldness follows, unless there is one on boldness', (): void => {
    expect(
      least(1, (personality) => personality.setPlace(AggressionScale, -1))
    ).equal(8);
    expect(
      least(1, (personality) => {
        personality.setPlace(AggressionScale, -1);
        personality.setPlace(BoldnessScale, 0.5);
      })
    ).equal(2);
  });

  it('sends the boldest to war on next to nothing, but not to break a peace on it', (): void => {
    const registry = defaultGame.extension(personalities),
      // The boldest, or no place of its own, against a defence of 30.
      goes = (attack: number, bold: boolean, peace: boolean): boolean => {
        const {
            dependencies,
            players: [player, other],
          } = position([
            { cities: [0, 0, 0], units: [{ on: 0, attack, defence: 1 }] },
            { cities: [0], units: [{ on: 0, attack: 0, defence: 30 }] },
          ]),
          personality = registry.forPlayer(player);

        try {
          if (bold) {
            personality.setPlace(BoldnessScale, 1);
          }

          if (peace) {
            makePeace(dependencies, player, other);
          }

          return wouldGoToWar(dependencies, player, other);
        } finally {
          registry.unregister(personality);
        }
      };

    expect(goes(1, false, false)).false;
    expect(goes(1, true, false)).true;
    expect(goes(1, true, true)).false;
    expect(goes(8, true, true)).true;
    expect(goes(8, false, true)).false;
  });

  it('is each player’s own, when both have a place', (): void => {
    const registry = defaultGame.extension(personalities),
      {
        dependencies,
        players: [player, other],
      } = position([
        { cities: [0, 0, 0], units: [{ on: 0, attack: 3, defence: 3 }] },
        { cities: [0], units: [{ on: 0, attack: 3, defence: 3 }] },
      ]),
      bold = registry.forPlayer(player),
      cautious = registry.forPlayer(other);

    try {
      bold.setPlace(BoldnessScale, 1);
      cautious.setPlace(BoldnessScale, -1);

      expect([
        wouldGoToWar(dependencies, player, other),
        wouldGoToWar(dependencies, other, player),
      ]).eql([true, false]);
    } finally {
      registry.unregister(bold, cautious);
    }
  });

  it('leaves a player with a place of its own on something else as its leader has it', (): void => {
    expect(
      least(1, (personality) => personality.setPlace(MilitarismScale, -1))
    ).equal(3);
  });

  it('counts at the far end as four, and in talks with a person still as one', (): void => {
    const {
        dependencies,
        players: [player, other],
      } = pair(4),
      registry = defaultGame.extension(personalities),
      personality = registry.forPlayer(player);

    try {
      personality.setPlace(BoldnessScale, 1);

      expect(daring(dependencies, player)).equal(4);
      // What `stance` reads.
      expect(readers(dependencies).mood(player)).equal(1);
    } finally {
      registry.unregister(personality);
    }
  });
});
