// ============================================================
// SchwerbeCivilization — UI Management  (v1.3 + Naval Units)
// ============================================================

import { TERRAIN, RESOURCES, TECHS, BUILDINGS, WONDERS, UNITS, ERA_COLORS, CULTURE_VICTORY_THRESHOLD, CIV_NAMES } from './constants.js';
import { pixelToHex, hexToPixel } from './hex.js';
import { getState, endTurn, setBuildQueue, startResearch, moveUnit, settlerFoundCity,
         workerBuildImprovement, workerBuildRoad, fishingBoatHarvest, fortifyUnit,
         getCityYields, getAvailableTechs, getTileImprovementType,
         getBuildableUnits, getBuildableBuildings, getBuildableWonders,
         updateFog, getNextMovableUnit, clearNotifications, isCoastalCity,
         getDiplomacy, setRelation, declareWar, makePeace, formAlliance, giftGold, demandTribute,
         goodwillLabel, getCivStrength, queueProposal, popNextProposal, changeGoodwill } from './gameState.js';
import { runAI } from './ai.js';
import { initCheats, cheatTick } from './cheats.js';
import { screenToWorld, centerOnHex, setHoveredHex, moveCamera, zoomCamera, getCamera } from './renderer.js';
import * as Sound from './sound.js';

let isDragging = false;
let dragStartX = 0, dragStartY = 0;
let currentPanel = null; // 'city', 'tech', 'unit', null
let showTechTree = false;
let showLog = false;
let showDiplomacy = false;

export function initUI() {
  const canvas = document.getElementById('gameCanvas');

  // Mouse events
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseup', onMouseUp);
  canvas.addEventListener('wheel', onWheel);
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  // Keyboard
  document.addEventListener('keydown', onKeyDown);

  // UI Buttons
  document.getElementById('btnEndTurn').addEventListener('click', doEndTurn);
  document.getElementById('btnTechTree').addEventListener('click', () => {
    showTechTree = !showTechTree;
    if (showTechTree) {
      renderTechTree();
      document.getElementById('techPanel').style.display = 'block';
    } else {
      document.getElementById('techPanel').style.display = 'none';
    }
    Sound.playClick();
  });
  document.getElementById('btnLog').addEventListener('click', () => {
    showLog = !showLog;
    document.getElementById('logPanel').style.display = showLog ? 'block' : 'none';
    if (showLog) renderLog();
    Sound.playClick();
  });

  document.getElementById('closeTech').addEventListener('click', () => {
    showTechTree = false;
    document.getElementById('techPanel').style.display = 'none';
  });
  document.getElementById('closeLog').addEventListener('click', () => {
    showLog = false;
    document.getElementById('logPanel').style.display = 'none';
  });
  document.getElementById('closeCityPanel').addEventListener('click', () => {
    getState().selectedCity = null;
    document.getElementById('cityPanel').style.display = 'none';
  });

  document.getElementById('btnDiplomacy').addEventListener('click', () => {
    showDiplomacy = !showDiplomacy;
    if (showDiplomacy) {
      renderDiplomacyPanel();
      document.getElementById('diplomacyPanel').style.display = 'block';
    } else {
      document.getElementById('diplomacyPanel').style.display = 'none';
    }
    Sound.playDiplomacyOpen();
  });
  document.getElementById('closeDiplomacy').addEventListener('click', () => {
    showDiplomacy = false;
    document.getElementById('diplomacyPanel').style.display = 'none';
  });

  // Show the player's civ card in the sidebar
  renderCivCard();

  // Cheats menu
  initCheats(updateSidebar, updateTopBar, showVictoryScreen);
}

function onMouseDown(e) {
  if (e.button === 2 || e.button === 1) {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    return;
  }

  if (e.button === 0) {
    const rect = e.target.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { x, y } = screenToWorld(sx, sy);
    const hex = pixelToHex(x, y);
    if (!hex) return;

    handleHexClick(hex.col, hex.row);
  }
}

