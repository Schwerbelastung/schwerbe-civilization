// ============================================================
// SchwerbeCivilization — Core Game State  (v1.3 + Naval Units)
// ============================================================

import { MAP_COLS, MAP_ROWS, TERRAIN, RESOURCES, TECHS, BUILDINGS, WONDERS, UNITS, CIV_NAMES,
         FOG_UNEXPLORED, FOG_EXPLORED, FOG_VISIBLE, CULTURE_VICTORY_THRESHOLD } from './constants.js';
import { getNeighbors, hexesInRange, hexDistance } from './hex.js';
import { generateMap, findStartPositions } from './mapGen.js';
import * as Sound from './sound.js';

let gameState = null;

export function getState() { return gameState; }

export function hasSave() {
  return !!localStorage.getItem('schwerbe_save');
}

export function saveGame() {
  try {
    const toSave = { ...gameState, selectedUnit: null, selectedCity: null };
    localStorage.setItem('schwerbe_save', JSON.stringify(toSave));
    return true;
  } catch (e) {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem('schwerbe_save');
    if (!raw) return false;
    gameState = JSON.parse(raw);
    return true;
  } catch (e) {
    return false;
  }
}

export function createGame(numPlayers, playerName, seed, playerCivKey, mapType) {
  seed = seed || Math.floor(Math.random() * 100000);
  const tiles = generateMap(seed, mapType || 'pangaea');
  const startPositions = findStartPositions(tiles, numPlayers);

  // Build the civ assignment list.
  // Human gets their chosen civ; AIs get the rest in order.
  const humanCivKey = playerCivKey || CIV_NAMES[0].key;
  const humanCivInfo = CIV_NAMES.find(c => c.key === humanCivKey) || CIV_NAMES[0];
  const aiCivPool = CIV_NAMES.filter(c => c.key !== humanCivKey);

  const players = [];
  for (let i = 0; i < numPlayers; i++) {
    const civInfo = i === 0 ? humanCivInfo : aiCivPool[(i - 1) % aiCivPool.length];
    const fog = [];
    for (let r = 0; r < MAP_ROWS; r++) {
      fog[r] = new Array(MAP_COLS).fill(FOG_UNEXPLORED);
    }

    players.push({
      id: i,
      civKey: civInfo.key,
      name: i === 0 ? playerName : civInfo.leader,
      civName: civInfo.name,
      color: civInfo.color,
      darkColor: civInfo.darkColor,
      isHuman: i === 0,
      cities: [],
      units: [],
      techs: [],
      currentResearch: null,
      researchProgress: 0,
      gold: 0,
      goldPerTurn: 0,
      science: 0,
      sciencePerTurn: 0,
      culture: 0,
      culturePerTurn: 0,
      totalCulture: 0,
      fog,
      alive: true,
      capitalCol: startPositions[i].col,
      capitalRow: startPositions[i].row,
      wondersBuilt: [],
      hasApollo: false,
      spacePartsBuilt: 0,
    });
  }

  gameState = {
    tiles,
    players,
    currentPlayer: 0,
    turn: 1,
    selectedUnit: null,
    selectedCity: null,
    gameOver: false,
    winner: null,
    victoryType: null,
    notifications: [],
    wondersBuiltGlobal: {},
    log: [],
    diplomacy: buildDiplomacyMatrix(numPlayers),
    pendingProposals: [],   // { fromId, toId, type: 'peace'|'alliance' }
  };

  // Found initial cities and units
  for (let i = 0; i < numPlayers; i++) {
    const pos = startPositions[i];
    foundCity(i, pos.col, pos.row, true);

    // Starting warrior
    spawnUnit(i, 'warrior', pos.col + 1, pos.row);
    // Starting scout for human player or extra warrior for AI
    if (i === 0) {
      spawnUnit(i, 'warrior', pos.col - 1, pos.row);
    } else {
      spawnUnit(i, 'warrior', pos.col, pos.row + 1 < MAP_ROWS ? pos.row + 1 : pos.row - 1);
    }

    updateFog(i);
  }

  return gameState;
}

// --- Civ Bonus Helper ---
export function getCivBonusForPlayer(playerId) {
  const player = gameState.players[playerId];
  const civInfo = player ? CIV_NAMES.find(c => c.key === player.civKey) : null;
  return civInfo?.bonus || {
    food: 0, prod: 0, gold: 0, science: 0, culture: 0,
    unitAttack: 0, unitDefense: 0, unitMoves: 0,
    wonderCostMult: 1.0, unitCostMult: 1.0,
    coastGold: 0, forestProd: 0, forestDefBonus: 0, wonderCultureBonus: 0,
  };
}

