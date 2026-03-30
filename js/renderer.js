// ============================================================
// SchwerbeCivilization — Canvas Renderer
// ============================================================

import { MAP_COLS, MAP_ROWS, HEX_SIZE, TERRAIN, RESOURCES, UNITS, BUILDINGS, WONDERS,
         FOG_UNEXPLORED, FOG_EXPLORED, FOG_VISIBLE } from './constants.js';
import { hexToPixel, hexCorners, getMapPixelSize, getNeighbors } from './hex.js';
import { getState, getCityAt, getUnitAt } from './gameState.js';

let canvas, ctx;
let cameraX = 0, cameraY = 0;
let scale = 1;
let hoveredHex = null;

export function initRenderer(canvasEl) {
  canvas = canvasEl;
  ctx = canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
  const container = canvas.parentElement;
  canvas.width = container.clientWidth;
  canvas.height = container.clientHeight;
}

export function getCanvas() { return canvas; }
export function getCtx() { return ctx; }
export function getCamera() { return { x: cameraX, y: cameraY, scale }; }

export function setCamera(x, y) {
  cameraX = x;
  cameraY = y;
}

export function moveCamera(dx, dy) {
  cameraX += dx;
  cameraY += dy;
}

export function zoomCamera(delta) {
  scale = Math.max(0.3, Math.min(2.5, scale + delta));
}

export function setHoveredHex(hex) {
  hoveredHex = hex;
}

export function centerOnHex(col, row) {
  const { x, y } = hexToPixel(col, row);
  cameraX = x - canvas.width / (2 * scale);
  cameraY = y - canvas.height / (2 * scale);
}

export function screenToWorld(sx, sy) {
  return {
    x: sx / scale + cameraX,
    y: sy / scale + cameraY
  };
}

// --- Main Render ---
export function render() {
  const state = getState();
  if (!state) return;

  ctx.fillStyle = '#0a0a12';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-cameraX, -cameraY);

  const player = state.players[0];

  // Determine visible range
  const hexW = Math.sqrt(3) * HEX_SIZE;
  const startCol = Math.max(0, Math.floor(cameraX / hexW) - 2);
  const endCol = Math.min(MAP_COLS, Math.ceil((cameraX + canvas.width / scale) / hexW) + 2);
  const startRow = Math.max(0, Math.floor(cameraY / (HEX_SIZE * 1.5)) - 2);
  const endRow = Math.min(MAP_ROWS, Math.ceil((cameraY + canvas.height / scale) / (HEX_SIZE * 1.5)) + 2);

  // Mark tiles with pending worker tasks for rendering
  const pendingTiles = [];
  for (const p of state.players) {
    for (const u of p.units) {
      if (u.task && u.type === 'worker') {
        const t = state.tiles[u.row]?.[u.col];
        if (t) { t._pendingImprovement = true; pendingTiles.push(t); }
      }
    }
  }

  // Draw terrain
  for (let r = startRow; r < endRow; r++) {
    for (let c = startCol; c < endCol; c++) {
      const fog = player.fog[r][c];
      if (fog === FOG_UNEXPLORED) continue;

      const tile = state.tiles[r][c];
      const { x, y } = hexToPixel(c, r);

      drawHex(x, y, tile, fog);
    }
  }

  // Clear pending markers
  for (const t of pendingTiles) delete t._pendingImprovement;

  // Draw territory borders
  for (const p of state.players) {
    if (!p.alive) continue;
    for (const city of p.cities) {
      for (const t of city.territory) {
        if (player.fog[t.row]?.[t.col] >= FOG_EXPLORED) {
          drawTerritoryBorder(t.col, t.row, p.color, 0.15);
        }
      }
    }
  }

  // Draw cities
  for (const p of state.players) {
    for (const city of p.cities) {
      if (player.fog[city.row]?.[city.col] >= FOG_EXPLORED) {
        drawCity(city, p);
      }
    }
  }

  // Draw units
  for (const p of state.players) {
    for (const unit of p.units) {
      if (player.fog[unit.row]?.[unit.col] === FOG_VISIBLE) {
        drawUnit(unit, p);
      }
    }
  }

  // Draw selection highlight
  if (state.selectedUnit) {
    const unit = state.selectedUnit;
    const { x, y } = hexToPixel(unit.col, unit.row);
    drawHexOutline(x, y, '#ffffff', 3);

    // Draw movement range
    if (unit.movesLeft > 0) {
      drawMovementRange(unit);
    }
  }

  if (state.selectedCity) {
    const city = state.selectedCity;
    const { x, y } = hexToPixel(city.col, city.row);
    drawHexOutline(x, y, '#ffdd00', 3);
  }

  // Hovered hex highlight
  if (hoveredHex) {
    const { x, y } = hexToPixel(hoveredHex.col, hoveredHex.row);
    drawHexOutline(x, y, 'rgba(255,255,255,0.4)', 2);
  }

  ctx.restore();

  // Draw minimap
  drawMinimap(state, player);
}

