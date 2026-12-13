// The other players `unit` makes contact with where it stands (`lib/contact`): every rule's players, together. Which
//  they are is for a rule set to say: civ1-diplomacy's are v474.05's (`Rules/Unit/makes-contact`), and an add-on may
//  add to them. The rule is library-diplomacy's, so that any rule set can ask it and an add-on's rules count in each.
export {
  MakesContact,
  default,
} from '@civ-clone/library-diplomacy/Rules/Unit/MakesContact';