function onMouseMove(e) {
  if (isDragging) {
    const dx = (e.clientX - dragStartX) / getCamera().scale;
    const dy = (e.clientY - dragStartY) / getCamera().scale;
    moveCamera(-dx, -dy);
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    return;
  }

  const rect = e.target.getBoundingClientRect();
  const sx = e.clientX - rect.left;
  const sy = e.clientY - rect.top;
  const { x, y } = screenToWorld(sx, sy);
  const hex = pixelToHex(x, y);
  setHoveredHex(hex);

  // Update tile info
  if (hex) {
    updateTileInfo(hex.col, hex.row);
  }
}

function onMouseUp(e) {
  isDragging = false;
}

function onWheel(e) {
  e.preventDefault();
  zoomCamera(e.deltaY > 0 ? -0.1 : 0.1);
}

function onKeyDown(e) {
  const state = getState();
  if (!state || state.gameOver) return;

  switch (e.key) {
    case 'Enter':
      doEndTurn();
      break;
    case 'f':
    case 'F':
      if (state.selectedUnit) {
        fortifyUnit(state.selectedUnit);
        Sound.playSelect();
      }
      break;
    case 'b':
    case 'B':
      if (state.selectedUnit && state.selectedUnit.type === 'settler') {
        settlerFoundCity(state.selectedUnit);
        state.selectedUnit = null;
        updateSidebar();
      }
      break;
    case 'i':
    case 'I':
      if (state.selectedUnit && state.selectedUnit.type === 'worker') {
        workerBuildImprovement(state.selectedUnit);
        updateSidebar();
      }
      break;
    case 'r':
    case 'R':
      if (state.selectedUnit && state.selectedUnit.type === 'worker') {
        workerBuildRoad(state.selectedUnit);
        updateSidebar();
      }
      break;
    case 'h':
    case 'H':
      if (state.selectedUnit && state.selectedUnit.type === 'fishingBoat') {
        fishingBoatHarvest(state.selectedUnit);
        updateSidebar();
      }
      break;
    case 'Tab':
      e.preventDefault();
      selectNextUnit();
      break;
    case 'Escape':
      state.selectedUnit = null;
      state.selectedCity = null;
      document.getElementById('cityPanel').style.display = 'none';
      document.getElementById('techPanel').style.display = 'none';
      document.getElementById('logPanel').style.display = 'none';
      showTechTree = false;
      showLog = false;
      break;
    case 'ArrowUp':
    case 'w':
      moveCamera(0, -30);
      break;
    case 'ArrowDown':
    case 's':
      moveCamera(0, 30);
      break;
    case 'ArrowLeft':
    case 'a':
      moveCamera(-30, 0);
      break;
    case 'ArrowRight':
    case 'd':
      moveCamera(30, 0);
      break;
  }
}

function handleHexClick(col, row) {
  const state = getState();
  if (!state || state.gameOver) return;

  const player = state.players[0];

  // If we have a selected unit, try to move it
  if (state.selectedUnit && state.selectedUnit.playerId === 0) {
    const unit = state.selectedUnit;

    // Clicking same hex - deselect
    if (unit.col === col && unit.row === row) {
      state.selectedUnit = null;
      updateSidebar();
      return;
    }

    // Try to move
    if (unit.movesLeft > 0) {
      const result = moveUnit(unit, col, row);
      if (result !== false) {
        updateFog(0);
        updateSidebar();

        // If unit ran out of moves, auto-select next
        if (unit.movesLeft <= 0 || !player.units.includes(unit)) {
          state.selectedUnit = null;
        }
        return;
      }
    }
  }

  // Check if clicking on own unit
  for (const unit of player.units) {
    if (unit.col === col && unit.row === row) {
      state.selectedUnit = unit;
      state.selectedCity = null;
      document.getElementById('cityPanel').style.display = 'none';
      Sound.playSelect();
      updateSidebar();
      return;
    }
  }

  // Check if clicking on own city
  for (const city of player.cities) {
    if (city.col === col && city.row === row) {
      state.selectedCity = city;
      state.selectedUnit = null;
      openCityPanel(city);
      Sound.playSelect();
      return;
    }
  }

  // Deselect
  state.selectedUnit = null;
  state.selectedCity = null;
  document.getElementById('cityPanel').style.display = 'none';
  updateSidebar();
}

