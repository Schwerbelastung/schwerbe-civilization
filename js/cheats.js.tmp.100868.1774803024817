// ============================================================
// SchwerbeCivilization — Cheats Menu  (v1.3)
// ============================================================

import { MAP_COLS, MAP_ROWS, TECHS, UNITS } from './constants.js';
import { getState, updateFog, spawnUnit, updatePlayerYields, completeBuild, addNotification } from './gameState.js';
import { FOG_VISIBLE } from './constants.js';

let yieldsMultiplied = false;

// --- Individual Cheat Functions ---

export function cheatCompleteProduction() {
  const state = getState();
  const player = state.players[0];
  for (const city of player.cities) {
    if (city.buildQueue) {
      city.buildQueue.progress = 999999;
      completeBuild(city);
    }
  }
  addNotification(0, 'CHEAT: All production completed!');
}

export function cheatToggle10xYields() {
  yieldsMultiplied = !yieldsMultiplied;
  addNotification(0, yieldsMultiplied ? 'CHEAT: 10x yields ON' : 'CHEAT: 10x yields OFF');
  return yieldsMultiplied;
}

export function isYieldsMultiplied() {
  return yieldsMultiplied;
}

// Called each end-of-turn to apply the 10x bonus
export function cheatTick() {
  if (!yieldsMultiplied) return;
  const state = getState();
  const player = state.players[0];
  // Add 9x extra (the normal 1x already happened via processPlayerTurn)
  player.gold += player.goldPerTurn * 9;
  player.science += player.sciencePerTurn * 9;
  player.culture += player.culturePerTurn * 9;
  player.totalCulture += player.culturePerTurn * 9;
  if (player.currentResearch) {
    player.researchProgress += player.sciencePerTurn * 9;
  }
}

export function cheatRevealMap() {
  const state = getState();
  const player = state.players[0];
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      player.fog[r][c] = FOG_VISIBLE;
    }
  }
  addNotification(0, 'CHEAT: Map revealed!');
}

export function cheatAddGold() {
  const state = getState();
  state.players[0].gold += 500;
  addNotification(0, 'CHEAT: +500 Gold!');
}

export function cheatResearchAll() {
  const state = getState();
  const player = state.players[0];
  for (const key of Object.keys(TECHS)) {
    if (!player.techs.includes(key)) player.techs.push(key);
  }
  player.currentResearch = null;
  player.researchProgress = 0;
  updatePlayerYields(0);
  addNotification(0, 'CHEAT: All techs researched!');
}

export function cheatSpawnFriendly(unitKey = 'tank') {
  const state = getState();
  const player = state.players[0];
  const cap = player.cities[0];
  if (!cap) return;
  spawnUnit(0, unitKey, cap.col, cap.row);
  addNotification(0, `CHEAT: Spawned ${UNITS[unitKey].name} for you!`);
}

export function cheatSpawnEnemy(unitKey = 'tank') {
  const state = getState();
  const enemies = state.players.filter(p => p.id !== 0 && p.alive && p.cities.length > 0);
  if (!enemies.length) return;
  const target = enemies[Math.floor(Math.random() * enemies.length)];
  const city = target.cities[0];
  spawnUnit(target.id, unitKey, city.col, city.row);
  addNotification(0, `CHEAT: Spawned ${UNITS[unitKey].name} for ${target.civName}!`);
}

export function cheatMaxPopulation() {
  const state = getState();
  for (const city of state.players[0].cities) {
    city.population = 10;
    city.food = 0;
    city.foodToGrow = 999;
  }
  updatePlayerYields(0);
  addNotification(0, 'CHEAT: All cities set to population 10!');
}

export function cheatWinGame() {
  const state = getState();
  state.gameOver = true;
  state.winner = 0;
  state.victoryType = 'Cheat';
  addNotification(0, 'CHEAT: Instant victory!');
}

export function cheatKillAllEnemies() {
  const state = getState();
  for (const player of state.players) {
    if (player.id === 0) continue;
    player.units = [];
    player.cities = [];
    player.alive = false;
  }
  addNotification(0, 'CHEAT: All enemies eliminated!');
}

// --- Panel Init ---
export function initCheats(updateSidebar, updateTopBar, showVictory) {
  const btn = document.getElementById('btnCheat');
  const panel = document.getElementById('cheatPanel');
  const close = document.getElementById('closeCheat');

  btn.addEventListener('click', () => {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  });
  close.addEventListener('click', () => { panel.style.display = 'none'; });

  // Wire each button
  document.getElementById('cheatComplete').addEventListener('click', () => {
    cheatCompleteProduction(); updateSidebar(); updateTopBar();
  });
  document.getElementById('cheat10x').addEventListener('click', () => {
    const on = cheatToggle10xYields();
    document.getElementById('cheat10x').textContent = on ? '10x Yields: ON' : '10x Yields: OFF';
    document.getElementById('cheat10x').classList.toggle('cheat-active', on);
    updateTopBar();
  });
  document.getElementById('cheatReveal').addEventListener('click', () => {
    cheatRevealMap(); updateFog(0);
  });
  document.getElementById('cheatGold').addEventListener('click', () => {
    cheatAddGold(); updateTopBar();
  });
  document.getElementById('cheatTechs').addEventListener('click', () => {
    cheatResearchAll(); updateTopBar();
  });
  document.getElementById('cheatSpawnFriendly').addEventListener('click', () => {
    cheatSpawnFriendly('tank'); updateSidebar();
  });
  document.getElementById('cheatSpawnEnemy').addEventListener('click', () => {
    cheatSpawnEnemy('tank');
  });
  document.getElementById('cheatPopulation').addEventListener('click', () => {
    cheatMaxPopulation(); updateTopBar();
  });
  document.getElementById('cheatKillEnemies').addEventListener('click', () => {
    cheatKillAllEnemies(); updateSidebar(); updateTopBar();
  });
  document.getElementById('cheatWin').addEventListener('click', () => {
    cheatWinGame();
    showVictory();
  });
}