// --- City Management ---
export function foundCity(playerId, col, row, isCapital = false) {
  const player = gameState.players[playerId];
  const cityNumber = player.cities.length + 1;
  const cityNames = ['Capital', 'New Haven', 'Ironforge', 'Goldshore', 'Silverpeak', 'Oakvale',
    'Stormhold', 'Darkwater', 'Sunridge', 'Moonbrook', 'Frostgate', 'Emberfall'];

  const city = {
    id: `c${playerId}_${cityNumber}`,
    name: isCapital ? (player.isHuman ? player.name + "'s Capital" : CIV_NAMES[playerId % CIV_NAMES.length].name + ' Capital')
                     : cityNames[cityNumber] || `City ${cityNumber}`,
    col,
    row,
    playerId,
    isCapital,
    population: 1,
    food: 0,
    foodToGrow: 15,
    production: 0,
    buildings: [],
    buildQueue: null, // { type: 'unit'|'building'|'wonder', key: string, progress: number }
    defense: 5,
    cultureGenerated: 0,
    territory: [],
  };

  player.cities.push(city);

  // Claim territory
  const claimed = hexesInRange(col, row, 1);
  city.territory = claimed.map(h => ({ col: h.col, row: h.row }));

  if (isCapital) {
    player.capitalCol = col;
    player.capitalRow = row;
  }

  updatePlayerYields(playerId);
  return city;
}

export function getCityYields(city) {
  const player = gameState.players[city.playerId];
  const cb = getCivBonusForPlayer(city.playerId);
  let food = 2 + cb.food; // Base + civ bonus
  let prod = 1 + cb.prod;
  let gold = 0 + cb.gold;
  let science = 0 + cb.science;
  let culture = 1 + cb.culture; // Base culture + civ bonus

  // From worked tiles (territory)
  for (const t of city.territory) {
    const tile = gameState.tiles[t.row]?.[t.col];
    if (!tile) continue;
    const terrain = TERRAIN[tile.terrain];
    food += terrain.food;
    prod += terrain.prod;
    gold += terrain.gold;

    // Civ terrain-based bonuses
    if (tile.terrain === 'forest' && cb.forestProd) prod += cb.forestProd;
    if ((tile.terrain === 'coast') && cb.coastGold)  gold += cb.coastGold;

    if (tile.resource && isResourceRevealed(city.playerId, tile.resource)) {
      const res = RESOURCES[tile.resource];
      food += res.bonus.food;
      prod += res.bonus.prod;
      gold += res.bonus.gold;
    }

    // Tile improvement bonuses
    if (tile.improvement === 'farm')       food += 2;
    if (tile.improvement === 'mine')       prod += 2;
    if (tile.improvement === 'lumberMill') prod += 1;
  }

  // From buildings
  for (const bKey of city.buildings) {
    const b = BUILDINGS[bKey];
    if (b) {
      if (b.effects.food) food += b.effects.food;
      if (b.effects.prod) prod += b.effects.prod;
      if (b.effects.gold) gold += b.effects.gold;
      if (b.effects.science) science += b.effects.science;
      if (b.effects.culture) culture += b.effects.culture;
      if (b.effects.defense) city.defense += 0; // Defense handled separately
      gold -= b.maintenance;
    }
  }

  // From wonders in this city
  for (const wKey of player.wondersBuilt) {
    const w = WONDERS[wKey];
    if (w) {
      if (w.effects.science) science += w.effects.science;
      if (w.effects.gold)    gold += w.effects.gold;
      if (w.effects.prod)    prod += w.effects.prod;
      // Apply civ wonder culture bonus on top of base wonder culture
      const wCulture = (w.effects.culture || 0) + (w.effects.culture ? cb.wonderCultureBonus : 0);
      culture += wCulture;
    }
  }

  // Population bonus
  science += city.population;

  return { food, prod, gold, science, culture };
}

function isResourceRevealed(playerId, resourceKey) {
  const res = RESOURCES[resourceKey];
  if (!res.techRequired) return true;
  return gameState.players[playerId].techs.includes(res.techRequired);
}

export function updatePlayerYields(playerId) {
  const player = gameState.players[playerId];
  let totalGold = 0, totalScience = 0, totalCulture = 0;

  for (const city of player.cities) {
    const yields = getCityYields(city);
    totalGold += yields.gold;
    totalScience += yields.science;
    totalCulture += yields.culture;
  }

  player.goldPerTurn = totalGold;
  player.sciencePerTurn = totalScience;
  player.culturePerTurn = totalCulture;
}

// --- Coastal city helper ---
export function isCoastalCity(city) {
  const neighbors = getNeighbors(city.col, city.row);
  return neighbors.some(n => {
    const t = gameState.tiles[n.row]?.[n.col];
    return t && (t.terrain === 'ocean' || t.terrain === 'coast');
  });
}

// --- Unit Management ---
export function spawnUnit(playerId, unitKey, col, row) {
  const unitDef = UNITS[unitKey];
  if (!unitDef) return null;

  const isNaval = !!unitDef.isNaval;

  // Find valid spawn tile — naval units need water, land units need passable land
  let spawnCol = col, spawnRow = row;
  const tileOk = (t) => t && (isNaval
    ? (t.terrain === 'ocean' || t.terrain === 'coast')
    : TERRAIN[t.terrain].passable);

  const startTile = gameState.tiles[spawnRow]?.[spawnCol];
  if (!tileOk(startTile) || getUnitAt(spawnCol, spawnRow)) {
    const neighbors = getNeighbors(col, row);
    const free = neighbors.find(n => {
      const t = gameState.tiles[n.row]?.[n.col];
      return tileOk(t) && !getUnitAt(n.col, n.row);
    });
    if (free) {
      spawnCol = free.col;
      spawnRow = free.row;
    } else {
      return null; // No room
    }
  }

  const moveBonus = (unitDef.type === 'military' || unitDef.type === 'civilian')
    ? (getCivBonusForPlayer(playerId).unitMoves || 0) : 0;
  const totalMoves = unitDef.moves + moveBonus;

  const unit = {
    id: `u${playerId}_${Date.now()}_${Math.random().toString(36).slice(2,6)}`,
    type: unitKey,
    playerId,
    col: spawnCol,
    row: spawnRow,
    hp: 100,
    maxHp: 100,
    movesLeft: totalMoves,
    maxMoves: totalMoves,
    fortified: false,
  };

  gameState.players[playerId].units.push(unit);
  return unit;
}

