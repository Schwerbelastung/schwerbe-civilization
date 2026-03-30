// ============================================================
// SchwerbeCivilization — AI Opponent Logic  (v1.3 + Naval Units)
// ============================================================

import { TECHS, UNITS, BUILDINGS, WONDERS, TERRAIN, MAP_COLS, MAP_ROWS } from './constants.js';

// Is this tile reachable by this unit type?
function tilePassableFor(tile, unit) {
  if (!tile) return false;
  const isNaval = !!(UNITS[unit.type]?.isNaval);
  if (isNaval) return tile.terrain === 'ocean' || tile.terrain === 'coast';
  return TERRAIN[tile.terrain].passable;
}
import { getNeighbors, hexDistance } from './hex.js';
import { getState, getAvailableTechs, getBuildableUnits, getBuildableBuildings,
         getBuildableWonders, setBuildQueue, startResearch, moveUnit,
         settlerFoundCity, getUnitAt, getCityAt, updateFog, spawnUnit, fortifyUnit,
         addNotification,
         getDiplomacy, setRelation, changeGoodwill, declareWar, makePeace,
         formAlliance, getCivStrength, queueProposal } from './gameState.js';

export function runAI(playerId) {
  const state = getState();
  const player = state.players[playerId];
  if (!player.alive) return;

  aiDiplomacy(player);   // Diplomatic decisions first
  aiResearch(player);
  aiProduction(player);
  aiMoveUnits(player);
  updateFog(playerId);
}

// ---- Diplomacy ----

function aiDiplomacy(player) {
  const state = getState();
  const myStrength = getCivStrength(player.id);

  for (const other of state.players) {
    if (other.id === player.id || !other.alive) continue;

    const diplo = getDiplomacy(player.id, other.id);
    const theirStrength = getCivStrength(other.id);

    if (diplo.relation === 'war') {
      // Offer peace to human if we're losing badly
      if (myStrength < theirStrength * 0.45 && Math.random() < 0.2) {
        if (other.isHuman) {
          queueProposal(player.id, 0, 'peace');
        } else {
          makePeace(player.id, other.id);
        }
      }

    } else if (diplo.relation === 'peace') {
      // Declare war if goodwill is very low and we have enough strength
      if (diplo.goodwill < 12 && myStrength > theirStrength * 0.7 && Math.random() < 0.12) {
        declareWar(player.id, other.id);
      }

      // Propose alliance to human if goodwill is high and we share no existing alliance with them
      const alreadyAllied = state.players.filter(
        p => p.id !== player.id && getDiplomacy(player.id, p.id).relation === 'alliance'
      ).length;
      if (diplo.goodwill >= 68 && alreadyAllied < 2 && other.isHuman && Math.random() < 0.07) {
        queueProposal(player.id, 0, 'alliance');
      }

      // AI-to-AI alliance if very friendly
      if (diplo.goodwill >= 72 && !other.isHuman && alreadyAllied < 2 && Math.random() < 0.07) {
        formAlliance(player.id, other.id);
      }

    } else if (diplo.relation === 'alliance') {
      // Break alliance if goodwill collapsed or they became overpowering
      if (diplo.goodwill < 20 || theirStrength > myStrength * 3.5) {
        setRelation(player.id, other.id, 'peace');
        if (other.isHuman) {
          addNotification(0, `${player.civName} has dissolved their alliance with you!`);
        } else {
          addNotification(0, `${player.civName} broke their alliance with ${other.civName}!`);
        }
      }
    }
  }
}

// ---- Research ----

function aiResearch(player) {
  if (player.currentResearch) return;

  const available = getAvailableTechs(player.id);
  if (available.length === 0) return;

  const priorities = available.sort((a, b) => {
    const [, techA] = a;
    const [, techB] = b;
    const scoreA = -techA.cost + (techA.unlocks.units.length * 20) + (techA.unlocks.buildings.length * 10);
    const scoreB = -techB.cost + (techB.unlocks.units.length * 20) + (techB.unlocks.buildings.length * 10);
    return scoreB - scoreA;
  });

  startResearch(player.id, priorities[0][0]);
}

// ---- Production ----

function aiProduction(player) {
  for (const city of player.cities) {
    if (city.buildQueue) continue;

    const militaryUnits = player.units.filter(u => UNITS[u.type]?.type === 'military').length;
    const hasWorker = player.units.some(u => u.type === 'worker');
    const civilians = player.units.filter(u => UNITS[u.type]?.type === 'civilian').length;

    if (militaryUnits < 2 + player.cities.length) {
      const units = getBuildableUnits(city);
      const military = units.filter(([, u]) => u.type === 'military');
      if (military.length > 0) {
        const best = military.sort((a, b) => b[1].attack - a[1].attack)[0];
        setBuildQueue(city, 'unit', best[0]);
        continue;
      }
    }

    if (!hasWorker && civilians < 2) {
      setBuildQueue(city, 'unit', 'worker');
      continue;
    }

    if (player.cities.length < 3 && !player.units.some(u => u.type === 'settler')) {
      setBuildQueue(city, 'unit', 'settler');
      continue;
    }

    const buildings = getBuildableBuildings(city);
    if (buildings.length > 0) {
      const sorted = buildings.sort((a, b) => {
        const scoreA = (a[1].effects.prod || 0) * 3 + (a[1].effects.science || 0) * 2 + (a[1].effects.gold || 0);
        const scoreB = (b[1].effects.prod || 0) * 3 + (b[1].effects.science || 0) * 2 + (b[1].effects.gold || 0);
        return scoreB - scoreA;
      });
      setBuildQueue(city, 'building', sorted[0][0]);
      continue;
    }

    const wonders = getBuildableWonders(city);
    if (wonders.length > 0) {
      setBuildQueue(city, 'wonder', wonders[0][0]);
      continue;
    }

    const units = getBuildableUnits(city);
    const military = units.filter(([, u]) => u.type === 'military');
    if (military.length > 0) {
      const best = military.sort((a, b) => b[1].attack - a[1].attack)[0];
      setBuildQueue(city, 'unit', best[0]);
    }
  }
}

