// The seven rival drivers: names, liveries, car and a personality that changes how the AI
// brakes, defends, drafts and takes risks.

export const RIVALS = [
  { id: 'voss', name: 'Mara Voss', short: 'VOSS', car: 'lancer', livery: [0xe8e8f0, 0xd2232a], number: 7,
    personality: 'LATE BRAKER', skill: 0.985, brakeBias: 0.82, aggression: 0.8, line: 0.0, defend: 0.3, draftLove: 0.5 },
  { id: 'okafor', name: 'Juno Okafor', short: 'OKAFOR', car: 'vanta', livery: [0x1b8f5a, 0xf2d23c], number: 11,
    personality: 'SMOOTH', skill: 0.98, brakeBias: 1.0, aggression: 0.3, line: -1.5, defend: 0.2, draftLove: 0.4 },
  { id: 'brandt', name: 'Teo Brandt', short: 'BRANDT', car: 'vanta', livery: [0x222226, 0xff7a1a], number: 23,
    personality: 'BLOCKER', skill: 0.965, brakeBias: 0.95, aggression: 0.5, line: 1.0, defend: 1.0, draftLove: 0.2 },
  { id: 'fenn', name: 'Isla Fenn', short: 'FENN', car: 'lancer', livery: [0x8fd3ff, 0x1d3f8f], number: 4,
    personality: 'DRAFTER', skill: 0.97, brakeBias: 0.97, aggression: 0.4, line: 0.5, defend: 0.2, draftLove: 1.0 },
  { id: 'kade', name: 'Rafi Kade', short: 'KADE', car: 'kestrel', livery: [0xb31bd6, 0x111111], number: 66,
    personality: 'AGGRESSIVE', skill: 0.975, brakeBias: 0.86, aggression: 1.0, line: -0.5, defend: 0.6, draftLove: 0.6 },
  { id: 'hale', name: 'Noor Hale', short: 'HALE', car: 'kestrel', livery: [0xf4f0e6, 0x2a7de1], number: 3,
    personality: 'CONSISTENT', skill: 0.96, brakeBias: 1.02, aggression: 0.2, line: 1.8, defend: 0.3, draftLove: 0.3 },
  { id: 'moreau', name: 'Dex Moreau', short: 'MOREAU', car: 'lancer', livery: [0xffd400, 0x161616], number: 88,
    personality: 'WILDCARD', skill: 0.955, brakeBias: 0.9, aggression: 0.9, line: -1.8, defend: 0.5, draftLove: 0.7 },
];

/** The player's entry in the field. */
export function playerDriver(carId, livery = [0xff3b30, 0xffffff]) {
  return { id: 'player', name: 'You', short: 'YOU', car: carId, livery, number: 1, personality: 'PLAYER', skill: 1, brakeBias: 1, aggression: 0.5, line: 0, defend: 0, draftLove: 0 };
}