export function getUnitAt(col, row, excludeId = null) {
  for (const player of gameState.players) {
    for (const unit of player.units) {
      if (unit.col === col && unit.row === row && unit.id !== excludeId) {
        return unit;
      }
    }
  }
  return null;
}

export function getCityAt(col, row) {
  for (const player of gameState.players) {
    for (const city of player.cities) {
      if (city.col === col && city.row === row) {
        return city;
      }
    }
  }
  return null;
}

export function moveUnit(unit, targetCol, targetRow) {
  const tile = gameState.tiles[targetRow]?.[targetCol];
  if (!tile) return false;

  const unitDef = UNITS[unit.type];
  const isNaval = !!unitDef.isNaval;
  const terrain = TERRAIN[tile.terrain];

  // Naval units: can only enter ocean/coast; land units: need passable terrain
  if (isNaval) {
    if (tile.terrain !== 'ocean' && tile.terrain !== 'coast') return false;
  } else {
    if (!terrain.passable) return false;
  }

  const moveCost = isNaval ? 1 : (tile.road ? 1 : terrain.moveCost);
  if (moveCost > unit.movesLeft) return false;

  const dist = hexDistance(unit.col, unit.row, targetCol, targetRow);
  if (dist !== 1) return false;

  // Check for unit on target tile
  const existing = getUnitAt(targetCol, targetRow);
  if (existing) {
    if (existing.playerId === unit.playerId) return false;
    // Don't attack allied civs
    if (getDiplomacy(unit.playerId, existing.playerId).relation === 'alliance') return false;
    // Combat — also auto-declares war if at peace
    if (getDiplomacy(unit.playerId, existing.playerId).relation === 'peace') {
      declareWar(unit.playerId, existing.playerId);
    }
    return combat(unit, existing);
  }

  // Check for city on target tile
  const city = getCityAt(targetCol, targetRow);
  if (city && city.playerId !== unit.playerId) {
    const unitDef = UNITS[unit.type];
    if (unitDef.type === 'civilian') return false;
    // Don't attack allied cities
    if (getDiplomacy(unit.playerId, city.playerId).relation === 'alliance') return false;
    if (getDiplomacy(unit.playerId, city.playerId).relation === 'peace') {
      declareWar(unit.playerId, city.playerId);
    }
    return captureCity(unit, city);
  }

  unit.col = targetCol;
  unit.row = targetRow;
  unit.movesLeft -= moveCost;
  unit.fortified = false;
  if (unit.task) unit.task = null; // moving cancels improvement task
  Sound.playMove();
  return true;
}

function combat(attacker, defender) {
  const atkDef = UNITS[attacker.type];
  const defDef = UNITS[defender.type];

  if (atkDef.type === 'civilian') return false;

  // Civ bonuses
  const atkCiv = getCivBonusForPlayer(attacker.playerId);
  const defCiv = getCivBonusForPlayer(defender.playerId);

  // Simple combat: compare attack vs defense with some randomness
  const baseAtk = Math.max(1, atkDef.attack + (atkCiv.unitAttack || 0));
  const baseDef = Math.max(1, defDef.defense + (defCiv.unitDefense || 0));
  const atkPower = baseAtk * (attacker.hp / 100) * (0.8 + Math.random() * 0.4);
  const defPower = baseDef * (defender.hp / 100) * (0.8 + Math.random() * 0.4);

  // Terrain bonus for defender
  const defTerrain = gameState.tiles[defender.row][defender.col].terrain;
  const isForestOrTundra = defTerrain === 'forest' || defTerrain === 'tundra';
  const terrainBonus = (defTerrain === 'forest' || defTerrain === 'hills') ? 1.3 : 1.0;
  // Finland-style: flat defense added when in forest/tundra
  const terrainFlatBonus = isForestOrTundra ? (defCiv.forestDefBonus || 0) : 0;
  const adjDefPower = (defPower + terrainFlatBonus) * terrainBonus * (defender.fortified ? 1.5 : 1.0);

  const totalPower = atkPower + adjDefPower;
  const atkDamage = Math.floor((adjDefPower / totalPower) * 50 + 10);
  const defDamage = Math.floor((atkPower / totalPower) * 50 + 10);

  attacker.hp -= atkDamage;
  defender.hp -= defDamage;

  Sound.playAttack();

  const result = { atkDamage, defDamage, attackerDied: false, defenderDied: false };

  if (defender.hp <= 0) {
    result.defenderDied = true;
    removeUnit(defender);
    // Move attacker to defender position
    attacker.col = defender.col;
    attacker.row = defender.row;
    attacker.movesLeft = 0;
    addNotification(attacker.playerId, `${atkDef.name} defeated enemy ${defDef.name}!`);
    addNotification(defender.playerId, `${defDef.name} was defeated by enemy ${atkDef.name}!`);
  }

  if (attacker.hp <= 0) {
    result.attackerDied = true;
    removeUnit(attacker);
    addNotification(attacker.playerId, `${atkDef.name} was destroyed attacking ${defDef.name}!`);
    addNotification(defender.playerId, `${defDef.name} successfully defended against ${atkDef.name}!`);
  }

  return result;
}