function drawHex(cx, cy, tile, fog) {
  const terrain = TERRAIN[tile.terrain];
  const corners = hexCorners(cx, cy);

  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 6; i++) {
    ctx.lineTo(corners[i].x, corners[i].y);
  }
  ctx.closePath();

  // Fill terrain color
  ctx.fillStyle = terrain.color;
  ctx.fill();

  // Terrain texture patterns
  drawTerrainDetails(cx, cy, tile.terrain);

  // Fog dimming
  if (fog === FOG_EXPLORED) {
    ctx.beginPath();
    ctx.moveTo(corners[0].x, corners[0].y);
    for (let i = 1; i < 6; i++) ctx.lineTo(corners[i].x, corners[i].y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fill();
  }

  // Grid lines
  ctx.strokeStyle = fog === FOG_VISIBLE ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.1)';
  ctx.lineWidth = 0.5;
  ctx.stroke();

  // Resource indicator
  if (tile.resource && fog !== FOG_UNEXPLORED) {
    const res = RESOURCES[tile.resource];

    ctx.beginPath();
    ctx.arc(cx, cy + HEX_SIZE * 0.4, 6, 0, Math.PI * 2);
    ctx.fillStyle = res.color;
    ctx.fill();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 0.5;
    ctx.stroke();

    ctx.fillStyle = '#000';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(res.symbol, cx, cy + HEX_SIZE * 0.4);
  }

  // Road
  if (tile.road && fog !== FOG_UNEXPLORED) {
    ctx.strokeStyle = '#c8a050';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - HEX_SIZE * 0.5, cy);
    ctx.lineTo(cx + HEX_SIZE * 0.5, cy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy - HEX_SIZE * 0.4);
    ctx.lineTo(cx, cy + HEX_SIZE * 0.4);
    ctx.stroke();
  }

  // Improvement marker
  if (tile.improvement && fog !== FOG_UNEXPLORED) {
    const impColors = { farm: '#50c840', mine: '#a0a0b0', lumberMill: '#a06428' };
    const impSymbols = { farm: 'F', mine: 'M', lumberMill: 'L' };
    const col = impColors[tile.improvement] || '#ffcc00';
    const sym = impSymbols[tile.improvement] || '?';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(cx - HEX_SIZE * 0.35, cy - HEX_SIZE * 0.3, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000';
    ctx.font = 'bold 6px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, cx - HEX_SIZE * 0.35, cy - HEX_SIZE * 0.3);
  }

  // In-progress improvement (worker task pending on this tile)
  if (tile._pendingImprovement && fog !== FOG_UNEXPLORED) {
    ctx.strokeStyle = 'rgba(255,220,50,0.7)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(cx - HEX_SIZE * 0.35, cy - HEX_SIZE * 0.3, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawTerrainDetails(cx, cy, terrain) {
  ctx.save();

  switch (terrain) {
    case 'forest':
      ctx.fillStyle = '#2a6a2a';
      for (let i = 0; i < 3; i++) {
        const tx = cx - 8 + (i * 8);
        const ty = cy - 2 + (i % 2) * 4;
        ctx.beginPath();
        ctx.moveTo(tx, ty - 6);
        ctx.lineTo(tx - 4, ty + 3);
        ctx.lineTo(tx + 4, ty + 3);
        ctx.fill();
      }
      break;

    case 'hills':
      ctx.fillStyle = 'rgba(100,80,50,0.4)';
      ctx.beginPath();
      ctx.arc(cx - 4, cy + 2, 8, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 5, cy, 7, Math.PI, 0);
      ctx.fill();
      break;

    case 'mountains':
      ctx.fillStyle = '#908080';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx - 8, cy + 4);
      ctx.lineTo(cx + 8, cy + 4);
      ctx.fill();
      ctx.fillStyle = '#d0d0d0';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx - 3, cy - 4);
      ctx.lineTo(cx + 3, cy - 4);
      ctx.fill();
      break;

    case 'desert':
      ctx.fillStyle = 'rgba(200,180,100,0.3)';
      ctx.beginPath();
      ctx.arc(cx - 3, cy + 3, 6, Math.PI, 0);
      ctx.fill();
      break;

    case 'coast':
    case 'ocean':
      ctx.strokeStyle = 'rgba(100,160,220,0.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy);
      ctx.quadraticCurveTo(cx - 4, cy - 3, cx, cy);
      ctx.quadraticCurveTo(cx + 4, cy + 3, cx + 8, cy);
      ctx.stroke();
      break;

    case 'tundra':
      ctx.fillStyle = 'rgba(200,220,230,0.2)';
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(cx - 8 + i * 4, cy - 4 + (i % 3) * 3, 2, 2);
      }
      break;
  }

  ctx.restore();
}

