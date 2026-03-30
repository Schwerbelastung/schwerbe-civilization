// ============================================================
// SchwerbeCivilization — Game Constants & Data
// ============================================================

export const GAME_VERSION = '1.3';

export let MAP_COLS = 30;
export let MAP_ROWS = 25;

export function setMapDimensions(cols, rows) {
  MAP_COLS = cols;
  MAP_ROWS = rows;
}

export const HEX_SIZE = 28;

export const FOG_UNEXPLORED = 0;
export const FOG_EXPLORED = 1;
export const FOG_VISIBLE = 2;

// --- Terrain ---
export const TERRAIN = {
  ocean:     { name: 'Ocean',     color: '#1a3a5c', food: 0, prod: 0, gold: 0, moveCost: 99, passable: false },
  coast:     { name: 'Coast',     color: '#2a5a8c', food: 1, prod: 0, gold: 1, moveCost: 99, passable: false },
  desert:    { name: 'Desert',    color: '#c8b060', food: 0, prod: 0, gold: 0, moveCost: 1,  passable: true },
  plains:    { name: 'Plains',    color: '#a0a040', food: 1, prod: 1, gold: 0, moveCost: 1,  passable: true },
  grassland: { name: 'Grassland', color: '#408030', food: 2, prod: 0, gold: 0, moveCost: 1,  passable: true },
  forest:    { name: 'Forest',    color: '#205020', food: 1, prod: 2, gold: 0, moveCost: 2,  passable: true },
  hills:     { name: 'Hills',     color: '#887040', food: 0, prod: 2, gold: 0, moveCost: 2,  passable: true },
  mountains: { name: 'Mountains', color: '#706060', food: 0, prod: 1, gold: 1, moveCost: 99, passable: false },
  tundra:    { name: 'Tundra',    color: '#90a0a0', food: 1, prod: 0, gold: 0, moveCost: 1,  passable: true },
};

// --- Strategic & Luxury Resources ---
export const RESOURCES = {
  horses:  { name: 'Horses',  symbol: 'H', color: '#d08040', bonus: { food: 1, prod: 1, gold: 0 }, terrain: ['plains', 'grassland'], techRequired: 'animalHusbandry' },
  iron:    { name: 'Iron',    symbol: 'Fe', color: '#8090a0', bonus: { food: 0, prod: 2, gold: 0 }, terrain: ['hills', 'plains'],     techRequired: 'ironWorking' },
  gems:    { name: 'Gems',    symbol: 'G', color: '#60d0f0', bonus: { food: 0, prod: 0, gold: 3 }, terrain: ['hills', 'mountains'],  techRequired: null },
  spices:  { name: 'Spices',  symbol: 'S', color: '#f0a040', bonus: { food: 1, prod: 0, gold: 2 }, terrain: ['forest', 'grassland'], techRequired: null },
  silk:    { name: 'Silk',    symbol: 'Si', color: '#e0b0f0', bonus: { food: 0, prod: 0, gold: 3 }, terrain: ['forest', 'plains'],   techRequired: null },
  wheat:   { name: 'Wheat',   symbol: 'W', color: '#e0c040', bonus: { food: 3, prod: 0, gold: 0 }, terrain: ['plains', 'grassland'], techRequired: null },
  stone:   { name: 'Stone',   symbol: 'St', color: '#a09080', bonus: { food: 0, prod: 3, gold: 0 }, terrain: ['hills', 'desert'],   techRequired: null },
};