function doEndTurn() {
  const state = getState();
  if (!state || state.gameOver) return;

  clearNotifications();

  // Run AI for each non-human player
  for (let i = 1; i < state.players.length; i++) {
    if (state.players[i].alive) {
      runAI(i);
    }
  }

  endTurn();
  cheatTick();
  updateSidebar();
  updateTopBar();

  // Show notifications
  if (state.notifications.length > 0) {
    showNotifications(state.notifications);
  }

  // Check victory
  if (state.gameOver) {
    showVictoryScreen();
    return;
  }

  // Auto-select next unit with moves
  selectNextUnit();

  // Check if player needs to pick research
  const player = state.players[0];
  if (!player.currentResearch && player.cities.length > 0) {
    showTechTree = true;
    renderTechTree();
    document.getElementById('techPanel').style.display = 'block';
  }

  // Show any pending AI proposals (peace / alliance offers)
  showNextProposal();

  // Refresh diplomacy panel if open
  if (showDiplomacy) renderDiplomacyPanel();
}

function selectNextUnit() {
  const state = getState();
  const unit = getNextMovableUnit();
  if (unit) {
    state.selectedUnit = unit;
    centerOnHex(unit.col, unit.row);
    Sound.playSelect();
  }
  updateSidebar();
}

// --- Civ Card (shown once in sidebar) ---
function renderCivCard() {
  const state = getState();
  const player = state?.players[0];
  if (!player) return;
  const civ = CIV_NAMES.find(c => c.key === player.civKey);
  if (!civ) return;
  const el = document.getElementById('civCard');
  if (!el) return;
  el.innerHTML = `
    <div class="civ-card" style="border-left: 3px solid ${player.color}">
      <div class="civ-card-name" style="color:${player.color}">${civ.name}</div>
      <div class="civ-card-leader">${player.name} &bull; ${civ.bonusLabel}</div>
      <div class="civ-card-bonus">+ ${civ.bonusDesc}</div>
      <div class="civ-card-malus">- ${civ.malusDesc}</div>
    </div>`;
}

// --- Worker action buttons helper ---
function workerActionButtons(unit) {
  const state = getState();
  const tile = state.tiles[unit.row]?.[unit.col];
  if (!tile) return '';

  if (unit.task) {
    const label = unit.task.improvement === 'road' ? 'Road' :
                  unit.task.improvement.charAt(0).toUpperCase() + unit.task.improvement.slice(1);
    return `<div class="worker-task">Building ${label}... (${unit.task.turnsLeft} turns)</div>`;
  }

  const imp = getTileImprovementType(tile);
  const canRoad = !tile.road && tile.terrain !== 'ocean' && tile.terrain !== 'coast';

  let html = '';
  if (imp) {
    const labels = { farm: 'Farm', mine: 'Mine', lumberMill: 'Lumber Mill' };
    html += `<button onclick="window.gameUI.improve()">Build ${labels[imp.type] || imp.type} (I) — ${imp.turns}t</button>`;
  }
  if (canRoad) {
    html += `<button onclick="window.gameUI.buildRoad()">Build Road (R) — 2t</button>`;
  }
  if (!html) html = '<div class="hint" style="font-size:10px">No improvement here</div>';
  return html;
}

// --- Sidebar ---
export function updateSidebar() {
  const state = getState();
  if (!state) return;

  const sidebar = document.getElementById('unitInfo');
  const player = state.players[0];

  if (state.selectedUnit) {
    const unit = state.selectedUnit;
    const unitDef = UNITS[unit.type];
    sidebar.innerHTML = `
      <div class="unit-card">
        <div class="unit-name" style="color:${player.color}">${unitDef.name}</div>
        <div class="unit-stats">
          <div>HP: <span class="${unit.hp > 50 ? 'stat-good' : 'stat-bad'}">${unit.hp}/100</span></div>
          <div>ATK: ${unitDef.attack} | DEF: ${unitDef.defense}</div>
          <div>Moves: ${unit.movesLeft}/${unit.maxMoves}</div>
          ${unit.fortified ? '<div class="fortified">FORTIFIED</div>' : ''}
        </div>
        <div class="unit-actions">
          ${unitDef.type === 'military' && !unitDef.isNaval ? '<button onclick="window.gameUI.fortify()">Fortify (F)</button>' : ''}
          ${unit.type === 'settler' ? '<button onclick="window.gameUI.foundCity()">Found City (B)</button>' : ''}
          ${unit.type === 'worker' ? workerActionButtons(unit) : ''}
          ${unit.type === 'fishingBoat' ? '<button onclick="window.gameUI.harvest()">Harvest (H)</button>' : ''}
        </div>
      </div>
    `;
  } else {
    sidebar.innerHTML = `<div class="hint">Select a unit or city<br>Tab = next unit</div>`;
  }
}

