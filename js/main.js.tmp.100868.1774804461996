// ============================================================
// SchwerbeCivilization — Main Entry Point
// ============================================================

import { createGame, getState, updateFog, saveGame, loadGame, hasSave } from './gameState.js';
import { CIV_NAMES, GAME_VERSION, setMapDimensions } from './constants.js';
import { initRenderer, render, centerOnHex } from './renderer.js';
import { initUI, updateSidebar, updateTopBar } from './ui.js';
import { initAudio, playTitleFanfare, startMusic, stopMusic, toggleMusic, toggleSfx } from './sound.js';

let animFrame = null;

// --- Civ Preview on Start Screen ---
function updateCivPreview(key) {
  const civ = CIV_NAMES.find(c => c.key === key);
  const el = document.getElementById('civPreview');
  if (!civ || !el) return;
  el.innerHTML =
    `<span class="civ-trait">${civ.bonusLabel.toUpperCase()}</span><br>` +
    `<span class="civ-bonus">+ ${civ.bonusDesc}</span><br>` +
    `<span class="civ-malus">- ${civ.malusDesc}</span>`;
}

// --- Start Screen ---
function setupStartScreen() {
  const startBtn = document.getElementById('btnStart');
  const playerNameInput = document.getElementById('playerName');
  const numPlayersSelect = document.getElementById('numPlayers');
  const civPicker = document.getElementById('civPicker');

  // Show Load Save button only if a save exists
  const loadBtn = document.getElementById('btnLoadSave');
  if (hasSave()) loadBtn.style.display = '';
  loadBtn.addEventListener('click', () => loadAndStartGame());

  // Live civ preview
  civPicker.addEventListener('change', () => updateCivPreview(civPicker.value));
  updateCivPreview(civPicker.value); // Show default on load

  startBtn.addEventListener('click', () => {
    const playerName = playerNameInput.value.trim() || 'Player';
    const numPlayers = parseInt(numPlayersSelect.value, 10);
    const playerCivKey = civPicker.value;
    const mapType = document.getElementById('mapType').value;
    const mapSizeVal = document.getElementById('mapSize').value;
    const [cols, rows] = mapSizeVal.split('x').map(Number);
    setMapDimensions(cols, rows);
    startGame(playerName, numPlayers, playerCivKey, mapType);
  });

  // Enter key to start
  playerNameInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') startBtn.click();
  });

  // Play title fanfare on interaction
  let fanfarePlayed = false;
  document.getElementById('startScreen').addEventListener('click', () => {
    if (!fanfarePlayed) {
      initAudio();
      playTitleFanfare();
      fanfarePlayed = true;
    }
  });
}

function initGameScreen() {
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('gameScreen').style.display = 'flex';
  initAudio();
  initRenderer(document.getElementById('gameCanvas'));
}

function wireGameButtons() {
  document.getElementById('btnSave').addEventListener('click', () => {
    const ok = saveGame();
    // Brief visual feedback on the button
    const btn = document.getElementById('btnSave');
    btn.textContent = ok ? 'Saved!' : 'Error!';
    setTimeout(() => { btn.textContent = 'Save'; }, 1500);
  });
  document.getElementById('btnToggleMusic').addEventListener('click', () => {
    const on = toggleMusic();
    document.getElementById('btnToggleMusic').textContent = on ? '♫' : '♫̸';
  });
  document.getElementById('btnToggleSfx').addEventListener('click', () => {
    const on = toggleSfx();
    document.getElementById('btnToggleSfx').textContent = on ? '🔊' : '🔇';
  });
}

function loadAndStartGame() {
  if (!loadGame()) return;
  initGameScreen();
  const state = getState();
  initUI();
  updateFog(0);
  const player = state.players[0];
  if (player.cities.length > 0) centerOnHex(player.cities[0].col, player.cities[0].row);
  updateSidebar();
  updateTopBar();
  startMusic();
  wireGameButtons();
  if (animFrame) cancelAnimationFrame(animFrame);
  gameLoop();
}

function startGame(playerName, numPlayers, playerCivKey, mapType) {
  initGameScreen();

  // Create game state
  createGame(numPlayers, playerName, undefined, playerCivKey, mapType);
  const state = getState();

  // Init UI
  initUI();
  updateFog(0);

  // Center camera on player's capital
  const player = state.players[0];
  if (player.cities.length > 0) {
    centerOnHex(player.cities[0].col, player.cities[0].row);
  }

  updateSidebar();
  updateTopBar();
  startMusic();
  wireGameButtons();
  if (animFrame) cancelAnimationFrame(animFrame);
  gameLoop();
}

function gameLoop() {
  render();
  animFrame = requestAnimationFrame(gameLoop);
}

// --- Version display ---
document.getElementById('splashVersion').textContent = `SchwerbeCivilization v${GAME_VERSION}`;
document.getElementById('versionBadge').textContent = `v${GAME_VERSION}`;

// --- Init ---
setupStartScreen();