// --- Tech Tree ---
export const TECHS = {
  // Ancient Era
  agriculture:     { name: 'Agriculture',      era: 'Ancient',      cost: 20,  prereqs: [],                     unlocks: { buildings: ['granary'], units: [], wonders: ['hangingGardens'] } },
  mining:          { name: 'Mining',            era: 'Ancient',      cost: 20,  prereqs: [],                     unlocks: { buildings: ['mine'], units: [], wonders: ['pyramids'] } },
  pottery:         { name: 'Pottery',           era: 'Ancient',      cost: 20,  prereqs: ['agriculture'],        unlocks: { buildings: [], units: [], wonders: [] } },
  animalHusbandry: { name: 'Animal Husbandry', era: 'Ancient',      cost: 25,  prereqs: ['agriculture'],        unlocks: { buildings: ['stable'], units: ['scout'], wonders: [] } },
  archery:         { name: 'Archery',           era: 'Ancient',      cost: 25,  prereqs: [],                     unlocks: { buildings: [], units: ['archer'], wonders: [] } },
  sailing:         { name: 'Sailing',           era: 'Ancient',      cost: 30,  prereqs: [],                     unlocks: { buildings: [], units: ['fishingBoat', 'galley'], wonders: [] } },
  writing:         { name: 'Writing',           era: 'Ancient',      cost: 30,  prereqs: ['pottery'],            unlocks: { buildings: ['library'], units: [], wonders: ['greatLibrary'] } },

  // Classical Era
  bronzeWorking:   { name: 'Bronze Working',    era: 'Classical',    cost: 40,  prereqs: ['mining'],             unlocks: { buildings: ['barracks'], units: ['spearman'], wonders: ['colosseum'] } },
  mathematics:     { name: 'Mathematics',       era: 'Classical',    cost: 50,  prereqs: ['writing', 'archery'], unlocks: { buildings: [], units: ['catapult'], wonders: [] } },
  construction:    { name: 'Construction',       era: 'Classical',    cost: 50,  prereqs: ['mining', 'pottery'],  unlocks: { buildings: ['walls', 'aqueduct'], units: [], wonders: ['greatWall'] } },
  currency:        { name: 'Currency',          era: 'Classical',    cost: 45,  prereqs: ['writing'],            unlocks: { buildings: ['marketplace'], units: [], wonders: [] } },

  // Medieval Era
  ironWorking:     { name: 'Iron Working',      era: 'Medieval',     cost: 70,  prereqs: ['bronzeWorking'],      unlocks: { buildings: ['forge'], units: ['swordsman'], wonders: [] } },
  education:       { name: 'Education',         era: 'Medieval',     cost: 80,  prereqs: ['writing', 'mathematics'], unlocks: { buildings: ['university'], units: [], wonders: ['oxfordUniversity'] } },
  theology:        { name: 'Theology',          era: 'Medieval',     cost: 70,  prereqs: ['writing'],            unlocks: { buildings: ['temple', 'cathedral'], units: [], wonders: ['sistineChapel'] } },
  chivalry:        { name: 'Chivalry',          era: 'Medieval',     cost: 80,  prereqs: ['animalHusbandry', 'bronzeWorking'], unlocks: { buildings: [], units: ['knight'], wonders: [] } },
  machinery:       { name: 'Machinery',         era: 'Medieval',     cost: 80,  prereqs: ['ironWorking', 'mathematics'],      unlocks: { buildings: ['workshop'], units: ['crossbowman'], wonders: [] } },

  // Renaissance Era
  gunpowder:       { name: 'Gunpowder',         era: 'Renaissance',  cost: 120, prereqs: ['ironWorking', 'machinery'],  unlocks: { buildings: [], units: ['musketman', 'cannon'], wonders: [] } },
  printingPress:   { name: 'Printing Press',    era: 'Renaissance',  cost: 100, prereqs: ['education', 'machinery'],    unlocks: { buildings: ['printShop'], units: [], wonders: ['shakespeares'] } },
  astronomy:       { name: 'Astronomy',         era: 'Renaissance',  cost: 110, prereqs: ['education', 'mathematics'],  unlocks: { buildings: ['observatory'], units: [], wonders: ['copernicus'] } },
  banking:         { name: 'Banking',           era: 'Renaissance',  cost: 100, prereqs: ['currency', 'education'],     unlocks: { buildings: ['bank'], units: [], wonders: [] } },
  navigation:      { name: 'Navigation',        era: 'Renaissance',  cost: 100, prereqs: ['astronomy'],                 unlocks: { buildings: ['harbor'], units: [], wonders: ['magellan'] } },

  // Industrial Era
  economics:       { name: 'Economics',         era: 'Industrial',   cost: 160, prereqs: ['banking', 'printingPress'],   unlocks: { buildings: ['stockExchange'], units: [], wonders: [] } },
  scientificTheory:{ name: 'Scientific Theory', era: 'Industrial',   cost: 170, prereqs: ['astronomy', 'education'],     unlocks: { buildings: ['researchLab'], units: [], wonders: ['darwin'] } },
  steamPower:      { name: 'Steam Power',       era: 'Industrial',   cost: 180, prereqs: ['machinery', 'economics'],     unlocks: { buildings: ['factory'], units: [], wonders: [] } },
  industrialization:{ name: 'Industrialization', era: 'Industrial',  cost: 200, prereqs: ['steamPower'],                 unlocks: { buildings: ['ironworks'], units: ['infantry'], wonders: ['bigBen'] } },

  // Modern Era
  electricity:     { name: 'Electricity',       era: 'Modern',       cost: 250, prereqs: ['industrialization', 'scientificTheory'], unlocks: { buildings: ['powerPlant'], units: [], wonders: [] } },
  radio:           { name: 'Radio',             era: 'Modern',       cost: 260, prereqs: ['electricity'],                unlocks: { buildings: ['broadcastTower'], units: [], wonders: ['unitedNations'] } },
  flight:          { name: 'Flight',            era: 'Modern',       cost: 280, prereqs: ['electricity'],                unlocks: { buildings: ['airport'], units: ['fighter'], wonders: [] } },
  rocketry:        { name: 'Rocketry',          era: 'Modern',       cost: 320, prereqs: ['flight', 'radio'],            unlocks: { buildings: [], units: ['tank'], wonders: ['apollo'] } },
  nuclearFission:  { name: 'Nuclear Fission',   era: 'Modern',       cost: 350, prereqs: ['rocketry'],                   unlocks: { buildings: ['nuclearPlant'], units: [], wonders: ['manhattan'] } },
  spaceTravel:     { name: 'Space Travel',      era: 'Modern',       cost: 400, prereqs: ['rocketry', 'nuclearFission'], unlocks: { buildings: [], units: [], wonders: [] } },
};