function captureCity(unit, city) {
  const attackerDef = UNITS[unit.type];
  const defenseStrength = city.defense * (0.8 + Math.random() * 0.4);
  const attackStrength = attackerDef.attack * (unit.hp / 100) * (0.8 + Math.random() * 0.4);

  unit.hp -= Math.floor(defenseStrength * 2);
  Sound.playAttack();

  if (unit.hp <= 0) {
    removeUnit(unit);
    addNotification(unit.playerId, `${attackerDef.name} was destroyed attacking ${city.name}!`);
    return false;
  }

  if (attackStrength > defenseStrength) {
    // Capture!
    const oldOwner = city.playerId;
    const newOwner = unit.playerId;

    // Remove from old player
    gameState.players[oldOwner].cities = gameState.players[oldOwner].cities.filter(c => c.id !== city.id);

    // Add to new player
    city.playerId = newOwner;
    city.defense = 3;
    gameState.players[newOwner].cities.push(city);

    unit.col = city.col;
    unit.row = city.row;
    unit.movesLeft = 0;

    addNotification(newOwner, `Captured ${city.name}!`);
    addNotification(oldOwner, `${city.name} has been captured!`);

    Sound.playFoundCity();

    // Check if old player lost capital
    if (city.isCapital) {
      addNotification(oldOwner, `Your capital has fallen!`);
    }

    // Check if player eliminated
    if (gameState.players[oldOwner].cities.length === 0) {
      gameState.players[oldOwner].alive = false;
      addNotification(newOwner, `${gameState.players[oldOwner].civName} has been eliminated!`);
      checkVictory();
    }

    updatePlayerYields(oldOwner);
    updatePlayerYields(newOwner);
    return true;
  }

  city.defense -= Math.floor(attackStrength * 0.5);
  if (city.defense < 1) city.defense = 1;
  return false;
}

function removeUnit(unit) {
  const player = gameState.players[unit.playerId];
  player.units = player.units.filter(u => u.id !== unit.id);
  Sound.playUnitDeath();
}

// --- Fog of War ---
export function updateFog(playerId) {
  const player = gameState.players[playerId];

  // Dim all visible to explored
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (player.fog[r][c] === FOG_VISIBLE) {
        player.fog[r][c] = FOG_EXPLORED;
      }
    }
  }

  // Units reveal area
  for (const unit of player.units) {
    const range = UNITS[unit.type]?.type === 'civilian' ? 1 : 2;
    const visible = hexesInRange(unit.col, unit.row, range);
    for (const h of visible) {
      if (h.row >= 0 && h.row < MAP_ROWS && h.col >= 0 && h.col < MAP_COLS) {
        player.fog[h.row][h.col] = FOG_VISIBLE;
      }
    }
  }

  // Cities reveal area
  for (const city of player.cities) {
    const visible = hexesInRange(city.col, city.row, 2);
    for (const h of visible) {
      if (h.row >= 0 && h.row < MAP_ROWS && h.col >= 0 && h.col < MAP_COLS) {
        player.fog[h.row][h.col] = FOG_VISIBLE;
      }
    }
  }
}

// --- Research ---
export function startResearch(playerId, techKey) {
  const player = gameState.players[playerId];
  if (player.techs.includes(techKey)) return false;

  const tech = TECHS[techKey];
  if (!tech) return false;

  // Check prereqs
  for (const prereq of tech.prereqs) {
    if (!player.techs.includes(prereq)) return false;
  }

  player.currentResearch = techKey;
  player.researchProgress = 0;
  return true;
}

function processResearch(playerId) {
  const player = gameState.players[playerId];
  if (!player.currentResearch) return;

  player.researchProgress += player.sciencePerTurn;
  const tech = TECHS[player.currentResearch];

  if (player.researchProgress >= tech.cost) {
    player.techs.push(player.currentResearch);
    addNotification(playerId, `Discovered ${tech.name}!`);

    if (player.isHuman) Sound.playResearch();

    player.currentResearch = null;
    player.researchProgress = 0;
  }
}

