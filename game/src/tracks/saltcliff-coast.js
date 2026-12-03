// Saltcliff Coast: a sunset cliff road. A long seafront straight ends in the Lighthouse
// hairpin, climbs back through the Gull esses and sweeps round the Quarry bend to the line.

export const SALTCLIFF_COAST = {
  id: 'saltcliff',
  name: 'Saltcliff Coast',
  tagline: 'Sunset cliff road · seafront straight · Lighthouse hairpin',
  timeOfDay: 'SUNSET',
  points: [
    [-100, 285], [100, 290], [260, 275], [350, 225], [385, 150], [350, 95], [285, 100], [240, 150],
    [170, 175], [110, 140], [90, 70], [30, 20], [-60, 10], [-160, 40], [-230, 10], [-300, -40],
    [-380, 0], [-400, 110], [-360, 210], [-250, 270],
  ],
  cornerNames: ['LIGHTHOUSE', 'GULL ESSES', 'GULL EXIT', 'TIDE KINK', 'QUARRY', 'VILLA', 'OLIVE BEND', 'SMUGGLER', 'CAPE SWEEP'],
  palette: {
    skyTop: 0x2b2a6b, skyMid: 0xf06a4a, skyLow: 0xffc27a, fog: 0xf3a071,
    sun: 0xffe2a8, sunDir: [-0.2, 0.12, 1], ambient: 0x8a6a8a,
    ground: 0x7d8f4e, groundFar: 0x9a7a52, road: 0x5c5a66, roadLine: 0xf5efe0,
    kerbA: 0xd9342b, kerbB: 0xf6f1e6, barrierA: 0xf2f2f2, barrierB: 0x1f6fc2,
    accent: 0xff8a3d, water: 0x2f5f9a,
  },
  scenery: 'coast',
};