export function updateTopBar() {
  const state = getState();
  if (!state) return;

  const player = state.players[0];
  document.getElementById('turnCounter').textContent = `Turn ${state.turn}`;
  document.getElementById('goldDisplay').textContent = `Gold: ${player.gold} (${player.goldPerTurn >= 0 ? '+' : ''}${player.goldPerTurn})`;
  document.getElementById('scienceDisplay').textContent = `Science: ${player.sciencePerTurn}/t`;
  document.getElementById('cultureDisplay').textContent = `Culture: ${player.totalCulture} (${player.culturePerTurn}/t)`;

  // Research display
  const researchEl = document.getElementById('researchDisplay');
  if (player.currentResearch) {
    const tech = TECHS[player.currentResearch];
    const pct = Math.floor((player.researchProgress / tech.cost) * 100);
    researchEl.textContent = `Researching: ${tech.name} (${pct}%)`;
  } else {
    researchEl.textContent = 'No research!';
    researchEl.style.color = '#ff6666';
  }
}

function updateTileInfo(col, row) {
  const state = getState();
  const player = state.players[0];
  if (player.fog[row]?.[col] === 0) return;

  const tile = state.tiles[row]?.[col];
  if (!tile) return;

  const terrain = TERRAIN[tile.terrain];
  const infoEl = document.getElementById('tileInfo');
  let info = `${terrain.name} (${col},${row})`;
  if (terrain.food || terrain.prod || terrain.gold) {
    info += ` | F:${terrain.food} P:${terrain.prod} G:${terrain.gold}`;
  }
  if (tile.resource) {
    info += ` | ${RESOURCES[tile.resource].name}`;
  }
  infoEl.textContent = info;
}

// --- City Panel ---
function openCityPanel(city) {
  const panel = document.getElementById('cityPanel');
  panel.style.display = 'block';

  const yields = getCityYields(city);
  const player = getState().players[city.playerId];

  let buildingsList = city.buildings.map(b => BUILDINGS[b]?.name || b).join(', ') || 'None';

  let queueInfo = 'Nothing';
  if (city.buildQueue) {
    let name = '';
    let cost = 1;
    if (city.buildQueue.type === 'unit') {
      name = UNITS[city.buildQueue.key]?.name;
      cost = UNITS[city.buildQueue.key]?.cost;
    } else if (city.buildQueue.type === 'building') {
      name = BUILDINGS[city.buildQueue.key]?.name;
      cost = BUILDINGS[city.buildQueue.key]?.cost;
    } else if (city.buildQueue.type === 'wonder') {
      name = WONDERS[city.buildQueue.key]?.name;
      cost = WONDERS[city.buildQueue.key]?.cost;
    }
    const pct = Math.floor((city.buildQueue.progress / cost) * 100);
    const turns = Math.ceil((cost - city.buildQueue.progress) / Math.max(1, yields.prod));
    queueInfo = `${name} (${pct}%, ~${turns} turns)`;
  }

  document.getElementById('cityTitle').textContent = city.name;
  document.getElementById('cityTitle').style.color = player.color;
  document.getElementById('cityDetails').innerHTML = `
    <div class="city-stat">Population: <b>${city.population}</b></div>
    <div class="city-stat">Food: ${city.food}/${city.foodToGrow} (+${yields.food - city.population * 2}/t)</div>
    <div class="city-stat">Production: +${yields.prod}/t</div>
    <div class="city-stat">Gold: +${yields.gold}/t</div>
    <div class="city-stat">Science: +${yields.science}/t</div>
    <div class="city-stat">Culture: +${yields.culture}/t</div>
    <div class="city-stat">Defense: ${city.defense}</div>
    <div class="city-stat">Buildings: ${buildingsList}</div>
    <div class="city-stat">Building: ${queueInfo}</div>
  `;

  // Build options
  renderBuildOptions(city);
}