// --- Production ---
function processProduction(playerId) {
  const player = gameState.players[playerId];

  for (const city of player.cities) {
    const yields = getCityYields(city);

    // Food & growth
    city.food += yields.food - city.population * 2;
    if (city.food >= city.foodToGrow) {
      city.population++;
      city.food = 0;
      city.foodToGrow = Math.floor(city.foodToGrow * 1.3);
      // Expand territory
      if (city.population % 2 === 0) {
        expandTerritory(city);
      }
      addNotification(playerId, `${city.name} has grown to size ${city.population}!`);
    }
    if (city.food < 0) {
      city.food = 0;
      if (city.population > 1) {
        city.population--;
        addNotification(playerId, `Starvation in ${city.name}! Population decreased.`);
      }
    }

    // Production
    if (city.buildQueue) {
      city.buildQueue.progress += yields.prod;
      let cost = 0;
      let item = null;
      const cb = getCivBonusForPlayer(city.playerId);

      if (city.buildQueue.type === 'unit') {
        item = UNITS[city.buildQueue.key];
        cost = Math.round(item.cost * (cb.unitCostMult ?? 1.0));
      } else if (city.buildQueue.type === 'building') {
        item = BUILDINGS[city.buildQueue.key];
        cost = item.cost;
      } else if (city.buildQueue.type === 'wonder') {
        item = WONDERS[city.buildQueue.key];
        cost = Math.round(item.cost * (cb.wonderCostMult ?? 1.0));
      }

      if (city.buildQueue.progress >= cost) {
        completeBuild(city);
      }
    }

    // Defense regeneration
    const maxDef = 5 + (city.buildings.includes('walls') ? 5 : 0);
    if (city.defense < maxDef) city.defense++;
  }
}

export function completeBuild(city) {
  const player = gameState.players[city.playerId];
  const queue = city.buildQueue;

  if (queue.type === 'unit') {
    const unit = spawnUnit(city.playerId, queue.key, city.col, city.row);
    if (unit) {
      addNotification(city.playerId, `${city.name} built ${UNITS[queue.key].name}!`);
      if (player.isHuman) Sound.playBuild();
    }
  } else if (queue.type === 'building') {
    city.buildings.push(queue.key);
    addNotification(city.playerId, `${city.name} built ${BUILDINGS[queue.key].name}!`);
    if (player.isHuman) Sound.playBuild();
  } else if (queue.type === 'wonder') {
    // Check not already built globally
    if (gameState.wondersBuiltGlobal[queue.key]) {
      addNotification(city.playerId, `${WONDERS[queue.key].name} was already built by another civilization!`);
    } else {
      player.wondersBuilt.push(queue.key);
      gameState.wondersBuiltGlobal[queue.key] = city.playerId;
      addNotification(city.playerId, `${city.name} completed ${WONDERS[queue.key].name}!`);
      if (player.isHuman) Sound.playWonder();

      // Special wonder effects
      if (queue.key === 'greatLibrary' || queue.key === 'oxfordUniversity') {
        grantFreeTech(city.playerId);
      }
      if (queue.key === 'darwin') {
        grantFreeTech(city.playerId);
        grantFreeTech(city.playerId);
      }
      if (queue.key === 'pyramids') {
        spawnUnit(city.playerId, 'worker', city.col, city.row);
      }
      if (queue.key === 'apollo') {
        player.hasApollo = true;
      }
    }
  }

  city.buildQueue = null;
  updatePlayerYields(city.playerId);
}

function grantFreeTech(playerId) {
  const player = gameState.players[playerId];
  const available = Object.keys(TECHS).filter(key => {
    if (player.techs.includes(key)) return false;
    const tech = TECHS[key];
    return tech.prereqs.every(p => player.techs.includes(p));
  });
  if (available.length > 0) {
    const tech = available[Math.floor(Math.random() * available.length)];
    player.techs.push(tech);
    addNotification(playerId, `Free technology: ${TECHS[tech].name}!`);
  }
}

function expandTerritory(city) {
  const currentTiles = new Set(city.territory.map(t => `${t.col},${t.row}`));
  const candidates = [];

  for (const t of city.territory) {
    for (const n of getNeighbors(t.col, t.row)) {
      const key = `${n.col},${n.row}`;
      if (!currentTiles.has(key)) {
        const tile = gameState.tiles[n.row]?.[n.col];
        if (tile && TERRAIN[tile.terrain].passable) {
          candidates.push(n);
          currentTiles.add(key);
        }
      }
    }
  }

  // Add up to 2 new tiles
  const shuffled = candidates.sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(2, shuffled.length); i++) {
    city.territory.push(shuffled[i]);
  }
}

// --- Set Build Queue ---
export function setBuildQueue(city, type, key) {
  city.buildQueue = { type, key, progress: 0 };
}

// --- End Turn ---
export function endTurn() {
  // Process human player
  processPlayerTurn(0);
  updateFog(0);

  // Process AI players
  for (let i = 1; i < gameState.players.length; i++) {
    if (!gameState.players[i].alive) continue;
    processPlayerTurn(i);
    updateFog(i);
  }

  // Update diplomacy goodwill decay / recovery each turn
  processDiplomacyTick();

  gameState.turn++;

  // Reset human units (use maxMoves to preserve civ move bonus)
  for (const unit of gameState.players[0].units) {
    unit.movesLeft = unit.maxMoves;
  }

  gameState.selectedUnit = null;
  gameState.selectedCity = null;

  updatePlayerYields(0);

  checkVictory();

  Sound.playEndTurn();
}

