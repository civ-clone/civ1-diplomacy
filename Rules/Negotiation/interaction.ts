import { IInteraction } from '@civ-clone/core-diplomacy/Interaction';
import Dependencies from '../../lib/Dependencies';
import Effect from '@civ-clone/core-rule/Effect';
import Interaction from '@civ-clone/core-diplomacy/Rules/Negotiation/Interaction';
import Negotiation from '@civ-clone/core-diplomacy/Negotiation';
import Never from '@civ-clone/core-diplomacy/Expiries/Never';
import Peace from '@civ-clone/base-diplomacy-declaration-peace/Peace';
import ShamPeace from '@civ-clone/library-diplomacy/Declarations/ShamPeace';
import Terminate from '@civ-clone/core-diplomacy/Negotiation/Terminate';
import { activeDeclarations } from '../../lib/declareWar';
import { heldBy } from '@civ-clone/library-diplomacy/lib/holds';
import { forgetFought, warCallIn } from '../../lib/warCall';
import { knownMeeting } from '../../lib/meeting';

export const getRules = (dependencies: Dependencies): Interaction[] => [
  new Interaction(
    'civ1-diplomacy:negotiation/interaction/register',
    new Effect((interaction: IInteraction): void =>
      dependencies.interactionRegistry.register(interaction)
    )
  ),

  // A computer player that backed off from a treaty partner it wanted to threaten keeps the peace for now, and means
  //  to drop it (`MeetWithKing.cs` L644-660, flag 0x100).
  new Interaction(
    'civ1-diplomacy:negotiation/interaction/sham-peace',
    new Effect((interaction: IInteraction, negotiation: Negotiation): void => {
      const meeting = knownMeeting(negotiation);

      // Only an audience with the human leaves one (civd `AUDIENCE.C:219`): two computer players' meeting sets no such
      //  flag.
      if (
        !(interaction instanceof Terminate) ||
        meeting === null ||
        meeting.computer !== null ||
        !meeting.stance.sham ||
        warCallIn(dependencies, negotiation) !== null ||
        activeDeclarations(dependencies, Peace, meeting.player, meeting.other)
          .length === 0 ||
        heldBy(
          ShamPeace,
          meeting.player,
          meeting.other,
          dependencies.interactionRegistry
        ) !== null
      ) {
        return;
      }

      dependencies.interactionRegistry.register(
        new ShamPeace(
          meeting.player,
          meeting.other,
          new Never(),
          dependencies.ruleRegistry
        )
      );
    })
  ),
  // An audience with the person, at its end, clears what the two have fought, both ways (civd `AUDIENCE.C` ~629;
  //  civ-clone/web-renderer#1788). Not a leader's call to war, which is held apart (`DIPLOMAC.C` ~66-114) and works
  //  out no meeting.
  new Interaction(
    'civ1-diplomacy:negotiation/interaction/clears-fought',
    new Effect((interaction: IInteraction, negotiation: Negotiation): void => {
      const meeting = knownMeeting(negotiation);

      if (
        !(interaction instanceof Terminate) ||
        meeting === null ||
        meeting.computer !== null ||
        warCallIn(dependencies, negotiation) !== null
      ) {
        return;
      }

      forgetFought(dependencies, meeting.player, meeting.other);
    })
  ),
];

export default getRules;