// ---- Unit Movement ----

function aiMoveUnits(player) {
  const state = getState();
  const units = [...player.units];

  for (const unit of units) {
    if (!player.units.includes(unit)) continue;
    if (unit.movesLeft <= 0) continue;

    const unitDef = UNITS[unit.type];

    if (unit.type === 'settler') {
      aiMoveSettler(player, unit);
    } else if (unit.type === 'worker') {
      aiMoveWorker(player, unit);
    } else if (unitDef.type === 'military') {
      aiMoveMilitary(player, unit);
    }
  }
}

function aiMoveSettler(player, unit) {
  const state = getState();

  let tooClose = false;
  for (const p of state.players) {
    for (const city of p.cities) {
      if (hexDistance(unit.col, unit.row, city.col, city.row) < 3) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) break;
  }

  const tile = state.tiles[unit.row][unit.col];
  if (!tooClose && TERRAIN[tile.terrain].passable && (tile.terrain === 'grassland' || tile.terrain === 'plains')) {
    settlerFoundCity(unit);
    return;
  }

  moveTowardGoodLand(unit);
}

function aiMoveWorker(player, unit) {
  fortifyUnit(unit);
}

function aiMoveMilitary(player, unit) {
  const state = getState();

  let nearestEnemy = null;
  let nearestDist = Infinity;

  for (const other of state.players) {
    if (other.id === player.id || !other.alive) continue;
    // Respect alliances and peace — only target civs we're at war with
    if (getDiplomacy(player.id, other.id).relation !== 'war') continue;

    for (const eu of other.units) {
      if (player.fog[eu.row][eu.col] < 2) continue;
      const d = hexDistance(unit.col, unit.row, eu.col, eu.row);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = { col: eu.col, row: eu.row };
      }
    }

    for (const ec of other.cities) {
      if (player.fog[ec.row][ec.col] < 2) continue;
      const d = hexDistance(unit.col, unit.row, ec.col, ec.row);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = { col: ec.col, row: ec.row };
      }
    }
  }

  let maxMoves = 3;
  while (unit.movesLeft > 0 && maxMoves-- > 0) {
    if (nearestEnemy && nearestDist <= 8) {
      moveToward(unit, nearestEnemy.col, nearestEnemy.row);
    } else {
      moveTowardUnexplored(player, unit);
    }
  }
}

function moveToward(unit, targetCol, targetRow) {
  const state = getState();
  const neighbors = getNeighbors(unit.col, unit.row);
  let bestNeighbor = null;
  let bestDist = hexDistance(unit.col, unit.row, targetCol, targetRow);

  for (const n of neighbors) {
    const tile = state.tiles[n.row]?.[n.col];
    if (!tilePassableFor(tile, unit)) continue;

    const existing = getUnitAt(n.col, n.row);
    if (existing && existing.playerId === unit.playerId) continue;
    // Don't walk into allied territory if we can avoid it
    if (existing && getDiplomacy(unit.playerId, existing.playerId).relation === 'alliance') continue;

    const d = hexDistance(n.col, n.row, targetCol, targetRow);
    if (d < bestDist) {
      bestDist = d;
      bestNeighbor = n;
    }
  }

  if (bestNeighbor) {
    moveUnit(unit, bestNeighbor.col, bestNeighbor.row);
  }
}

function moveTowardUnexplored(player, unit) {
  const neighbors = getNeighbors(unit.col, unit.row);
  const shuffled = neighbors.sort(() => Math.random() - 0.5);
  const state = getState();

  for (const n of shuffled) {
    const tile = state.tiles[n.row]?.[n.col];
    if (!tilePassableFor(tile, unit)) continue;
    const existing = getUnitAt(n.col, n.row);
    if (existing && existing.playerId === unit.playerId) continue;

    if (player.fog[n.row][n.col] === 0) {
      moveUnit(unit, n.col, n.row);
      return;
    }
  }

  for (const n of shuffled) {
    const tile = state.tiles[n.row]?.[n.col];
    if (!tilePassableFor(tile, unit)) continue;
    const existing = getUnitAt(n.col, n.row);
    if (existing) continue;
    moveUnit(unit, n.col, n.row);
    return;
  }
}

function moveTowardGoodLand(unit) {
  const state = getState();
  const neighbors = getNeighbors(unit.col, unit.row);
  const shuffled = neighbors.sort(() => Math.random() - 0.5);

  for (const n of shuffled) {
    const tile = state.tiles[n.row]?.[n.col];
    if (!tilePassableFor(tile, unit)) continue;
    const existing = getUnitAt(n.col, n.row);
    if (existing) continue;
    moveUnit(unit, n.col, n.row);
    return;
  }
}