// --- Buildings ---
export const BUILDINGS = {
  granary:        { name: 'Granary',          cost: 40,  maintenance: 1, effects: { food: 2 },    techRequired: 'agriculture' },
  barracks:       { name: 'Barracks',         cost: 50,  maintenance: 1, effects: { xp: 15 },     techRequired: 'bronzeWorking' },
  library:        { name: 'Library',          cost: 60,  maintenance: 1, effects: { science: 3 }, techRequired: 'writing' },
  marketplace:    { name: 'Marketplace',      cost: 60,  maintenance: 1, effects: { gold: 3 },    techRequired: 'currency' },
  temple:         { name: 'Temple',           cost: 50,  maintenance: 1, effects: { culture: 2 }, techRequired: 'theology' },
  walls:          { name: 'Walls',            cost: 50,  maintenance: 0, effects: { defense: 5 }, techRequired: 'construction' },
  aqueduct:       { name: 'Aqueduct',         cost: 80,  maintenance: 1, effects: { food: 3 },    techRequired: 'construction' },
  stable:         { name: 'Stable',           cost: 50,  maintenance: 1, effects: { xp: 15 },     techRequired: 'animalHusbandry' },
  forge:          { name: 'Forge',            cost: 70,  maintenance: 1, effects: { prod: 2 },    techRequired: 'ironWorking' },
  workshop:       { name: 'Workshop',         cost: 80,  maintenance: 2, effects: { prod: 3 },    techRequired: 'machinery' },
  university:     { name: 'University',       cost: 100, maintenance: 2, effects: { science: 5 }, techRequired: 'education' },
  cathedral:      { name: 'Cathedral',        cost: 120, maintenance: 2, effects: { culture: 4 }, techRequired: 'theology' },
  bank:           { name: 'Bank',             cost: 100, maintenance: 2, effects: { gold: 5 },    techRequired: 'banking' },
  printShop:      { name: 'Print Shop',       cost: 80,  maintenance: 1, effects: { culture: 3 }, techRequired: 'printingPress' },
  observatory:    { name: 'Observatory',      cost: 100, maintenance: 2, effects: { science: 4 }, techRequired: 'astronomy' },
  harbor:         { name: 'Harbor',           cost: 80,  maintenance: 1, effects: { gold: 3, food: 1 }, techRequired: 'navigation' },
  stockExchange:  { name: 'Stock Exchange',   cost: 120, maintenance: 2, effects: { gold: 6 },    techRequired: 'economics' },
  researchLab:    { name: 'Research Lab',     cost: 140, maintenance: 3, effects: { science: 7 }, techRequired: 'scientificTheory' },
  factory:        { name: 'Factory',          cost: 150, maintenance: 3, effects: { prod: 5 },    techRequired: 'steamPower' },
  ironworks:      { name: 'Ironworks',        cost: 160, maintenance: 3, effects: { prod: 6 },    techRequired: 'industrialization' },
  powerPlant:     { name: 'Power Plant',      cost: 150, maintenance: 3, effects: { prod: 5 },    techRequired: 'electricity' },
  broadcastTower: { name: 'Broadcast Tower',  cost: 120, maintenance: 2, effects: { culture: 5 }, techRequired: 'radio' },
  airport:        { name: 'Airport',          cost: 150, maintenance: 3, effects: { prod: 2, gold: 2 }, techRequired: 'flight' },
  nuclearPlant:   { name: 'Nuclear Plant',    cost: 200, maintenance: 4, effects: { prod: 8 },    techRequired: 'nuclearFission' },
  mine:           { name: 'Mine',             cost: 30,  maintenance: 0, effects: { prod: 1 },    techRequired: 'mining' },
};