function renderBuildOptions(city) {
  const container = document.getElementById('buildOptions');
  container.innerHTML = '<h4>Build:</h4>';

  // Units
  const units = getBuildableUnits(city);
  if (units.length > 0) {
    const unitSection = document.createElement('div');
    unitSection.innerHTML = '<div class="build-section">Units</div>';
    for (const [key, unit] of units) {
      const btn = document.createElement('button');
      btn.className = 'build-btn';
      const yields = getCityYields(city);
      const turns = Math.ceil(unit.cost / Math.max(1, yields.prod));
      btn.innerHTML = `${unit.name} <span class="build-cost">${unit.cost}p ~${turns}t</span>`;
      btn.onclick = () => {
        setBuildQueue(city, 'unit', key);
        Sound.playClick();
        openCityPanel(city);
      };
      unitSection.appendChild(btn);
    }
    container.appendChild(unitSection);
  }

  // Buildings
  const buildings = getBuildableBuildings(city);
  if (buildings.length > 0) {
    const buildSection = document.createElement('div');
    buildSection.innerHTML = '<div class="build-section">Buildings</div>';
    for (const [key, building] of buildings) {
      const btn = document.createElement('button');
      btn.className = 'build-btn';
      const yields = getCityYields(city);
      const turns = Math.ceil(building.cost / Math.max(1, yields.prod));
      let effectStr = Object.entries(building.effects).map(([k, v]) => `+${v} ${k}`).join(', ');
      btn.innerHTML = `${building.name} <span class="build-cost">${building.cost}p ~${turns}t</span><br><span class="build-effect">${effectStr}</span>`;
      btn.onclick = () => {
        setBuildQueue(city, 'building', key);
        Sound.playClick();
        openCityPanel(city);
      };
      buildSection.appendChild(btn);
    }
    container.appendChild(buildSection);
  }

  // Wonders
  const wonders = getBuildableWonders(city);
  if (wonders.length > 0) {
    const wonderSection = document.createElement('div');
    wonderSection.innerHTML = '<div class="build-section wonder-section">Wonders</div>';
    for (const [key, wonder] of wonders) {
      const btn = document.createElement('button');
      btn.className = 'build-btn wonder-btn';
      const yields = getCityYields(city);
      const turns = Math.ceil(wonder.cost / Math.max(1, yields.prod));
      btn.innerHTML = `${wonder.name} <span class="build-cost">${wonder.cost}p ~${turns}t</span><br><span class="build-effect">${wonder.description}</span>`;
      btn.onclick = () => {
        setBuildQueue(city, 'wonder', key);
        Sound.playClick();
        Sound.playWonder();
        openCityPanel(city);
      };
      wonderSection.appendChild(btn);
    }
    container.appendChild(wonderSection);
  }
}

// --- Tech Tree ---
function renderTechTree() {
  const container = document.getElementById('techList');
  container.innerHTML = '';
  const state = getState();
  const player = state.players[0];
  const available = getAvailableTechs(0);
  const availableKeys = new Set(available.map(([k]) => k));

  // Group by era
  const eras = {};
  for (const [key, tech] of Object.entries(TECHS)) {
    if (!eras[tech.era]) eras[tech.era] = [];
    eras[tech.era].push([key, tech]);
  }

  for (const [era, techs] of Object.entries(eras)) {
    const eraDiv = document.createElement('div');
    eraDiv.className = 'tech-era';

    const eraHeader = document.createElement('div');
    eraHeader.className = 'era-header';
    eraHeader.textContent = era + ' Era';
    eraHeader.style.borderLeftColor = ERA_COLORS[era] || '#888';
    eraDiv.appendChild(eraHeader);

    for (const [key, tech] of techs) {
      const techBtn = document.createElement('button');
      const isResearched = player.techs.includes(key);
      const isAvailable = availableKeys.has(key);
      const isCurrent = player.currentResearch === key;

      techBtn.className = `tech-btn ${isResearched ? 'researched' : ''} ${isAvailable ? 'available' : ''} ${isCurrent ? 'current' : ''}`;

      let unlockStr = '';
      if (tech.unlocks.units.length) unlockStr += 'Units: ' + tech.unlocks.units.map(u => UNITS[u]?.name || u).join(', ') + '. ';
      if (tech.unlocks.buildings.length) unlockStr += 'Buildings: ' + tech.unlocks.buildings.map(b => BUILDINGS[b]?.name || b).join(', ') + '. ';
      if (tech.unlocks.wonders.length) unlockStr += 'Wonders: ' + tech.unlocks.wonders.map(w => WONDERS[w]?.name || w).join(', ') + '. ';

      const turnsNeeded = isResearched ? '' : ` (~${Math.ceil(tech.cost / Math.max(1, player.sciencePerTurn))} turns)`;

      techBtn.innerHTML = `
        <span class="tech-name">${tech.name}</span>
        <span class="tech-cost">${isResearched ? '✓' : tech.cost + ' sci' + turnsNeeded}</span>
        ${unlockStr ? `<span class="tech-unlocks">${unlockStr}</span>` : ''}
      `;

      if (isAvailable && !isResearched) {
        techBtn.onclick = () => {
          startResearch(0, key);
          Sound.playClick();
          updateTopBar();
          renderTechTree();
        };
      }

      techBtn.disabled = !isAvailable || isResearched;
      eraDiv.appendChild(techBtn);
    }

    container.appendChild(eraDiv);
  }
}

