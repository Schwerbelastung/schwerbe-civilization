// ============================================================
// SchwerbeCivilization — Procedural Map Generation
// ============================================================

import { MAP_COLS, MAP_ROWS, RESOURCES } from './constants.js';

// Simple noise function (value noise)
function createNoise(seed) {
  const perm = new Array(512);
  let s = seed;
  function rand() {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  }
  for (let i = 0; i < 256; i++) perm[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [perm[i], perm[j]] = [perm[j], perm[i]];
  }
  for (let i = 0; i < 256; i++) perm[i + 256] = perm[i];

  function fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  function lerp(a, b, t) { return a + t * (b - a); }
  function grad(hash, x, y) {
    const h = hash & 3;
    const u = h < 2 ? x : y;
    const v = h < 2 ? y : x;
    return ((h & 1) ? -u : u) + ((h & 2) ? -v : v);
  }

  return function noise2d(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const u = fade(xf);
    const v = fade(yf);
    const aa = perm[perm[X] + Y];
    const ab = perm[perm[X] + Y + 1];
    const ba = perm[perm[X + 1] + Y];
    const bb = perm[perm[X + 1] + Y + 1];
    return lerp(
      lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u),
      lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u),
      v
    );
  };
}

export function generateMap(seed, mapType = 'pangaea') {
  const noise = createNoise(seed);
  const noise2 = createNoise(seed + 1000);
  const tiles = [];

  const centerC = MAP_COLS / 2;
  const centerR = MAP_ROWS / 2;

  for (let r = 0; r < MAP_ROWS; r++) {
    tiles[r] = [];
    for (let c = 0; c < MAP_COLS; c++) {
      let elevation, moisture;

      if (mapType === 'islands') {
        // Islands: high-frequency noise, mostly ocean, no edge bias
        elevation = noise(c * 0.22, r * 0.22) * 0.55
                  + noise(c * 0.45, r * 0.45) * 0.30
                  + noise(c * 0.09, r * 0.09) * 0.15;
        // Slight edge ocean to keep map bounded
        const edgeX = Math.min(c, MAP_COLS - 1 - c) / (MAP_COLS * 0.12);
        const edgeY = Math.min(r, MAP_ROWS - 1 - r) / (MAP_ROWS * 0.12);
        const edgeFactor = Math.min(edgeX, edgeY, 1);
        elevation = elevation - (1 - edgeFactor) * 0.5;

      } else if (mapType === 'donut') {
        // Donut: ring of land around central ocean
        const scale1 = 0.08, scale2 = 0.15, scale3 = 0.04;
        const baseElev = noise(c * scale1, r * scale1) * 0.5
                       + noise(c * scale2, r * scale2) * 0.3
                       + noise(c * scale3, r * scale3) * 0.2;
        // Normalized distance from center (0 = center, 1 = corner)
        const dist = Math.sqrt(((c - centerC) / (MAP_COLS * 0.5)) ** 2
                             + ((r - centerR) / (MAP_ROWS * 0.5)) ** 2);
        // Gaussian ring peaking at distance 0.5 from center
        const ringBias = Math.exp(-((dist - 0.5) ** 2) / (2 * 0.17 ** 2));
        // Force center and edges to ocean; boost the ring
        elevation = baseElev * 0.35 + ringBias * 0.95 - 0.25;

      } else {
        // Pangaea (default): one large continent, edge ocean bias
        const scale1 = 0.08, scale2 = 0.15, scale3 = 0.04;
        elevation = noise(c * scale1, r * scale1) * 0.5
                  + noise(c * scale2, r * scale2) * 0.3
                  + noise(c * scale3, r * scale3) * 0.2;
        const edgeX = Math.min(c, MAP_COLS - 1 - c) / (MAP_COLS * 0.2);
        const edgeY = Math.min(r, MAP_ROWS - 1 - r) / (MAP_ROWS * 0.2);
        const edgeFactor = Math.min(edgeX, edgeY, 1);
        elevation = elevation * edgeFactor - (1 - edgeFactor) * 0.3;
      }

      // Moisture (shared across all types)
      moisture = noise2(c * 0.1, r * 0.1) * 0.6
               + noise2(c * 0.2, r * 0.2) * 0.4;

      // Ocean/coast threshold (islands use higher threshold = more water)
      const oceanThresh = mapType === 'islands' ? 0.05 : -0.15;
      const coastThresh = mapType === 'islands' ? 0.15 : -0.05;

      // Determine terrain
      let terrain;
      if (elevation < oceanThresh) {
        terrain = 'ocean';
      } else if (elevation < coastThresh) {
        terrain = 'coast';
      } else if (elevation > 0.45) {
        terrain = 'mountains';
      } else if (elevation > 0.3) {
        terrain = 'hills';
      } else if (moisture < -0.2) {
        terrain = 'desert';
      } else if (moisture > 0.25 && elevation > 0.05) {
        terrain = 'forest';
      } else if (moisture > 0.0) {
        terrain = 'grassland';
      } else if (r < 3 || r > MAP_ROWS - 4) {
        terrain = 'tundra';
      } else {
        terrain = 'plains';
      }

      tiles[r][c] = {
        terrain,
        resource: null,
        improvement: null,
        col: c,
        row: r,
      };
    }
  }

  // Place resources
  const rng = createNoise(seed + 5000);
  let rngCounter = 0;
  function nextRand() {
    rngCounter++;
    return Math.abs(rng(rngCounter * 7.13, rngCounter * 3.77));
  }

  for (const [resKey, resData] of Object.entries(RESOURCES)) {
    const count = Math.floor(MAP_COLS * MAP_ROWS * 0.012); // ~9 of each
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < 500) {
      attempts++;
      const c = Math.floor(nextRand() * MAP_COLS) % MAP_COLS;
      const r = Math.floor(nextRand() * MAP_ROWS) % MAP_ROWS;
      const tile = tiles[r][c];
      if (tile.resource === null && resData.terrain.includes(tile.terrain)) {
        tile.resource = resKey;
        placed++;
      }
    }
  }

  return tiles;
}