function drawHexOutline(cx, cy, color, lineWidth) {
  const corners = hexCorners(cx, cy);
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 6; i++) {
    ctx.lineTo(corners[i].x, corners[i].y);
  }
  ctx.closePath();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
}

function drawTerritoryBorder(col, row, color, alpha) {
  const { x, y } = hexToPixel(col, row);
  const corners = hexCorners(x, y);
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < 6; i++) {
    ctx.lineTo(corners[i].x, corners[i].y);
  }
  ctx.closePath();

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawCity(city, player) {
  const { x, y } = hexToPixel(city.col, city.row);

  // City base
  ctx.fillStyle = player.darkColor || player.color;
  ctx.fillRect(x - 10, y - 8, 20, 16);

  // City buildings
  ctx.fillStyle = player.color;
  ctx.fillRect(x - 8, y - 10, 5, 12);
  ctx.fillRect(x - 1, y - 13, 4, 15);
  ctx.fillRect(x + 5, y - 10, 5, 12);

  // Roofs
  ctx.fillStyle = '#e0c080';
  ctx.fillRect(x - 8, y - 11, 5, 2);
  ctx.fillRect(x - 1, y - 14, 4, 2);
  ctx.fillRect(x + 5, y - 11, 5, 2);

  // Capital star
  if (city.isCapital) {
    ctx.fillStyle = '#ffd700';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('\u2605', x, y - 17);
  }

  // City name
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  const nameWidth = ctx.measureText(city.name).width;
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(x - nameWidth / 2 - 3, y + 8, nameWidth + 6, 12);

  ctx.fillStyle = '#ffffff';
  ctx.fillText(city.name, x, y + 9);

  // Population badge
  ctx.fillStyle = player.color;
  ctx.beginPath();
  ctx.arc(x + 14, y - 14, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 8px monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(city.population), x + 14, y - 14);

  // Build progress bar
  if (city.buildQueue) {
    let cost = 1;
    if (city.buildQueue.type === 'unit') cost = UNITS[city.buildQueue.key]?.cost || 1;
    else if (city.buildQueue.type === 'building') cost = BUILDINGS[city.buildQueue.key]?.cost || 1;
    else if (city.buildQueue.type === 'wonder') cost = WONDERS[city.buildQueue.key]?.cost || 1;

    const progress = Math.min(1, city.buildQueue.progress / cost);
    const barWidth = 20;

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(x - barWidth / 2, y + 21, barWidth, 3);
    ctx.fillStyle = '#60c060';
    ctx.fillRect(x - barWidth / 2, y + 21, barWidth * progress, 3);
  }
}