// --- Log Panel ---
function renderLog() {
  const container = document.getElementById('logContent');
  const state = getState();
  container.innerHTML = '';

  const entries = state.log.filter(l => l.playerId === 0).slice(-30).reverse();
  for (const entry of entries) {
    const div = document.createElement('div');
    div.className = 'log-entry';
    div.textContent = `[Turn ${entry.turn}] ${entry.message}`;
    container.appendChild(div);
  }
}

// --- Notifications ---
function showNotifications(messages) {
  const container = document.getElementById('notifications');
  container.innerHTML = '';
  container.style.display = 'block';

  for (const msg of messages) {
    const div = document.createElement('div');
    div.className = 'notification';
    div.textContent = msg;
    container.appendChild(div);
  }

  setTimeout(() => {
    container.style.display = 'none';
  }, 4000);
}

// --- Victory Screen ---
export function showVictoryScreen() {
  const state = getState();
  const winner = state.players[state.winner];
  const overlay = document.getElementById('victoryOverlay');
  overlay.style.display = 'flex';

  document.getElementById('victoryTitle').textContent =
    state.winner === 0 ? 'VICTORY!' : 'DEFEAT';
  document.getElementById('victoryTitle').style.color =
    state.winner === 0 ? '#ffd700' : '#ff4444';
  const isPlayerVictory = state.winner === 0;
  const player = state.players[0];
  document.getElementById('victoryDetails').innerHTML = isPlayerVictory
    ? `<p>${winner.civName} achieves <b>${state.victoryType} Victory</b>!</p>
       <p>Leader: ${winner.name} &bull; Turn ${state.turn}</p>
       <p>Cities: ${winner.cities.length} &bull; Techs: ${winner.techs.length}</p>
       <p>Culture: ${winner.totalCulture} &bull; Gold: ${winner.gold}</p>`
    : `<p>Your civilization has fallen.</p>
       <p><b>${winner.civName}</b> wins by <b>${state.victoryType} Victory</b>.</p>
       <p>Leader: ${winner.name} &bull; Turn ${state.turn}</p>
       <p>You had ${player.cities.length} cities and ${player.techs.length} techs.</p>`;
}

// ============================================================
// DIPLOMACY PANEL
// ============================================================

function relBadge(rel) {
  if (rel === 'war')      return '<span class="rel-badge rel-war">\u2694 WAR</span>';
  if (rel === 'alliance') return '<span class="rel-badge rel-alliance">\u2605 ALLY</span>';
  return '<span class="rel-badge rel-peace">\u262e PEACE</span>';
}

function goodwillBar(g) {
  const pct = g;
  let color = '#a06030';
  if (g >= 70) color = '#40a040';
  else if (g >= 45) color = '#a0a030';
  else if (g >= 20) color = '#a06030';
  else color = '#a03030';
  return `<div class="gw-bar-bg"><div class="gw-bar-fill" style="width:${pct}%;background:${color}"></div></div>`;
}

