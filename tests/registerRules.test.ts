import { defaultGame } from '@civ-clone/core-game';
import { expect } from 'chai';
import '../registerRules';

describe('registerRules', (): void => {
  it('should register every sighting rule (civ-clone/web-renderer#955)', (): void => {
    const ids = defaultGame.rules.entries().map((rule) => rule.id());

    expect(ids).to.include.members([
      'civ1-diplomacy:city/captured/sighting',
      'civ1-diplomacy:city/created/sighting',
      'civ1-diplomacy:city/transferred/sighting',
      'civ1-diplomacy:player/visibility-changed/sighting',
    ]);
  });
});