// --- Wonders ---
export const WONDERS = {
  pyramids:         { name: 'The Pyramids',           cost: 100, era: 'Ancient',     techRequired: 'mining',           effects: { prod: 3, culture: 2 },  description: '+3 Production, +2 Culture. Free Worker.' },
  greatLibrary:     { name: 'The Great Library',      cost: 120, era: 'Ancient',     techRequired: 'writing',          effects: { science: 5, culture: 2 }, description: '+5 Science, +2 Culture. Free tech.' },
  hangingGardens:   { name: 'Hanging Gardens',        cost: 100, era: 'Ancient',     techRequired: 'agriculture',      effects: { food: 5, culture: 1 },  description: '+5 Food, +1 Culture in this city.' },
  colosseum:        { name: 'The Colosseum',          cost: 130, era: 'Classical',   techRequired: 'bronzeWorking',    effects: { culture: 4 },           description: '+4 Culture. +1 Happiness.' },
  greatWall:        { name: 'The Great Wall',         cost: 120, era: 'Classical',   techRequired: 'construction',     effects: { defense: 10, culture: 1 }, description: '+10 Defense in all cities.' },
  oxfordUniversity: { name: 'Oxford University',      cost: 180, era: 'Medieval',    techRequired: 'education',        effects: { science: 8, culture: 3 }, description: '+8 Science, +3 Culture. Free tech.' },
  sistineChapel:    { name: 'Sistine Chapel',         cost: 160, era: 'Medieval',    techRequired: 'theology',         effects: { culture: 8 },           description: '+8 Culture.' },
  shakespeares:     { name: "Shakespeare's Theatre",  cost: 200, era: 'Renaissance', techRequired: 'printingPress',    effects: { culture: 10 },          description: '+10 Culture. Huge cultural output.' },
  copernicus:       { name: "Copernicus' Observatory",cost: 180, era: 'Renaissance', techRequired: 'astronomy',        effects: { science: 8, culture: 2 }, description: '+8 Science, +2 Culture.' },
  magellan:         { name: "Magellan's Expedition",  cost: 180, era: 'Renaissance', techRequired: 'navigation',       effects: { gold: 5, culture: 3 },  description: '+5 Gold, +3 Culture.' },
  darwin:           { name: "Darwin's Voyage",        cost: 240, era: 'Industrial',  techRequired: 'scientificTheory', effects: { science: 10, culture: 3 }, description: '+10 Science, +3 Culture. Two free techs.' },
  bigBen:           { name: 'Big Ben',                cost: 250, era: 'Industrial',  techRequired: 'industrialization',effects: { gold: 8, culture: 3 },  description: '+8 Gold, +3 Culture.' },
  unitedNations:    { name: 'United Nations',         cost: 300, era: 'Modern',      techRequired: 'radio',            effects: { culture: 10, gold: 5 }, description: '+10 Culture, +5 Gold.' },
  apollo:           { name: 'Apollo Program',         cost: 350, era: 'Modern',      techRequired: 'rocketry',         effects: { science: 10, culture: 5 }, description: 'Enables space victory. +10 Science.' },
  manhattan:        { name: 'Manhattan Project',      cost: 320, era: 'Modern',      techRequired: 'nuclearFission',   effects: { prod: 8, science: 5 },  description: '+8 Production, +5 Science.' },
};

