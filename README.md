# civ1-diplomacy

Civilization's diplomacy (v474.05), as rules on `base-diplomacy`, under `civ1-diplomacy:` ids. The numbers come from
the original's code (OpenCivOne's decompile, cited in each rule).

- **Contact:** units next to another player's units make contact (`Rules/Unit/moved`).
- **Meetings** (`Rules/Negotiation/step`): led by the computer player, with v474.05's order and numbers: a welcome, an
  exchange of knowledge, tribute in gold or an advance, a peace offer (sweetened with an advance or gold when it's
  refused), a call to cancel a treaty with a third player, and war. A Republic's or a Democracy's Senate signs a
  peace its player refuses (civ-clone/web-renderer#133). A person answers; after the hand-over at peace, a
  person may demand tribute. How often players meet (`Rules/Player/may-negotiate`): a computer player and a person 16
  turns after they last met, or 32 after a treaty was signed; two computer players at first contact, then on one turn
  in four, the same turns for the two all game, and never while either holds a Vendetta.
- **Who meets** (`Rules/Unit/meets`): a land unit on land meets the owners of the units beside it on land, aircraft
  aside, each turn as well as after a move, so units that stand side by side meet again whenever the two may talk.
- **What is agreed** (`Rules/Deal/terms`): each proposal in a meeting puts a deal (core-deal), of gold, advances, peace
  and the end of a peace with a third player, which is carried out as it's accepted. Registering these rules also brings
  in those terms' own packages, and replaces their checks where Civilization's leaders differ: a tribute or a gift is
  paid whatever the payer has.
- **What an answer means** (`Rules/Proposal/resolved`): the rest of what follows an answer, such as who won't forget it,
  as well as war, peace between computer players and the peace a Senate signs, none of which are deals. A proposal
  without a deal, from an older save, is given here. `AdvanceTaken` records what a computer player took in an exchange.
- **Peace on Chieftain** (`lib/withdraw`): a computer player that makes peace with a person removes its units from
  the squares that person's cities can work, unless another player's city is nearer.
- **Treaties:** `Peace` and `War` (re-exported from base-diplomacy's declarations in `Declarations`). Any two players
  who have met without a peace are at war. A computer player keeping a peace it means to break drops it one turn in
  three, without a word (`Rules/Player/turn-start`); a treaty ended is announced to both players
  (`Rules/Declaration/expired`, `player:declaration-expired`).
- **Vendettas:** everyone with a unit or a city under a nuclear strike holds it against the player who launched it
  (`Rules/Unit/detonated`).
- **Thefts:** a city's record of the advances stolen from it is forgotten when it's captured (`Rules/City/captured`).

A person can't open talks or make proposals of their own in Civilization; the generic pieces in base-diplomacy that
Civilization II's rules use for that aren't registered here (civ-clone/web-renderer#1071).
