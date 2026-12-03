// Redmesa Canyon: a fast desert run under red mesas. Flowing high-speed sweepers, one
// brutal Devil Elbow hairpin and a long canyon straight made for slipstreaming.

export const REDMESA_CANYON = {
  id: 'redmesa',
  name: 'Redmesa Canyon',
  tagline: 'Desert canyon · flowing sweepers · slipstream straight',
  timeOfDay: 'MIDDAY',
  points: [
    [0, -340], [200, -330], [330, -260], [370, -140], [300, -40], [200, -20], [150, 60], [220, 150],
    [330, 200], [320, 320], [180, 370], [20, 330], [-60, 240], [-160, 250], [-280, 300], [-380, 220],
    [-360, 80], [-250, 20], [-300, -100], [-330, -230], [-200, -320],
  ],
  cornerNames: ['MESA ONE', 'RATTLER', 'DUST BOWL', 'COYOTE', 'ARCH', 'DRY WASH', 'BUTTE', 'SIDEWINDER', 'HOODOO', 'SALT FLAT', 'VULTURE', 'RIMROCK', 'GULCH', 'DEVIL ELBOW', 'SUNDOWN'],
  palette: {
    skyTop: 0x2f7fd6, skyMid: 0x8cc4ee, skyLow: 0xf3d9b0, fog: 0xe9c99a,
    sun: 0xfff3dc, sunDir: [0.5, 0.8, 0.3], ambient: 0xb08a6a,
    ground: 0xd08b4f, groundFar: 0xc27a43, road: 0x5e5752, roadLine: 0xfff2c8,
    kerbA: 0xe8c21e, kerbB: 0x2a2a2a, barrierA: 0xe8e2d4, barrierB: 0xd9541e,
    accent: 0xffb02e, water: 0x4a8ab0,
  },
  scenery: 'desert',
};
