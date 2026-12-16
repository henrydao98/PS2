import type { Ctx } from './expoQuestions';

/* What to do next once the caller has given their address (see AddressView), per topic of the call. */

export interface Next {
  q: string;
  to: string;
}

export const ADDRESS_NEXT: Record<Ctx | 'none', { en: Next[]; nl: Next[] }> = {
  tree: {
    en: [
      { q: 'Can the caller cut down the tree?', to: 'can I cut down a tree in my garden?' },
      { q: 'Is the whole street protected?', to: 'is the whole street protected?' },
    ],
    nl: [
      { q: 'Mag de beller de boom kappen?', to: 'mag ik een boom kappen in mijn tuin?' },
      { q: 'Is de hele straat beschermd?', to: 'is de hele straat beschermd?' },
    ],
  },
  waste: {
    en: [
      { q: 'Where is the closest drop-off point?', to: 'where is the closest drop-off point?' },
      { q: 'Which day is bulky waste picked up here?', to: 'which day is bulky waste picked up?' },
    ],
    nl: [
      { q: 'Waar is het dichtstbijzijnde afvalbrengstation?', to: 'waar is het dichtstbijzijnde afvalbrengstation?' },
      { q: 'Op welke dag wordt hier grofvuil opgehaald?', to: 'welke dag wordt grofvuil opgehaald?' },
    ],
  },
  care: {
    en: [{ q: 'What help can he get at home?', to: 'help at home for my father' }],
    nl: [{ q: 'Welke hulp kan hij thuis krijgen?', to: 'hulp thuis voor mijn vader' }],
  },
  none: { en: [], nl: [] },
};

/** Without a topic: what is the question about? */
export const ADDRESS_TOPICS: { en: Next[]; nl: Next[] } = {
  en: [
    { q: 'A tree in the garden', to: 'can I cut down a tree in my garden?' },
    { q: 'Bulky waste', to: 'bulky waste' },
    { q: 'Help at home', to: 'help at home for my father' },
  ],
  nl: [
    { q: 'Een boom in de tuin', to: 'mag ik een boom kappen in mijn tuin?' },
    { q: 'Grofvuil', to: 'grofvuil' },
    { q: 'Hulp thuis', to: 'hulp thuis voor mijn vader' },
  ],
};