function processPlayerTurn(playerId) {
  const player = gameState.players[playerId];
  if (!player.alive) return;

  // Gold
  player.gold += player.goldPerTurn;

  // Culture
  player.culturePerTurn = 0;
  for (const city of player.cities) {
    const yields = getCityYields(city);
    player.culturePerTurn += yields.culture;
  }
  player.culture += player.culturePerTurn;
  player.totalCulture += player.culturePerTurn;

  // Research
  processResearch(playerId);

  // Production
  processProduction(playerId);

  // Heal units in friendly territory
  for (const unit of player.units) {
    if (unit.hp < 100) {
      const inCity = getCityAt(unit.col, unit.row);
      if (inCity && inCity.playerId === playerId) {
        unit.hp = Math.min(100, unit.hp + 20);
      } else if (unit.fortified) {
        unit.hp = Math.min(100, unit.hp + 10);
      } else {
        unit.hp = Math.min(100, unit.hp + 5);
      }
    }
  }

  // Auto-work worker tasks
  for (const unit of player.units) {
    if (unit.type === 'worker' && unit.task) {
      unit.task.turnsLeft--;
      unit.movesLeft = 0;
      if (unit.task.turnsLeft <= 0) {
        const tile = gameState.tiles[unit.row]?.[unit.col];
        if (tile) {
          if (unit.task.improvement === 'road') {
            tile.road = true;
            addNotification(playerId, `Worker finished building Road at ${TERRAIN[tile.terrain].name}.`);
          } else if (!tile.improvement) {
            tile.improvement = unit.task.improvement;
            addNotification(playerId, `Worker finished building ${unit.task.improvement} at ${TERRAIN[tile.terrain].name}.`);
            updatePlayerYields(playerId);
          }
          Sound.playBuild();
        }
        unit.task = null;
      }
    }
  }

  // Reset AI unit moves (use maxMoves to preserve civ move bonus)
  if (!player.isHuman) {
    for (const unit of player.units) {
      unit.movesLeft = unit.maxMoves;
    }
  }
}

// --- Victory Checking ---
function checkVictory() {
  if (gameState.gameOver) return;

  const alivePlayers = gameState.players.filter(p => p.alive);

  // Domination: only one player left with cities
  const playersWithCities = alivePlayers.filter(p => p.cities.length > 0);
  if (playersWithCities.length === 1) {
    declareVictory(playersWithCities[0].id, 'Domination');
    return;
  }

  // Also check if all capitals captured by one player
  for (const player of alivePlayers) {
    const capturedCapitals = gameState.players.filter(p => p.id !== player.id).every(other => {
      if (!other.alive) return true;
      return !other.cities.some(c => c.isCapital);
    });
    if (capturedCapitals && player.cities.length > 0) {
      declareVictory(player.id, 'Domination');
      return;
    }
  }

  // Science: research spaceTravel + have Apollo
  for (const player of alivePlayers) {
    if (player.techs.includes('spaceTravel') && player.hasApollo) {
      declareVictory(player.id, 'Science');
      return;
    }
  }

  // Culture
  for (const player of alivePlayers) {
    if (player.totalCulture >= CULTURE_VICTORY_THRESHOLD) {
      declareVictory(player.id, 'Culture');
      return;
    }
  }
}

function declareVictory(playerId, type) {
  gameState.gameOver = true;
  gameState.winner = playerId;
  gameState.victoryType = type;

  if (playerId === 0) {
    Sound.playVictory();
  } else {
    Sound.playDefeat();
  }
}

// --- Settler Action ---
export function settlerFoundCity(unit) {
  if (unit.type !== 'settler') return false;
  const tile = gameState.tiles[unit.row][unit.col];
  if (!TERRAIN[tile.terrain].passable) return false;
  if (getCityAt(unit.col, unit.row)) return false;

  // Min distance check from existing cities
  for (const player of gameState.players) {
    for (const city of player.cities) {
      if (hexDistance(unit.col, unit.row, city.col, city.row) < 3) return false;
    }
  }

  removeUnit(unit);
  foundCity(unit.playerId, unit.col, unit.row, false);
  updateFog(unit.playerId);
  Sound.playFoundCity();
  return true;
}

// --- Worker Action (build improvement) ---
// What improvement can be built on a tile? Returns { type, turns } or null.
export function getTileImprovementType(tile) {
  if (!tile || tile.improvement || tile.task) return null;
  switch (tile.terrain) {
    case 'grassland':
    case 'plains':
    case 'tundra':    return { type: 'farm',        turns: 3 };
    case 'hills':
    case 'mountains':
    case 'desert':    return { type: 'mine',        turns: 3 };
    case 'forest':    return { type: 'lumberMill',  turns: 2 };
    default:          return null;
  }
}

// Separate road-building action
export function workerBuildRoad(unit) {
  if (unit.type !== 'worker') return false;
  const tile = gameState.tiles[unit.row]?.[unit.col];
  if (!tile || !TERRAIN[tile.terrain].passable) return false;
  if (tile.road) return false;
  if (unit.task) return false;
  unit.task = { improvement: 'road', turnsLeft: 2 };
  unit.movesLeft = 0;
  addNotification(unit.playerId, `Worker started building Road (2 turns).`);
  return true;
}