export function renderDiplomacyPanel() {
  const container = document.getElementById('diplomacyList');
  container.innerHTML = '';
  const state = getState();
  const player = state.players[0];
  const myStrength = getCivStrength(0);

  const otherPlayers = state.players.filter(p => p.id !== 0 && p.alive);
  if (otherPlayers.length === 0) {
    container.innerHTML = '<div class="hint">No other civilizations.</div>';
    return;
  }

  for (const other of otherPlayers) {
    const diplo = getDiplomacy(0, other.id);
    const { relation, goodwill } = diplo;
    const label = goodwillLabel(goodwill);
    const theirStr = getCivStrength(other.id);

    const row = document.createElement('div');
    row.className = 'diplo-row';

    // Civ header
    row.innerHTML = `
      <div class="diplo-civ-header">
        <div class="diplo-civ-dot" style="background:${other.color}"></div>
        <span class="diplo-civ-name" style="color:${other.color}">${other.civName}</span>
        <span class="diplo-leader">${other.name}</span>
        ${relBadge(relation)}
      </div>
      <div class="diplo-gw-row">
        ${goodwillBar(goodwill)}
        <span class="diplo-gw-label">${label} (${goodwill})</span>
      </div>
      <div class="diplo-stats">
        Strength: ${theirStr} | Cities: ${other.cities.length} | Units: ${other.units.length}
      </div>
    `;

    // Action buttons
    const actions = document.createElement('div');
    actions.className = 'diplo-actions';

    if (relation === 'war') {
      const btnPeace = document.createElement('button');
      btnPeace.className = 'diplo-btn diplo-btn-peace';
      btnPeace.textContent = 'Offer Peace';
      btnPeace.onclick = () => {
        makePeace(0, other.id);
        Sound.playPeace();
        renderDiplomacyPanel();
        updateTopBar();
      };
      actions.appendChild(btnPeace);

    } else if (relation === 'peace') {
      const btnWar = document.createElement('button');
      btnWar.className = 'diplo-btn diplo-btn-war';
      btnWar.textContent = '\u2694 Declare War';
      btnWar.onclick = () => {
        if (!confirm(`Declare war on ${other.civName}?`)) return;
        declareWar(0, other.id);
        Sound.playDeclareWar();
        renderDiplomacyPanel();
      };
      actions.appendChild(btnWar);

      if (goodwill >= 55) {
        const btnAlly = document.createElement('button');
        btnAlly.className = 'diplo-btn diplo-btn-ally';
        btnAlly.textContent = '\u2605 Propose Alliance';
        btnAlly.onclick = () => {
          // AI accepts if goodwill >= 60
          if (goodwill >= 60) {
            formAlliance(0, other.id);
            Sound.playAlliance();
          } else {
            changeGoodwill(0, other.id, -5); // slight rebuff
            showNotifications([`${other.civName} declined your alliance proposal.`]);
          }
          renderDiplomacyPanel();
        };
        actions.appendChild(btnAlly);
      }

    } else if (relation === 'alliance') {
      const btnBreak = document.createElement('button');
      btnBreak.className = 'diplo-btn diplo-btn-war';
      btnBreak.textContent = 'Break Alliance';
      btnBreak.onclick = () => {
        if (!confirm(`Break alliance with ${other.civName}?`)) return;
        setRelation(0, other.id, 'peace');
        changeGoodwill(0, other.id, -20);
        showNotifications([`Alliance with ${other.civName} dissolved.`]);
        Sound.playClick();
        renderDiplomacyPanel();
      };
      actions.appendChild(btnBreak);
    }

    // Gift gold (available in peace/alliance)
    if (relation !== 'war') {
      const btnGift = document.createElement('button');
      btnGift.className = 'diplo-btn';
      btnGift.textContent = 'Gift 50 Gold';
      const gold = state.players[0].gold;
      btnGift.disabled = gold < 50;
      btnGift.title = gold < 50 ? 'Not enough gold' : `+15 goodwill`;
      btnGift.onclick = () => {
        if (giftGold(0, other.id, 50)) {
          Sound.playClick();
          renderDiplomacyPanel();
          updateTopBar();
        }
      };
      actions.appendChild(btnGift);
    }

    // Demand tribute (if we're stronger and at peace)
    if (relation === 'peace' && myStrength > theirStr * 1.2) {
      const btnTrib = document.createElement('button');
      btnTrib.className = 'diplo-btn diplo-btn-trib';
      btnTrib.textContent = 'Demand Tribute';
      btnTrib.onclick = () => {
        const result = demandTribute(0, other.id, 50);
        if (result === 'accepted') Sound.playBuild();
        else Sound.playError();
        renderDiplomacyPanel();
        updateTopBar();
      };
      actions.appendChild(btnTrib);
    }

    row.appendChild(actions);
    container.appendChild(row);

    // Divider
    const hr = document.createElement('div');
    hr.className = 'diplo-divider';
    container.appendChild(hr);
  }
}