// --- Units ---
export const UNITS = {
  settler:    { name: 'Settler',     cost: 60,  attack: 0,  defense: 0,  moves: 2, techRequired: null,            type: 'civilian',  symbol: 'Se' },
  worker:     { name: 'Worker',      cost: 40,  attack: 0,  defense: 0,  moves: 2, techRequired: null,            type: 'civilian',  symbol: 'Wk' },
  scout:      { name: 'Scout',       cost: 25,  attack: 2,  defense: 1,  moves: 3, techRequired: 'animalHusbandry', type: 'military', symbol: 'Sc' },
  warrior:    { name: 'Warrior',     cost: 30,  attack: 4,  defense: 3,  moves: 2, techRequired: null,            type: 'military',  symbol: 'Wa' },
  archer:     { name: 'Archer',      cost: 35,  attack: 5,  defense: 2,  moves: 2, techRequired: 'archery',       type: 'military',  symbol: 'Ar' },
  spearman:   { name: 'Spearman',    cost: 45,  attack: 5,  defense: 5,  moves: 2, techRequired: 'bronzeWorking', type: 'military',  symbol: 'Sp' },
  catapult:   { name: 'Catapult',    cost: 60,  attack: 8,  defense: 2,  moves: 1, techRequired: 'mathematics',   type: 'military',  symbol: 'Ca' },
  swordsman:  { name: 'Swordsman',   cost: 55,  attack: 8,  defense: 5,  moves: 2, techRequired: 'ironWorking',   type: 'military',  symbol: 'Sw' },
  knight:     { name: 'Knight',      cost: 70,  attack: 10, defense: 5,  moves: 3, techRequired: 'chivalry',      type: 'military',  symbol: 'Kn' },
  crossbowman:{ name: 'Crossbowman', cost: 60,  attack: 9,  defense: 4,  moves: 2, techRequired: 'machinery',     type: 'military',  symbol: 'Cr' },
  musketman:  { name: 'Musketman',   cost: 80,  attack: 12, defense: 8,  moves: 2, techRequired: 'gunpowder',     type: 'military',  symbol: 'Mu' },
  cannon:     { name: 'Cannon',      cost: 90,  attack: 14, defense: 4,  moves: 1, techRequired: 'gunpowder',     type: 'military',  symbol: 'Cn' },
  infantry:   { name: 'Infantry',    cost: 100, attack: 16, defense: 12, moves: 2, techRequired: 'industrialization', type: 'military', symbol: 'In' },
  fighter:    { name: 'Fighter',     cost: 120, attack: 18, defense: 10, moves: 4, techRequired: 'flight',        type: 'military',  symbol: 'Fi' },
  tank:       { name: 'Tank',        cost: 140, attack: 22, defense: 14, moves: 3, techRequired: 'rocketry',      type: 'military',  symbol: 'Tk' },
  // --- Naval Units ---
  fishingBoat:{ name: 'Fishing Boat',cost: 40,  attack: 0,  defense: 1,  moves: 3, techRequired: 'sailing',       type: 'civilian',  symbol: 'Fb', isNaval: true },
  galley:     { name: 'Galley',      cost: 50,  attack: 7,  defense: 4,  moves: 3, techRequired: 'sailing',       type: 'military',  symbol: 'Gl', isNaval: true },
  caravel:    { name: 'Caravel',     cost: 80,  attack: 12, defense: 7,  moves: 4, techRequired: 'navigation',    type: 'military',  symbol: 'Cv', isNaval: true },
  frigate:    { name: 'Frigate',     cost: 110, attack: 18, defense: 12, moves: 4, techRequired: 'gunpowder',     type: 'military',  symbol: 'Fr', isNaval: true },
};

// --- Civilization Roster (v1.2) ---
// Each civ has unique strengths and weaknesses applied throughout the game.
// bonus fields:
//   food/prod/gold/science/culture  — flat per-city per-turn modifiers
//   unitAttack/unitDefense          — flat modifier to all military unit combat stats
//   unitMoves                       — extra moves added to all units on spawn
//   wonderCostMult                  — multiplier on wonder production cost (e.g. 0.8 = 20% cheaper)
//   unitCostMult                    — multiplier on unit production cost
//   coastGold                       — extra gold per worked coast tile
//   forestProd                      — extra production per worked forest tile
//   forestDefBonus                  — flat defense added to units defending on forest or tundra
//   wonderCultureBonus              — extra culture added per wonder already built

