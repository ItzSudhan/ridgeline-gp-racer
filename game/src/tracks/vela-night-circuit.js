// Vela Night Circuit: a neon street track through a harbour city at night. Square-cut
// corners, the Arcade chicane and the long Boulevard reward late apexes and early braking.

export const VELA_NIGHT_CIRCUIT = {
  id: 'vela',
  name: 'Vela Night Circuit',
  tagline: 'Neon street circuit · Arcade chicane · tight square corners',
  timeOfDay: 'NIGHT',
  points: [
    [0, -220], [180, -222], [260, -210], [285, -160], [280, -40], [250, 0], [170, 10], [140, 50],
    [160, 95], [270, 110], [300, 160], [290, 250], [240, 280], [60, 282], [-120, 280], [-200, 250],
    [-215, 180], [-180, 120], [-230, 60], [-280, 20], [-290, -120], [-260, -200], [-180, -222],
  ],
  cornerNames: ['DOCK GATE', 'TOWER', 'ARCADE CHICANE', 'NEON TURN', 'BOULEVARD', 'METRO', 'CANAL', 'LANTERN', 'PAGODA', 'HARBOUR SWEEP'],
  palette: {
    skyTop: 0x05040f, skyMid: 0x1b1240, skyLow: 0x4a1d6b, fog: 0x1a1236,
    sun: 0x9aa8ff, sunDir: [0.3, 0.6, -0.4], ambient: 0x4a3f7a,
    ground: 0x1a1a24, groundFar: 0x14121e, road: 0x34343f, roadLine: 0x4ff0ff,
    kerbA: 0xff2fa0, kerbB: 0x1a1a1a, barrierA: 0x2a2a38, barrierB: 0x29e6ff,
    accent: 0xff2fa0, water: 0x0c1a3a,
  },
  scenery: 'city',
};