export function workerBuildImprovement(unit) {
  if (unit.type !== 'worker') return false;
  const tile = gameState.tiles[unit.row]?.[unit.col];
  if (!tile) return false;
  if (unit.task) return false; // already working

  const imp = getTileImprovementType(tile);
  if (!imp) return false;

  unit.task = { improvement: imp.type, turnsLeft: imp.turns };
  unit.movesLeft = 0;
  addNotification(unit.playerId, `Worker started building ${imp.type} (${imp.turns} turns).`);
  return true;
}

// --- Fishing Boat Harvest ---
export function fishingBoatHarvest(unit) {
  if (unit.type !== 'fishingBoat') return false;
  const tile = gameState.tiles[unit.row]?.[unit.col];
  if (!tile) return false;
  if (tile.terrain !== 'ocean' && tile.terrain !== 'coast') return false;
  if (!tile.resource) return false;
  if (tile.improvement === 'fished') return false; // already harvested

  // Find nearest friendly city and add this tile to its territory
  const player = gameState.players[unit.playerId];
  let nearest = null;
  let nearestDist = Infinity;
  for (const city of player.cities) {
    const d = hexDistance(unit.col, unit.row, city.col, city.row);
    if (d < nearestDist) { nearestDist = d; nearest = city; }
  }
  if (!nearest) return false;

  // Add tile to city territory if not already there
  const alreadyWorked = nearest.territory.some(t => t.col === unit.col && t.row === unit.row);
  if (!alreadyWorked) {
    nearest.territory.push({ col: unit.col, row: unit.row });
  }

  tile.improvement = 'fished';
  unit.movesLeft = 0;
  Sound.playBuild();
  addNotification(unit.playerId, `Fishing Boat harvested ${RESOURCES[tile.resource].name} for ${nearest.name}!`);
  updatePlayerYields(unit.playerId);
  return true;
}

// --- Fortify ---
export function fortifyUnit(unit) {
  unit.fortified = true;
  unit.movesLeft = 0;
}

// --- Notifications ---
export function addNotification(playerId, message) {
  if (playerId === 0) {
    gameState.notifications.push(message);
  }
  gameState.log.push({ turn: gameState.turn, playerId, message });
}

export function clearNotifications() {
  gameState.notifications = [];
}

// --- Get available techs ---
export function getAvailableTechs(playerId) {
  const player = gameState.players[playerId];
  return Object.entries(TECHS).filter(([key, tech]) => {
    if (player.techs.includes(key)) return false;
    return tech.prereqs.every(p => player.techs.includes(p));
  });
}

// --- Get buildable items for a city ---
export function getBuildableUnits(city) {
  const player = gameState.players[city.playerId];
  const coastal = isCoastalCity(city);
  return Object.entries(UNITS).filter(([key, unit]) => {
    if (unit.techRequired && !player.techs.includes(unit.techRequired)) return false;
    if (unit.isNaval && !coastal) return false; // Naval units require coastal city
    return true;
  });
}

export function getBuildableBuildings(city) {
  const player = gameState.players[city.playerId];
  return Object.entries(BUILDINGS).filter(([key, building]) => {
    if (city.buildings.includes(key)) return false;
    if (building.techRequired && !player.techs.includes(building.techRequired)) return false;
    return true;
  });
}

export function getBuildableWonders(city) {
  const player = gameState.players[city.playerId];
  return Object.entries(WONDERS).filter(([key, wonder]) => {
    if (gameState.wondersBuiltGlobal[key] !== undefined) return false;
    if (wonder.techRequired && !player.techs.includes(wonder.techRequired)) return false;
    return true;
  });
}

// --- Get available units for current player that can still move ---
export function getNextMovableUnit() {
  const player = gameState.players[0];
  return player.units.find(u => u.movesLeft > 0);
}

// ============================================================
// DIPLOMACY SYSTEM
// ============================================================

function buildDiplomacyMatrix(n) {
  const m = [];
  for (let i = 0; i < n; i++) {
    m[i] = [];
    for (let j = 0; j < n; j++) {
      m[i][j] = i === j
        ? { relation: 'self', goodwill: 100 }
        : { relation: 'peace', goodwill: 50 };
    }
  }
  return m;
}

export function getDiplomacy(a, b) {
  if (!gameState?.diplomacy) return { relation: 'peace', goodwill: 50 };
  if (a === b) return { relation: 'self', goodwill: 100 };
  return gameState.diplomacy[a][b];
}

export function setRelation(a, b, relation) {
  if (!gameState?.diplomacy) return;
  gameState.diplomacy[a][b].relation = relation;
  gameState.diplomacy[b][a].relation = relation;
}

export function changeGoodwill(a, b, delta) {
  if (!gameState?.diplomacy || a === b) return;
  const val = Math.max(0, Math.min(100, gameState.diplomacy[a][b].goodwill + delta));
  gameState.diplomacy[a][b].goodwill = val;
  gameState.diplomacy[b][a].goodwill = val;
}

// --- Player/AI diplomatic actions ---