function drawUnit(unit, player) {
  const { x, y } = hexToPixel(unit.col, unit.row);
  const unitDef = UNITS[unit.type];

  // Unit circle background
  const radius = 10;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = player.color;
  ctx.fill();
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Unit symbol
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(unitDef.symbol, x, y);

  // HP bar
  if (unit.hp < 100) {
    const hpWidth = 14;
    const hpHeight = 2;
    ctx.fillStyle = '#400';
    ctx.fillRect(x - hpWidth / 2, y + radius + 2, hpWidth, hpHeight);
    ctx.fillStyle = unit.hp > 50 ? '#0a0' : (unit.hp > 25 ? '#aa0' : '#a00');
    ctx.fillRect(x - hpWidth / 2, y + radius + 2, hpWidth * (unit.hp / 100), hpHeight);
  }

  // Moves indicator (green dot)
  if (player.isHuman && unit.movesLeft > 0) {
    ctx.fillStyle = '#0f0';
    ctx.beginPath();
    ctx.arc(x + radius - 2, y - radius + 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fortified indicator
  if (unit.fortified) {
    ctx.strokeStyle = '#88aaff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, radius + 3, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawMovementRange(unit) {
  const state = getState();
  const neighbors = getNeighbors(unit.col, unit.row);

  for (const n of neighbors) {
    const tile = state.tiles[n.row]?.[n.col];
    if (!tile) continue;
    const terrain = TERRAIN[tile.terrain];
    if (!terrain.passable) continue;
    if (terrain.moveCost > unit.movesLeft) continue;

    const existing = getUnitAt(n.col, n.row);
    if (existing && existing.playerId === unit.playerId) continue;

    const { x, y } = hexToPixel(n.col, n.row);
    const isEnemy = existing && existing.playerId !== unit.playerId;
    drawHexOutline(x, y, isEnemy ? 'rgba(255,80,80,0.7)' : 'rgba(100,255,100,0.5)', 2);
  }
}

// --- Minimap ---
function drawMinimap(state, player) {
  const minimapEl = document.getElementById('minimap');
  if (!minimapEl) return;

  const mCanvas = minimapEl.querySelector('canvas');
  let mc;
  if (!mCanvas) {
    mc = document.createElement('canvas');
    mc.width = minimapEl.clientWidth || 200;
    mc.height = minimapEl.clientHeight || 120;
    mc.style.width = '100%';
    mc.style.height = '100%';
    minimapEl.appendChild(mc);
  } else {
    mc = mCanvas;
  }

  const mctx = mc.getContext('2d');
  const w = mc.width;
  const h = mc.height;
  const sx = w / MAP_COLS;
  const sy = h / MAP_ROWS;

  mctx.fillStyle = '#0a0a08';
  mctx.fillRect(0, 0, w, h);

  // Draw terrain dots
  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      if (player.fog[r][c] === FOG_UNEXPLORED) continue;
      const tile = state.tiles[r][c];
      mctx.fillStyle = TERRAIN[tile.terrain].color;
      if (player.fog[r][c] === FOG_EXPLORED) {
        mctx.globalAlpha = 0.5;
      }
      mctx.fillRect(c * sx, r * sy, Math.max(sx, 1), Math.max(sy, 1));
      mctx.globalAlpha = 1;
    }
  }

  // Draw cities
  for (const p of state.players) {
    for (const city of p.cities) {
      if (player.fog[city.row]?.[city.col] >= FOG_EXPLORED) {
        mctx.fillStyle = p.color;
        mctx.fillRect(city.col * sx - 1, city.row * sy - 1, 3, 3);
      }
    }
  }

  // Draw viewport rectangle
  const hexW = Math.sqrt(3) * HEX_SIZE;
  const hexH = 2 * HEX_SIZE;
  const viewLeft = (cameraX / (hexW * MAP_COLS)) * w;
  const viewTop = (cameraY / (hexH * 0.75 * MAP_ROWS)) * h;
  const viewW = (canvas.width / scale / (hexW * MAP_COLS)) * w;
  const viewH = (canvas.height / scale / (hexH * 0.75 * MAP_ROWS)) * h;

  mctx.strokeStyle = '#fff';
  mctx.lineWidth = 1;
  mctx.strokeRect(viewLeft, viewTop, viewW, viewH);
}
