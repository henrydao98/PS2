import type { Related } from './content';

/* "Narrow this answer" flows — from frames 1.01–3.12 of the prototype.
   Each factor is optional: fill in what you know, skip the rest. */

export interface Factor {
  id: string;
  label: string;
  hint: string;
  kind: 'address' | 'choice';
  options?: string[];
  optional?: boolean;
  short?: (v: string) => string; // label shown on the chip once chosen
  /** Address factors can be checked against WebGIS layers (sets `protected` / `protectedName`). */
  check?: 'trees';
}

export interface FlowResult {
  answer?: {
    headline: string;
    body: string;
    simpleHeadline: string;
    simpleBody: string;
    ruleChange?: { title: string; text: string; by: string; earlierId?: string };
    /** Document the answer comes from ("Open the source"). */
    sourceId?: string;
  };
  fits: string[]; // doc ids that fit this situation (shown on top)
}

export interface Flow {
  id: string;
  title: string;
  crumb: string;
  sources: number;
  factors: Factor[];
  notAsked: string;
  addressNote: (addr: string) => string;
  docs: string[];
  often: Related[];
  resolve: (s: Record<string, string>) => FlowResult;
}

const dk = 'Doesn’t know';

export const FLOWS: Record<string, Flow> = {
  room: {
    id: 'room',
    title: 'rent out a room',
    crumb: 'rent out a room',
    sources: 5,
    notAsked: 'Age, income and nationality don’t change this answer. They are not asked.',
    addressNote: () => 'In Den Haag',
    factors: [
      { id: 'address', label: 'Address', hint: 'Where is the home?', kind: 'address' },
      { id: 'housing', label: 'Housing', hint: 'Owner, tenant or landlord', kind: 'choice', options: ['Owner, lives there', 'Tenant, lives there', 'Landlord, doesn’t live there', dk] },
      {
        id: 'household',
        label: 'Household',
        hint: 'Who lives there and how many tenants',
        kind: 'choice',
        options: ['Lives alone + 1 tenant', 'Lives alone + 2 or more', 'With partner or family + 1 tenant', 'With partner or family + 2 or more', dk],
        short: (v) => v.replace('Lives alone', 'Alone'),
      },
      { id: 'business', label: 'Private or business', hint: 'For a person or a business?', kind: 'choice', options: ['Private', 'Business', dk] },
    ],
    docs: ['kamerbewoning', 'conversion-permit', 'tourist-rental', 'room-rental-kb', 'register-tenant'],
    often: [
      { q: 'Register the tenant at the address', to: '/result/register-tenant' },
      { q: 'Renting a room to tourists', to: '/result/tourist-rental', hint: 'most looked at next' },
      { q: 'How much can a room cost?', to: 'rent benefit' },
    ],
    resolve: (s) => {
      const fits: string[] = [];
      if (s.housing === 'Owner, lives there' || s.housing === 'Tenant, lives there') fits.push('kamerbewoning');
      if (s.housing === 'Landlord, doesn’t live there') fits.push('conversion-permit');
      if (!s.housing || s.housing === dk || !s.household || s.household === dk) return { fits };
      if (s.business === 'Business') {
        return {
          fits: ['conversion-permit'],
          answer: {
            headline: 'No, renting out rooms as a business needs a conversion permit.',
            body: 'When the rooms are rented out by a business, the home counts as converted. Apply for a conversion permit (omzettingsvergunning) first.',
            simpleHeadline: 'For a business you need a permit first.',
            simpleBody: 'A business that rents out rooms always needs a conversion permit. Apply before the tenants move in.',
          },
        };
      }
      const one = s.household.endsWith('+ 1 tenant');
      if (s.housing === 'Landlord, doesn’t live there' || !one) {
        return {
          fits: ['conversion-permit', 'kamerbewoning'],
          answer: {
            headline: 'No, a conversion permit is needed.',
            body: one
              ? 'The owner does not live in the home. Renting it out as rooms needs a conversion permit (omzettingsvergunning).'
              : 'With 2 or more tenants the home counts as room rental. A conversion permit (omzettingsvergunning) is needed.',
            simpleHeadline: 'You need a permit for this.',
            simpleBody: 'For this situation you first need a conversion permit. Without it, renting out the rooms is not allowed.',
          },
        };
      }
      return {
        fits: ['kamerbewoning', 'register-tenant'],
        answer: {
          headline: 'Yes, this is allowed without a permit.',
          body: 'One person lives in the home and wants to rent out 1 room to 1 person. Then no permit is needed. To rent out more rooms later, see the conversion permit (omzettingsvergunning).',
          simpleHeadline: 'Yes, you can do this. No permit is needed.',
          simpleBody: 'You live in the home and rent one room to one person. That is fine. For more rooms you need a permit.',
        },
      };
    },
  },

  housing: {
    id: 'housing',
    title: 'permit renting a home',
    crumb: 'housing permit',
    sources: 4,
    notAsked: 'Work and health don’t change this answer. They are not asked.',
    addressNote: () => 'In Den Haag',
    factors: [
      { id: 'address', label: 'Address', hint: 'Where is the home?', kind: 'address' },
      {
        id: 'rent',
        label: 'Rent and income',
        hint: 'Basic rent per month. Income isn’t needed here.',
        kind: 'choice',
        options: ['Up to €932.93', '€932.93 to €1,228.07', 'Above €1,228.07', dk],
        short: (v) => (v.startsWith('€932') ? 'Rent €932–€1,228' : v.startsWith('Up') ? 'Rent up to €932' : v.startsWith('Above') ? 'Rent above €1,228' : v),
      },
      { id: 'household', label: 'Household', hint: '1 person or 2 or more', kind: 'choice', options: ['1 person', '2 or more', dk] },
      { id: 'age', label: 'Age', hint: 'Only for homes for young people or seniors.', kind: 'choice', options: ['Under 23', '23 to 65', '65 or older', dk], optional: true },
      {
        id: 'allowed',
        label: 'Allowed to live in the Netherlands',
        hint: 'Dutch or has a residence permit. Nationality is not asked.',
        kind: 'choice',
        options: ['Yes', 'No', dk],
        short: (v) => (v === 'Yes' ? 'Allowed' : v === 'No' ? 'Not allowed' : v),
      },
    ],
    docs: ['housing-permit', 'rent-benefit', 'home-seeker', 'housing-permit-kb'],
    often: [
      { q: 'Applying for a housing permit', to: '/result/housing-permit' },
      { q: 'What does a housing permit cost?', to: '/result/housing-permit', hint: 'most looked at next' },
      { q: 'Registering at a new address', to: '/result/register-tenant' },
    ],
    resolve: (s) => {
      if (!s.rent || s.rent === dk) return { fits: [] };
      if (s.allowed === 'No') {
        return {
          fits: ['housing-permit', 'housing-permit-kb'],
          answer: {
            headline: 'A housing permit cannot be given.',
            body: 'Only people who are allowed to live in the Netherlands can get a housing permit. Refer the caller to the IND for questions about a residence permit.',
            simpleHeadline: 'This permit is not possible right now.',
            simpleBody: 'You can only get this permit if you are allowed to live in the Netherlands.',
          },
        };
      }
      if (s.rent.startsWith('Above')) {
        return {
          fits: ['housing-permit'],
          answer: {
            headline: 'No, a housing permit is not needed.',
            body: 'A rental home with a basic rent above €1,228.07 does not need a housing permit.',
            simpleHeadline: 'No, you don’t need a permit.',
            simpleBody: 'The rent is high enough. For this home no housing permit is needed.',
          },
        };
      }
      const band = s.rent.startsWith('Up') ? 'up to €932.93' : 'between €932.93 and €1,228.07';
      return {
        fits: ['housing-permit', 'housing-permit-kb'],
        answer: {
          headline: 'Yes, you need a housing permit.',
          body: `A rental home with a rent ${band} needs a housing permit.`,
          simpleHeadline: 'Yes, you need a permit to live there.',
          simpleBody: `The rent is ${band}. For homes with this rent you need a housing permit first.`,
        },
      };
    },
  },

  parking: {
    id: 'parking',
    title: 'parking permit for my new address',
    crumb: 'parking permit new address',
    sources: 5,
    notAsked: 'Age and income don’t change this answer. They are not asked.',
    addressNote: () => 'In parking zone Centrum (C1)',
    factors: [
      { id: 'address', label: 'Address', hint: 'The new address', kind: 'address' },
      { id: 'registered', label: 'Registered in Den Haag', hint: 'Registered at this address?', kind: 'choice', options: ['Yes', 'Not yet, just moved', dk] },
      { id: 'vehicle', label: 'Vehicle', hint: 'Whose name is the licence plate in?', kind: 'choice', options: ['Own name', 'Lease or company car', 'No car yet', dk] },
      { id: 'kind', label: 'Private or business', hint: 'Resident or business', kind: 'choice', options: ['Resident', 'Business', dk] },
      { id: 'second', label: 'Second car at this address', hint: 'Only if a permit already exists.', kind: 'choice', options: ['Yes', 'No'], optional: true },
      { id: 'disabled', label: 'Disabled parking card', hint: 'Only if this applies.', kind: 'choice', options: ['Has a card', 'No'], optional: true },
    ],
    docs: ['apply-parking-permit', 'handling-parking-application', 'parking-permit-cost', 'paid-parking-zones', 'disabled-parking'],
    often: [
      { q: 'What does a parking permit cost?', to: '/result/parking-permit-cost' },
      { q: 'Visitor parking pass', to: '/result/visitor-pass', hint: 'most looked at next' },
      { q: 'Waiting time in this zone', to: 'can a second car get a parking permit?' },
    ],
    resolve: (s) => {
      const fits = s.address ? ['apply-parking-permit'] : [];
      if (s.disabled === 'Has a card') fits.push('disabled-parking');
      const ready = s.address && s.registered && s.vehicle && s.kind;
      if (!ready || [s.registered, s.vehicle, s.kind].includes(dk)) return { fits };
      if (s.registered !== 'Yes') {
        return {
          fits: ['handling-parking-application', ...fits],
          answer: {
            headline: 'First register at the new address. Then the permit can be applied for.',
            body: 'The online form checks the registration in the BRP. Registering at the new address usually takes up to 5 working days.',
            simpleHeadline: 'First tell the municipality you moved.',
            simpleBody: 'After you are registered at the new address, you can apply for the permit.',
          },
        };
      }
      if (s.kind === 'Business') {
        return {
          fits: ['handling-parking-application', ...fits],
          answer: {
            headline: 'A business applies for a business parking permit, not a resident permit.',
            body: 'Businesses in the zone use a separate business permit. The resident permit is only for people registered at the address.',
            simpleHeadline: 'For a business there is a different permit.',
            simpleBody: 'Businesses cannot get a resident permit. They apply for a business permit.',
          },
        };
      }
      if (s.vehicle === 'No car yet') {
        return {
          fits,
          answer: {
            headline: 'The permit can be applied for once the car is registered.',
            body: 'The application needs a licence plate. The caller can apply as soon as the car is in their name or a lease contract is available.',
            simpleHeadline: 'You need the car first.',
            simpleBody: 'Apply when you have the licence plate.',
          },
        };
      }
      if (s.second === 'Yes') {
        return {
          fits: [...fits, 'parking-permit-cost'],
          answer: {
            headline: 'A second parking permit is not given directly.',
            body: 'There is already a permit at this address. Since 1 January 2026 a second permit goes on a waiting list.',
            simpleHeadline: 'You go on a waiting list for a second permit.',
            simpleBody: 'This address already has a permit. A second one is not given straight away.',
            ruleChange: {
              title: 'This rule changed on 1 January 2026',
              text: 'Before that date a second permit was given directly. An application made before 1 January 2026 is still handled with the old rule.',
              by: 'Added by knowledge officer Susana · 2 Jan 2026',
            },
          },
        };
      }
      return {
        fits: [...fits, 'handling-parking-application', 'parking-permit-cost'],
        answer: {
          headline: 'You can apply for a resident parking permit in zone Centrum (C1).',
          body:
            s.vehicle === 'Lease or company car'
              ? 'The new address is in parking zone Centrum (C1). You are registered at this address. For a lease or company car, upload the lease contract with your name on it.'
              : 'The new address is in parking zone Centrum (C1). You are registered at this address and the car is in your own name.',
          simpleHeadline: 'Yes, you can get a parking permit.',
          simpleBody: 'Your new address is in a paid parking zone. You can apply online with DigiD.',
        },
      };
    },
  },
  tree: {
    id: 'tree',
    title: 'cut down a tree',
    crumb: 'tree felling permit',
    sources: 5,
    notAsked: 'The kind of tree and the reason for cutting it don’t change this answer. They are not asked.',
    addressNote: () => 'Checked in the WebGIS',
    factors: [
      { id: 'address', label: 'Address', hint: 'The WebGIS checks if it is a protected area', kind: 'address', check: 'trees' },
      { id: 'garden', label: 'Front or back garden', hint: 'Where does the tree stand?', kind: 'choice', options: ['Back garden', 'Front garden', 'Side garden, seen from the street', dk], short: (v) => v.replace(', seen from the street', '') },
      {
        id: 'trunk',
        label: 'How thick the trunk is',
        hint: 'At 1.30 m high. 63 cm around ≈ 20 cm thick.',
        kind: 'choice',
        options: ['Less than 10 cm', '10 to 20 cm', '20 cm or more', dk],
        short: (v) => (v === dk ? v : `Trunk ${v.replace(' or more', '+').replace('Less than ', '< ')}`),
      },
      { id: 'owner', label: 'Owner or tenant', hint: 'Only the owner of the land can apply', kind: 'choice', options: ['Owner', 'Tenant', dk] },
    ],
    docs: ['tree-felling', 'tree-kb', 'protected-trees-map', 'replanting', 'tree-roots-tiles'],
    often: [
      { q: 'Is the whole street protected?', to: 'is the whole street protected?', hint: 'most looked at next' },
      { q: 'How do I apply for the permit?', to: 'how do I apply for a tree felling permit?' },
      { q: 'My neighbour didn’t need a permit. Did the rules change?', to: 'did the tree rules change?' },
    ],
    resolve: (s) => {
      const prot = s.protected === 'yes';
      const fits: string[] = s.address ? ['protected-trees-map'] : [];
      if (!s.trunk || s.trunk === dk) return { fits: ['tree-kb', ...fits] };
      if (s.trunk === 'Less than 10 cm') {
        return {
          fits: ['tree-felling', ...fits],
          answer: {
            headline: 'No, a tree this thin can be cut down without a permit.',
            body: 'A permit is only needed from a trunk of 10 cm in a protected area, and from 20 cm everywhere else.',
            simpleHeadline: 'Yes, you can cut it down yourself.',
            simpleBody: 'The trunk is thin. For a tree this small you do not need a permit.',
            sourceId: 'tree-felling',
          },
        };
      }
      const front = s.garden === 'Front garden' || s.garden?.startsWith('Side');
      const big = s.trunk === '20 cm or more';
      if (!big && !s.address && !front) return { fits: ['tree-kb', 'protected-trees-map'] };
      if (!big && !prot && !front) {
        return {
          fits: ['tree-felling', ...fits],
          answer: {
            headline: 'No permit is needed: back garden, outside a protected area, trunk under 20 cm.',
            body: 'The address is not in a protected area, so the limit is 20 cm. Below that the tree can be cut down without a permit.',
            simpleHeadline: 'Yes, you can cut it down without a permit.',
            simpleBody: 'The tree is not in a protected area and the trunk is under 20 cm.',
            sourceId: 'tree-felling',
          },
        };
      }
      const where = prot && s.protectedName ? ` The address is in a protected area (${s.protectedName}).` : '';
      const ruleChange = {
        title: 'The rules changed on 1 January 2024',
        text: 'With the new Environment Act (Omgevingswet) the tree rules moved to the omgevingsplan. Before, a tree in a back garden outside a protected area was free up to 30 cm. Applications made before 1 January 2024 still follow the old rules.',
        by: 'Added by knowledge officer Susana · 3 Jan 2024',
        earlierId: 'tree-felling-2023',
      };
      if (s.owner === 'Tenant') {
        return {
          fits: ['tree-felling', 'replanting', ...fits],
          answer: {
            headline: 'Yes, a permit is needed — and the owner has to apply for it.',
            body: `A tenant cannot apply for a [[kapvergunning]].${where} Ask the owner or landlord to apply through the Omgevingsloket. The permit comes with a [[herplantplicht]].`,
            simpleHeadline: 'Yes, a permit is needed. Ask the owner of the house.',
            simpleBody: 'You rent the house, so the owner must ask for the permit. They also have to plant a new tree later.',
            ruleChange,
            sourceId: 'tree-felling',
          },
        };
      }
      return {
        fits: ['tree-felling', 'replanting', ...fits],
        answer: {
          headline: 'Yes, a permit is needed, plus a duty to replant.',
          body: `The trunk is ${big ? '20 cm or more' : 'over 10 cm'}${front && !big ? ' and the tree stands in the front garden' : ''}.${where} Apply for a [[kapvergunning]] (environmental permit for felling) through the Omgevingsloket. The permit comes with a [[herplantplicht]]: a new tree within 12 months.`,
          simpleHeadline: 'No, you need permission first. And later you plant a new tree.',
          simpleBody: 'The tree is big, so you must ask the municipality first. After cutting it down, you plant a new tree within a year.',
          ruleChange,
          sourceId: 'tree-felling',
        },
      };
    },
  },
};