export const CIV_NAMES = [
  {
    key: 'denmark',
    name: 'Denmark',
    color: '#CC2222',
    darkColor: '#7a1010',
    leader: 'Harald Bluetooth',
    bonusLabel: 'Merchant Kingdom',
    bonusDesc: '+3 Gold, +2 Food per city',
    malusDesc: '-1 Production per city',
    bonus: { food: 2, prod: -1, gold: 3, science: 0, culture: 0,
             unitAttack: 0, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 1.0, unitCostMult: 1.0,
             coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0 },
  },
  {
    key: 'finland',
    name: 'Finland',
    color: '#1a66c8',
    darkColor: '#0a2f60',
    leader: 'Mannerheim',
    bonusLabel: 'Winter Warriors',
    bonusDesc: '+2 Prod/forest tile, +3 Def in forest/tundra',
    malusDesc: '-1 Food per city',
    bonus: { food: -1, prod: 0, gold: 0, science: 0, culture: 0,
             unitAttack: 0, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 1.0, unitCostMult: 1.0,
             coastGold: 0, forestProd: 2, forestDefBonus: 3, wonderCultureBonus: 0 },
  },
  {
    key: 'iceland',
    name: 'Iceland',
    color: '#9944bb',
    darkColor: '#4a1f5c',
    leader: 'Jón Sigurðsson',
    bonusLabel: 'Northern Scholars',
    bonusDesc: '+4 Science per city, Wonders 20% cheaper',
    malusDesc: '-2 Production per city',
    bonus: { food: 0, prod: -2, gold: 0, science: 4, culture: 0,
             unitAttack: 0, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 0.8, unitCostMult: 1.0,
             coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0 },
  },
  {
    key: 'norway',
    name: 'Norway',
    color: '#d04820',
    darkColor: '#6a2410',
    leader: 'Harald Hardrada',
    bonusLabel: 'Sea Raiders',
    bonusDesc: '+1 Move for all units, +2 Gold per coast tile',
    malusDesc: '-1 Science per city',
    bonus: { food: 0, prod: 0, gold: 0, science: -1, culture: 0,
             unitAttack: 0, unitDefense: 0, unitMoves: 1,
             wonderCostMult: 1.0, unitCostMult: 1.0,
             coastGold: 2, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0 },
  },
  {
    key: 'sweden',
    name: 'Sweden',
    color: '#0090cc',
    darkColor: '#004866',
    leader: 'Gustavus Adolphus',
    bonusLabel: 'Age of Greatness',
    bonusDesc: '+3 Science, +1 Culture per city',
    malusDesc: '-1 Production per city',
    bonus: { food: 0, prod: -1, gold: 0, science: 3, culture: 1,
             unitAttack: 0, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 1.0, unitCostMult: 1.0,
             coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0 },
  },
  {
    key: 'usa',
    name: 'United States',
    color: '#2244aa',
    darkColor: '#101f4e',
    leader: 'George Washington',
    bonusLabel: 'Industrial Giant',
    bonusDesc: '+3 Production per city, Units 20% cheaper',
    malusDesc: '-2 Culture per city',
    bonus: { food: 0, prod: 3, gold: 0, science: 0, culture: -2,
             unitAttack: 0, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 1.0, unitCostMult: 0.8,
             coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0 },
  },
  {
    key: 'germany',
    name: 'Germany',
    color: '#b09010',
    darkColor: '#585408',
    leader: 'Otto von Bismarck',
    bonusLabel: 'Prussian Efficiency',
    bonusDesc: '+2 Production per city, +2 Attack for all units',
    malusDesc: '-1 Gold per city',
    bonus: { food: 0, prod: 2, gold: -1, science: 0, culture: 0,
             unitAttack: 2, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 1.0, unitCostMult: 1.0,
             coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0 },
  },
  {
    key: 'france',
    name: 'France',
    color: '#3355cc',
    darkColor: '#192866',
    leader: 'Napoleon Bonaparte',
    bonusLabel: 'Cultural Beacon',
    bonusDesc: '+4 Culture per city, +2 culture per wonder',
    malusDesc: '-2 Attack for all units',
    bonus: { food: 0, prod: 0, gold: 0, science: 0, culture: 4,
             unitAttack: -2, unitDefense: 0, unitMoves: 0,
             wonderCostMult: 1.0, unitCostMult: 1.0,
             coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 2 },
  },
];

// Culture victory threshold
export const CULTURE_VICTORY_THRESHOLD = 500;

// Science victory: must research spaceTravel AND build Apollo wonder

// Era colors for UI
export const ERA_COLORS = {
  'Ancient':     '#8B7355',
  'Classical':   '#6B8E23',
  'Medieval':    '#4682B4',
  'Renaissance': '#9370DB',
  'Industrial':  '#CD853F',
  'Modern':      '#708090',
};
