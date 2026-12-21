import cityCaptured from './Rules/City/captured';
import cityCreated from './Rules/City/created';
import cityTransferred from './Rules/City/transferred';
import declarationExpired from './Rules/Declaration/expired';
import negotiationInteraction from './Rules/Negotiation/interaction';
import negotiationRestartsClock from './Rules/Negotiation/restarts-clock';
import negotiationStep from './Rules/Negotiation/step';
import playerGovernmentChanged from './Rules/Player/government-changed';
import playerMayNegotiate from './Rules/Player/may-negotiate';
import playerTurnStart from './Rules/Player/turn-start';
import playerVisibilityChanged from './Rules/Player/visibility-changed';
import proposalResolved from './Rules/Proposal/resolved';
import offerRules from '@civ-clone/base-diplomacy/lib/rules/offers';
import shamPeaceEndedRules from '@civ-clone/base-diplomacy/lib/rules/shamPeaceEnded';
import registerDealTerms from './Rules/Deal/terms';
import interactionCreated from './Rules/Interaction/created';
import unitDefeated from './Rules/Unit/defeated';
import unitDetonated from './Rules/Unit/detonated';
import unitLeaderMet from './Rules/Unit/leader-met';
import unitMeets from './Rules/Unit/meets';
import tileImprovementBuilt from './Rules/TileImprovement/built';
import unitCreated from './Rules/Unit/created';
import unitMakesContact from './Rules/Unit/makes-contact';
import unitMoved from './Rules/Unit/moved';
import City from '@civ-clone/core-city/City';
import Dependencies from './lib/Dependencies';
import Player from '@civ-clone/core-player/Player';
import { SdiDefence } from '@civ-clone/library-city/CityImprovements';
import { Game, defaultGame } from '@civ-clone/core-game';
import { republican } from './lib/standing';

export const dependenciesOf = (game: Game): Dependencies => ({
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

export const register = (game: Game): void => {
  const dependencies = dependenciesOf(game),
    sightingDependencies = {
      cityRegistry: game.cities,
      interactionRegistry: game.interactions,
      playerWorldRegistry: game.playerWorlds,
      ruleRegistry: game.rules,
      turn: game.turn,
    };

  registerDealTerms(game, dependencies);

  game.rules.register(
    ...cityCaptured(game.interactions, sightingDependencies),
    ...cityCreated(sightingDependencies),
    ...cityTransferred(sightingDependencies),
    ...declarationExpired(game.engine, game.interactions),
    ...interactionCreated(dependencies),
    ...negotiationInteraction(dependencies),
    ...negotiationRestartsClock(dependencies),
    ...negotiationStep(dependencies, game.rng),
    // Peace one person offers another. A Republic's or a Democracy's Senate makes it accept, as in a leader's meeting
    //  (civd `AUDIENCE.C` ~408, `overruled`).
    ...offerRules('civ1-diplomacy', dependencies, {
      senateAccepts: (player: Player): boolean =>
        republican(dependencies, player),
    }),
    ...playerGovernmentChanged(dependencies),
    ...playerMayNegotiate(dependencies),
    ...playerTurnStart(dependencies, game.rng, game.engine),
    ...playerVisibilityChanged(sightingDependencies),
    ...proposalResolved(dependencies, game.rng),
    ...unitDefeated(dependencies, game.engine),
    // A sham peace only marks a sneak attack where its holder dropped the peace (civ-clone/web-renderer#2283).
    ...shamPeaceEndedRules('civ1-diplomacy', dependencies),
    ...unitLeaderMet(dependencies),
    ...unitDetonated(dependencies, (city: City): boolean =>
      game.cityImprovements
        .getByCity(city)
        .some((improvement): boolean => improvement instanceof SdiDefence)
    ),
    ...unitMeets(dependencies),
    ...tileImprovementBuilt(dependencies),
    ...unitCreated(dependencies),
    ...unitMakesContact(dependencies),
    ...unitMoved(dependencies)
  );
};

// The plugin loader imports each package for this side effect. Until it passes
// a `Game` of its own, dropping it would produce a game with silently absent
// rules — no error, just wrong behaviour.
register(defaultGame);

export default register;
