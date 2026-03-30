// ============================================================
// SchwerbeCivilization — Hex Grid Utilities (Offset Coords, odd-r)
// ============================================================

import { HEX_SIZE, MAP_COLS, MAP_ROWS } from './constants.js';

// Hex dimensions
const HEX_W = Math.sqrt(3) * HEX_SIZE;
const HEX_H = 2 * HEX_SIZE;

// Convert hex (col, row) to pixel center
export function hexToPixel(col, row) {
  const x = HEX_W * (col + 0.5 * (row & 1)) + HEX_W / 2;
  const y = row * HEX_H * 0.75 + HEX_H / 2;
  return { x, y };
}

// Convert pixel to hex (col, row)
export function pixelToHex(px, py) {
  // Approximate - find closest hex center
  let bestCol = 0, bestRow = 0, bestDist = Infinity;
  // Narrow search region
  const approxRow = Math.round((py - HEX_H / 2) / (HEX_H * 0.75));
  const approxCol = Math.round((px - HEX_W / 2) / HEX_W);
  for (let r = approxRow - 2; r <= approxRow + 2; r++) {
    for (let c = approxCol - 2; c <= approxCol + 2; c++) {
      if (r < 0 || r >= MAP_ROWS || c < 0 || c >= MAP_COLS) continue;
      const { x, y } = hexToPixel(c, r);
      const dist = (px - x) ** 2 + (py - y) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        bestCol = c;
        bestRow = r;
      }
    }
  }
  if (bestDist < (HEX_SIZE * HEX_SIZE * 2)) {
    return { col: bestCol, row: bestRow };
  }
  return null;
}

// Get hex corner points for drawing
export function hexCorners(cx, cy) {
  const corners = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i - 30);
    corners.push({
      x: cx + HEX_SIZE * Math.cos(angle),
      y: cy + HEX_SIZE * Math.sin(angle)
    });
  }
  return corners;
}

// Get neighbors for odd-r offset hex grid
const NEIGHBOR_OFFSETS_EVEN = [
  [+1, 0], [0, -1], [-1, -1],
  [-1, 0], [-1, +1], [0, +1]
];
const NEIGHBOR_OFFSETS_ODD = [
  [+1, 0], [+1, -1], [0, -1],
  [-1, 0], [0, +1], [+1, +1]
];

export function getNeighbors(col, row) {
  const offsets = (row & 1) ? NEIGHBOR_OFFSETS_ODD : NEIGHBOR_OFFSETS_EVEN;
  const neighbors = [];
  for (const [dc, dr] of offsets) {
    const nc = col + dc;
    const nr = row + dr;
    if (nc >= 0 && nc < MAP_COLS && nr >= 0 && nr < MAP_ROWS) {
      neighbors.push({ col: nc, row: nr });
    }
  }
  return neighbors;
}

// Get all hexes within a given radius
export function hexesInRange(col, row, range) {
  const results = [];
  const visited = new Set();
  visited.add(`${col},${row}`);
  results.push({ col, row });
  let frontier = [{ col, row }];
  for (let i = 0; i < range; i++) {
    const next = [];
    for (const hex of frontier) {
      for (const n of getNeighbors(hex.col, hex.row)) {
        const key = `${n.col},${n.row}`;
        if (!visited.has(key)) {
          visited.add(key);
          results.push(n);
          next.push(n);
        }
      }
    }
    frontier = next;
  }
  return results;
}

// Distance between two hex cells (offset coords)
export function hexDistance(c1, r1, c2, r2) {
  // Convert offset to cube coords
  function toCube(col, row) {
    const x = col - (row - (row & 1)) / 2;
    const z = row;
    const y = -x - z;
    return { x, y, z };
  }
  const a = toCube(c1, r1);
  const b = toCube(c2, r2);
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z));
}

// Map pixel dimensions
export function getMapPixelSize() {
  return {
    width: HEX_W * MAP_COLS + HEX_W / 2 + HEX_SIZE,
    height: HEX_H * 0.75 * MAP_ROWS + HEX_H * 0.25 + HEX_SIZE
  };
}
