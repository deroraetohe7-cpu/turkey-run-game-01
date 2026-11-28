// config.js — every tuning number for Turkey Run, in one place.
// Change a number here and the whole game retunes: speeds, stage
// boundaries, hazard rates, scoring and the farmer's temper.
export const VIEW = { width: 1280, height: 720 };

export const WORLD = {
  // The run is 1200 metres from the coop to the forest gate.
  lengthMetres: 1200,
  // One metre is 6 pixels of world the camera scrolls through.
  pxPerMetre: 6,
  groundY: 600,
};

export const STAGES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 400,
    sky: ['#f7c873', '#f2a65a'],
    ground: '#8a6b3f',
    grass: '#7da05c',
    knifeEverySec: 2.6,
    farmerSpeed: 205,
    hint: 'Dodge the falling knives. Grab corn for points.',
  },
  {
    name: 'The Barn',
    from: 400,
    to: 900,
    sky: ['#e8935a', '#d97b4f'],
    ground: '#6f4f2e',
    grass: '#5d7a44',
    knifeEverySec: 1.9,
    farmerSpeed: 232,
    hint: 'The farmer is angry now. Watch for thrown knives!',
  },
  {
    name: 'The Kitchen',
    from: 900,
    to: 1200,
    sky: ['#c96f4a', '#a85438'],
    ground: '#54402c',
    grass: '#4c6238',
    knifeEverySec: 1.4,
    farmerSpeed: 258,
    hint: 'The oven is hot! Slip past it to the forest gate.',
  },
];

export const TURKEY = {
  radius: 26,
  walkSpeed: 265,
  // Dashing is a short burst: fast, then a breather.
  dashSpeed: 560,
  dashTimeSec: 0.22,
  dashCooldownSec: 1.4,
  dashInvulnSec: 0.35,
  maxLives: 3,
  // A hit knocks the turkey back and stuns it briefly.
  hitStunSec: 0.9,
  hitInvulnSec: 1.6,
};

export const FARMER = {
  radius: 30,
  // How far away the farmer can spot the turkey.
  sightRange: 500,
  // How close the farmer must get to grab the turkey.
  grabRange: 52,
  // Thrown knives are telegraphed and imperfect: the farmer winds
  // up first, and his aim wanders, so a sidestep dodges the throw.
  throwEverySec: 6,
  throwWindupSec: 0.45,
  throwSpreadPx: 140,
  // When the turkey is far ahead the farmer heard it gobble and
  // runs to catch up; up close he hunts at stage speed.
  catchUpSpeed: 285,
  // When the turkey is out of sight the farmer walks to where
  // he last saw it, then wanders the farmyard looking.
  searchSpeed: 120,
  throwEverySec: 4.5,
  throwRange: 520,
};

export const KNIFE = {
  fallSpeed: 430,
  throwSpeed: 440,
  radius: 14,
};

export const OVEN = {
  // The oven sits near the kitchen door, metres 980-1060.
  fromMetre: 980,
  toMetre: 1060,
  // Standing in the glow hurts once a second.
  hurtEverySec: 1.0,
};

export const SCORE = {
  corn: 50,
  pie: 150,
  feather: 25,
  metre: 1,
  escapeBonus: 1000,
  // A narrow escape (1 life left) is worth more.
  lastLifeBonus: 500,
};

export const COLORS = {
  turkeyBody: '#7a4a21',
  turkeyDark: '#5d3413',
  turkeyFeather: '#a06a2e',
  turkeyRed: '#c0392b',
  turkeyBeak: '#e67e22',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2c4a6e',
  farmerHat: '#d9b36c',
  farmerSkin: '#e8b98a',
  knifeBlade: '#dfe6ea',
  knifeHandle: '#4a2c14',
  corn: '#f1c40f',
  pie: '#e67e22',
  feather: '#f5f0e1',
  hud: '#fff8e7',
  danger: '#e74c3c',
};