// --- Incoming Proposal Modal ---

function showNextProposal() {
  const proposal = popNextProposal();
  if (!proposal) return;

  const state = getState();
  const fromCiv = state.players[proposal.fromId];
  if (!fromCiv || !fromCiv.alive) {
    showNextProposal(); // skip dead civs
    return;
  }

  const modal = document.getElementById('proposalModal');
  const title = document.getElementById('proposalTitle');
  const text = document.getElementById('proposalText');
  const colorBar = document.getElementById('proposalCivColor');

  colorBar.style.background = fromCiv.color;

  if (proposal.type === 'peace') {
    title.textContent = 'Peace Offer';
    text.innerHTML = `
      <b style="color:${fromCiv.color}">${fromCiv.civName}</b> (${fromCiv.name})
      proposes a <b>Peace Treaty</b>.<br><br>
      They wish to end the current war between your civilizations.
    `;
    Sound.playPeace();
  } else if (proposal.type === 'alliance') {
    title.textContent = 'Alliance Proposal';
    text.innerHTML = `
      <b style="color:${fromCiv.color}">${fromCiv.civName}</b> (${fromCiv.name})
      offers a <b>Military Alliance</b>.<br><br>
      Your civilizations would be bound not to attack each other.
    `;
    Sound.playAlliance();
  }

  modal.style.display = 'flex';

  document.getElementById('proposalAccept').onclick = () => {
    modal.style.display = 'none';
    if (proposal.type === 'peace') {
      makePeace(0, proposal.fromId);
      Sound.playPeace();
    } else if (proposal.type === 'alliance') {
      formAlliance(0, proposal.fromId);
      Sound.playAlliance();
    }
    if (showDiplomacy) renderDiplomacyPanel();
    showNextProposal(); // show next if queued
  };

  document.getElementById('proposalReject').onclick = () => {
    modal.style.display = 'none';
    changeGoodwill(0, proposal.fromId, -10);
    showNotifications([`${fromCiv.civName}'s proposal was rejected.`]);
    if (showDiplomacy) renderDiplomacyPanel();
    showNextProposal();
  };
}

// Expose actions for button onclick handlers
window.gameUI = {
  fortify() {
    const state = getState();
    if (state.selectedUnit) {
      fortifyUnit(state.selectedUnit);
      state.selectedUnit = null;
      Sound.playSelect();
      updateSidebar();
    }
  },
  foundCity() {
    const state = getState();
    if (state.selectedUnit && state.selectedUnit.type === 'settler') {
      if (settlerFoundCity(state.selectedUnit)) {
        state.selectedUnit = null;
        updateSidebar();
        updateTopBar();
      } else {
        Sound.playError();
      }
    }
  },
  improve() {
    const state = getState();
    if (state.selectedUnit && state.selectedUnit.type === 'worker') {
      workerBuildImprovement(state.selectedUnit);
      updateSidebar();
    }
  },
  buildRoad() {
    const state = getState();
    if (state.selectedUnit && state.selectedUnit.type === 'worker') {
      workerBuildRoad(state.selectedUnit);
      updateSidebar();
    }
  },
  harvest() {
    const state = getState();
    if (state.selectedUnit && state.selectedUnit.type === 'fishingBoat') {
      fishingBoatHarvest(state.selectedUnit);
      updateSidebar();
    }
  },
  newGame() {
    document.getElementById('victoryOverlay').style.display = 'none';
    document.getElementById('gameScreen').style.display = 'none';
    document.getElementById('startScreen').style.display = 'flex';
  }
};