export function declareWar(attackerId, targetId) {
  if (getDiplomacy(attackerId, targetId).relation === 'war') return;
  setRelation(attackerId, targetId, 'war');
  changeGoodwill(attackerId, targetId, -30);

  const attacker = gameState.players[attackerId];
  const target = gameState.players[targetId];

  if (targetId === 0) {
    addNotification(0, `\u2694 ${attacker.civName} has declared WAR on you!`);
  } else if (attackerId === 0) {
    addNotification(0, `You declared war on ${target.civName}!`);
  } else {
    addNotification(0, `${attacker.civName} declared war on ${target.civName}!`);
  }

  // Break any alliance between these two
  // (already handled by setRelation overwriting 'alliance')
}

export function makePeace(a, b) {
  const rel = getDiplomacy(a, b).relation;
  if (rel !== 'war') return false;
  setRelation(a, b, 'peace');
  // Goodwill settles at 35 after a war — wary but not hostile
  gameState.diplomacy[a][b].goodwill = 35;
  gameState.diplomacy[b][a].goodwill = 35;

  const pa = gameState.players[a];
  const pb = gameState.players[b];
  if (a === 0 || b === 0) {
    addNotification(0, `\u262e Peace treaty signed with ${a === 0 ? pb.civName : pa.civName}.`);
  } else {
    addNotification(0, `${pa.civName} and ${pb.civName} have made peace.`);
  }
  return true;
}

export function formAlliance(a, b) {
  const rel = getDiplomacy(a, b).relation;
  if (rel === 'war') return false;
  setRelation(a, b, 'alliance');
  gameState.diplomacy[a][b].goodwill = 80;
  gameState.diplomacy[b][a].goodwill = 80;

  const pa = gameState.players[a];
  const pb = gameState.players[b];
  if (a === 0 || b === 0) {
    addNotification(0, `\u2605 Alliance formed with ${a === 0 ? pb.civName : pa.civName}!`);
  } else {
    addNotification(0, `${pa.civName} and ${pb.civName} formed an alliance!`);
  }
  return true;
}

export function giftGold(fromId, toId, amount = 50) {
  const from = gameState.players[fromId];
  if (from.gold < amount) return false;
  from.gold -= amount;
  gameState.players[toId].gold += amount;
  changeGoodwill(fromId, toId, 15);
  if (fromId === 0) {
    addNotification(0, `Sent ${amount} gold to ${gameState.players[toId].civName}. Relations improved.`);
  }
  return true;
}

export function demandTribute(demanderId, targetId, amount = 50) {
  const myStr = getCivStrength(demanderId);
  const theirStr = getCivStrength(targetId);
  const target = gameState.players[targetId];

  if (myStr > theirStr * 1.4) {
    // They comply — begrudgingly
    target.gold = Math.max(0, target.gold - amount);
    gameState.players[demanderId].gold += amount;
    changeGoodwill(demanderId, targetId, -20);
    if (demanderId === 0) {
      addNotification(0, `${target.civName} paid ${amount} gold in tribute.`);
    }
    return 'accepted';
  } else {
    // They refuse and are angered
    changeGoodwill(targetId, demanderId, -25);
    if (demanderId === 0) {
      addNotification(0, `${target.civName} refused your demand! Relations worsened.`);
    }
    return 'rejected';
  }
}

// Compute relative military + economic power of a civ
export function getCivStrength(playerId) {
  const p = gameState.players[playerId];
  return p.cities.length * 10 + p.units.length * 5 + p.techs.length * 2 + Math.floor(p.gold / 20);
}

// --- Incoming Proposals Queue ---

export function queueProposal(fromId, toId, type) {
  // No duplicates
  if (gameState.pendingProposals.some(p => p.fromId === fromId && p.type === type)) return;
  gameState.pendingProposals.push({ fromId, toId, type });
}

export function popNextProposal() {
  if (!gameState.pendingProposals.length) return null;
  return gameState.pendingProposals.shift();
}

// --- Goodwill label ---
export function goodwillLabel(g) {
  if (g >= 80) return 'Cordial';
  if (g >= 60) return 'Friendly';
  if (g >= 40) return 'Neutral';
  if (g >= 20) return 'Unfriendly';
  return 'Hostile';
}

// --- Per-turn diplomacy decay / recovery ---
function processDiplomacyTick() {
  const n = gameState.players.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const pa = gameState.players[i];
      const pb = gameState.players[j];
      if (!pa.alive || !pb.alive) continue;

      const diplo = gameState.diplomacy[i][j];
      if (diplo.relation === 'peace') {
        // Slow recovery toward neutral (50) while at peace
        if (diplo.goodwill < 50) changeGoodwill(i, j, 1);
        // Proximity tension if units near each other's cities
        const tension = getCivProximityTension(i, j);
        if (tension > 0) changeGoodwill(i, j, -tension);
      } else if (diplo.relation === 'alliance') {
        // Slight goodwill growth while allied
        if (diplo.goodwill < 90) changeGoodwill(i, j, 1);
      }
      // War: goodwill stays where it is until peace
    }
  }
}

function getCivProximityTension(a, b) {
  const pa = gameState.players[a];
  const pb = gameState.players[b];
  let tension = 0;
  for (const unit of pa.units) {
    for (const city of pb.cities) {
      const d = Math.abs(unit.col - city.col) + Math.abs(unit.row - city.row);
      if (d < 4) tension++;
    }
  }
  return Math.min(tension, 3); // cap at -3/turn
}