// Flood-fill to find all passable land tiles reachable from (startCol, startRow)
function floodFillLand(tiles, startCol, startRow) {
  const passable = t => t && t.terrain !== 'ocean' && t.terrain !== 'coast' && t.terrain !== 'mountains';
  const visited = new Set();
  const queue = [{ col: startCol, row: startRow }];
  const result = [];

  while (queue.length) {
    const { col, row } = queue.pop();
    const key = `${col},${row}`;
    if (visited.has(key)) continue;
    visited.add(key);
    const tile = tiles[row]?.[col];
    if (!passable(tile)) continue;
    result.push({ col, row });

    // 4-directional neighbours (axial adjacency on the grid is sufficient here)
    for (const [dc, dr] of [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]]) {
      const nc = col + dc, nr = row + dr;
      if (nr >= 0 && nr < MAP_ROWS && nc >= 0 && nc < MAP_COLS && !visited.has(`${nc},${nr}`)) {
        queue.push({ col: nc, row: nr });
      }
    }
  }
  return result;
}

// Find the largest connected landmass on the map
function largestLandmass(tiles) {
  const visited = new Set();
  let best = [];

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const key = `${c},${r}`;
      if (visited.has(key)) continue;
      const t = tiles[r][c];
      if (t.terrain === 'ocean' || t.terrain === 'coast' || t.terrain === 'mountains') {
        visited.add(key);
        continue;
      }
      const mass = floodFillLand(tiles, c, r);
      for (const h of mass) visited.add(`${h.col},${h.row}`);
      if (mass.length > best.length) best = mass;
    }
  }
  return best;
}

// Find good starting positions for players (spread out, all on the largest landmass)
export function findStartPositions(tiles, numPlayers) {
  // Restrict candidates to the largest connected landmass so no player is stranded
  const mainland = largestLandmass(tiles);

  const landTiles = mainland.filter(({ col, row }) => {
    const t = tiles[row][col];
    return (t.terrain === 'grassland' || t.terrain === 'plains') && !t.resource
      && row >= 3 && row < MAP_ROWS - 3 && col >= 3 && col < MAP_COLS - 3;
  });

  // Fallback: if not enough nice tiles, use any mainland tile
  const pool = landTiles.length >= numPlayers ? landTiles : mainland.filter(({ col, row }) =>
    row >= 3 && row < MAP_ROWS - 3 && col >= 3 && col < MAP_COLS - 3
  );

  // Spread players apart using max-min distance
  const positions = [];
  const minDist = Math.floor(Math.max(MAP_COLS, MAP_ROWS) / (numPlayers + 1));

  for (let i = 0; i < numPlayers; i++) {
    let best = null;
    let bestMinDist = -1;

    for (const tile of pool) {
      let closestDist = Infinity;
      for (const pos of positions) {
        const d = Math.abs(tile.col - pos.col) + Math.abs(tile.row - pos.row);
        closestDist = Math.min(closestDist, d);
      }
      if (positions.length === 0) closestDist = minDist;
      if (closestDist > bestMinDist) {
        bestMinDist = closestDist;
        best = tile;
      }
    }
    if (best) positions.push(best);
  }

  return positions;
}
