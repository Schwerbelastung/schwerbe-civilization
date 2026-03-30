# SchwerbeCivilization — Developer Documentation

**Version:** 1.3 (in progress)
**Based on:** v1.2 | **Started:** 2026-03-29
**Stack:** Vanilla JS (ES Modules), HTML5 Canvas, Web Audio API
**Entry point:** `index.html` — must be served from a local HTTP server (ES modules require it)
**Launch:** `cd Civ-Lite-1.2 && python -m http.server 8080` then open `http://localhost:8080`

> **Version history**
> - `Civ-Lite/` — v1.0, original build, no diplomacy
> - `Civ-Lite-1.2/` — v1.2, adds diplomacy, civ selection, save/load, landmass fix
> - `Civ-Lite-1.3/` — v1.3, this folder, new features TBD

---

## What's New in v1.3

### Naval Units
- Fishing Boat (civilian), Galley, Caravel, Frigate — all `isNaval: true`, ocean/coast only
- New `sailing` tech (Ancient, cost 30) unlocks Fishing Boat + Galley
- Fishing Boat harvests water resources; coastal city required to build naval units
- AI updated to respect naval/land movement separation

### Cheats Menu
- Gear button (⚙) in top bar opens a collapsible cheats panel
- 10 cheats: complete production, 10x yields, reveal map, +500 gold, all techs, spawn friendly/enemy tank, max population, kill enemies, instant victory
- All logic in `js/cheats.js`; `initCheats()` called from `ui.js`

### Worker Improvements (Multi-turn)
- Workers build Farm (3t), Mine (3t), Lumber Mill (2t), Road (2t)
- `unit.task = { improvement, turnsLeft }` — auto-decrements each turn
- Roads stored as `tile.road = true` (separate from `tile.improvement`)
- Improvements rendered as colored circle icons on map; in-progress shown as dashed outline

### Version Badge
- `GAME_VERSION = '1.3'` in `constants.js` — shown on splash screen and in-game sidebar

### Resource Visibility Fix
- Resources, roads, and improvements now display on explored tiles (not just currently-visible tiles)
- Condition changed from `fog === FOG_VISIBLE` to `fog !== FOG_UNEXPLORED` in renderer

### Win/Loss Popup
- Victory overlay redesigned as a proper modal dialog box
- Handles both VICTORY (gold) and DEFEAT (red) outcomes with stats summary

### Map Type & Size Selectors
- Start screen has dropdowns for map size (Small/Medium/Large) and map type (Pangaea/Islands/Donut)
- `MAP_COLS`/`MAP_ROWS` are now runtime-settable via `setMapDimensions()` in `constants.js`
- Pangaea = default one-continent; Islands = scattered small landmasses; Donut = ring of land

---

## What's in v1.2 (Session 3) — Save/Load & Landmass Fix

### Save / Load (localStorage)
- Single save slot stored under key `'schwerbe_save'`
- **Save** button in the in-game bottom bar — gives brief "Saved!" feedback
- **Load Saved Game** button on the start screen — only visible when a save exists
- `selectedUnit` / `selectedCity` are nulled before serializing (stale references)
- New exports in `gameState.js`: `saveGame()`, `loadGame()`, `hasSave()`
- `main.js` refactored: `initGameScreen()` and `wireGameButtons()` shared between new-game and load paths

### Landmass Connectivity Fix
- All players now guaranteed to spawn on the same landmass — no more island isolation
- `mapGen.js` gains two helpers: `floodFillLand()` (BFS reachability) and `largestLandmass()` (finds biggest connected land component)
- `findStartPositions()` restricts candidate pool to the largest landmass before spread-apart selection
- Mountains treated as impassable in the flood-fill (matches unit movement rules)
- Fallback: if not enough grassland/plains on mainland, relaxes to any passable mainland tile

### Summary of session 3 changes
| File | Change |
|------|--------|
| `js/gameState.js` | Added `hasSave()`, `saveGame()`, `loadGame()` |
| `js/main.js` | `initGameScreen()`, `wireGameButtons()`, `loadAndStartGame()` added; Save/Load buttons wired |
| `js/mapGen.js` | `floodFillLand()`, `largestLandmass()` added; `findStartPositions()` restricted to largest landmass |
| `index.html` | "LOAD SAVED GAME" button on start screen; "Save" button in bottom bar |

---

## What's New in v1.2 (Session 2) — Civilization Selection

Player can now choose their civilization from the start screen. Each civ has a unique historical leader, per-city yield bonuses/maluses, unit stat modifiers, terrain bonuses, and cost multipliers that are applied throughout gameplay.

### Civ Roster

| Civ | Leader | Trait | Bonus | Malus |
|-----|--------|-------|-------|-------|
| Denmark | Harald Bluetooth | Merchant Kingdom | +3 Gold, +2 Food/city | -1 Prod/city |
| Finland | Mannerheim | Winter Warriors | +2 Prod/forest tile, +3 Def in forest/tundra | -1 Food/city |
| Iceland | Jón Sigurðsson | Northern Scholars | +4 Science/city, Wonders 20% cheaper | -2 Prod/city |
| Norway | Harald Hardrada | Viking Raiders | +1 Move all units, +2 Gold/coast tile | -1 Science/city |
| Sweden | Gustav Vasa | Cultural Beacon | +3 Culture/city, +2 Wonder culture bonus | -1 Prod/city |
| USA | George Washington | Industrial Giant | +3 Prod/city, Units 20% cheaper | -2 Culture/city |
| Germany | Otto von Bismarck | Iron Discipline | +2 Unit Attack, +2 Prod/city | -1 Gold/city |
| France | Napoleon Bonaparte | Grande Culture | +4 Culture/city, +2 Wonder culture bonus | -2 Unit Attack |

### Bonus Object Fields (on each CIV_NAMES entry)
```
food/prod/gold/science/culture  — flat per-city per-turn modifiers
unitAttack/unitDefense          — flat modifier to all unit combat stats
unitMoves                       — extra moves on spawn (stored in unit.maxMoves)
wonderCostMult                  — multiplier on wonder prod cost (0.8 = 20% cheaper)
unitCostMult                    — multiplier on unit prod cost
coastGold                       — extra gold per worked coast tile
forestProd                      — extra production per worked forest tile
forestDefBonus                  — flat defense added when defending in forest/tundra
wonderCultureBonus              — extra culture added per wonder output
```

### Summary of session 2 changes
| File | Change |
|------|--------|
| `js/constants.js` | `CIV_NAMES` replaced: 8 new civs with full bonus objects, `key`, `leader`, `bonusLabel`, `bonusDesc`, `malusDesc` |
| `js/gameState.js` | `createGame()` accepts `playerCivKey`; players get `civKey`; `getCivBonusForPlayer()` added; `getCityYields()` applies all civ bonuses; `spawnUnit()` applies `unitMoves`; `combat()` applies `unitAttack/unitDefense/forestDefBonus`; `processProduction()` applies `wonderCostMult/unitCostMult`; AI unit reset fixed to `unit.maxMoves` |
| `js/main.js` | Reads `civPicker` value; calls `createGame(..., playerCivKey)`; live civ preview on start screen |
| `js/ui.js` | `CIV_NAMES` imported; `renderCivCard()` added and called from `initUI()`; unit moves display fixed to `unit.maxMoves` |
| `index.html` | `<select id="civPicker">` and `<div id="civPreview">` on start screen; `<div id="civCard">` in sidebar |
| `css/style.css` | `.civ-preview`, `.civ-card`, `.civ-card-*` styles added |

---

## What's New in v1.2 (Session 1) — Diplomacy

Full diplomacy system added across `gameState.js`, `ai.js`, `sound.js`, `ui.js`, `index.html`, and `css/style.css`. The original files in `Civ-Lite/` are untouched.

### Summary of session 1 changes
| File | Change |
|------|--------|
| `js/gameState.js` | Diplomacy state matrix, 12 new exported functions, `processDiplomacyTick()`, alliance guard in `moveUnit`, `pendingProposals` queue on game state |
| `js/ai.js` | `aiDiplomacy()` phase added to `runAI()`; military units now only target civs in `'war'` state |
| `js/sound.js` | 4 new sounds: `playDeclareWar`, `playPeace`, `playAlliance`, `playDiplomacyOpen` |
| `js/ui.js` | `renderDiplomacyPanel()`, `showNextProposal()` modal, diplomacy button wiring, `showDiplomacy` state variable, `setRelation` added to static imports |
| `index.html` | `#diplomacyPanel`, `#proposalModal`, `btnDiplomacy` button, v1.2 hint text |
| `css/style.css` | ~200 lines of diplomacy/modal CSS |

---

## Project Overview

SchwerbeCivilization is a browser-based Civilization-lite strategy game with a retro Civ 2 aesthetic. It features a hex grid map, fog of war, resource gathering, city building, a full tech tree, wonders, unit combat, AI opponents, diplomacy, and three victory conditions (Domination, Science, Culture).

The game is entirely client-side, zero dependencies, no build step. All audio is procedurally generated via Web Audio API.

---

## File Structure

```
Civ-Lite/
├── index.html              Main HTML: start screen + game layout
├── css/
│   └── style.css           All styling: retro Civ 2 earth-tone theme
└── js/
    ├── main.js             Entry point, game loop, screen transitions
    ├── constants.js        All static game data (techs, units, buildings, wonders, terrain)
    ├── hex.js              Hex grid math utilities (odd-r offset coordinates)
    ├── mapGen.js           Procedural map generation (Perlin noise)
    ├── gameState.js        Core game state, combat, fog of war, victory logic
    ├── ai.js               AI opponent decision-making
    ├── renderer.js         Canvas rendering (terrain, units, cities, minimap)
    ├── ui.js               UI panels (city, tech tree, log), input handling
    └── sound.js            Web Audio sound effects + ambient music
```

---

## Architecture & Data Flow

### Module Dependency Graph

```
main.js
  ├── gameState.js  ← constants.js, hex.js, mapGen.js, sound.js
  ├── renderer.js   ← constants.js, hex.js, gameState.js
  ├── ui.js         ← constants.js, hex.js, gameState.js, ai.js, renderer.js, sound.js
  └── sound.js      (no imports)
```

All modules use ES module `import`/`export`. No circular dependencies except `renderer.js` which imports `getNeighbors` from `hex.js` (same file as other hex imports — not circular).

### Game Loop

```
requestAnimationFrame → render() (in renderer.js)
```

The render loop is purely visual. Game state only changes on user input (click, key) or End Turn. No simulation happens mid-frame.

### Turn Structure

1. **Human acts** — moves units, manages cities, researches tech
2. **User clicks End Turn** (`ui.js:doEndTurn`)
   - Calls `runAI(i)` for each AI player — sets unit movement, chooses build queues, picks research
   - Calls `endTurn()` in `gameState.js`:
     - `processPlayerTurn(0)` — processes human economy (gold, culture, research progress, production)
     - `processPlayerTurn(i)` for each AI — processes AI economy
     - Increments `turn`
     - Resets human unit moves
     - Runs `checkVictory()`
3. UI updates, notifications shown, next movable unit auto-selected

---

## `constants.js` — Game Data Reference

### Terrain Types
9 terrain types, each with `{ name, color, food, prod, gold, moveCost, passable }`:

| Key | Name | Food | Prod | Gold | Move | Passable |
|-----|------|------|------|------|------|----------|
| ocean | Ocean | 0 | 0 | 0 | 99 | false |
| coast | Coast | 1 | 0 | 1 | 99 | false |
| desert | Desert | 0 | 0 | 0 | 1 | true |
| plains | Plains | 1 | 1 | 0 | 1 | true |
| grassland | Grassland | 2 | 0 | 0 | 1 | true |
| forest | Forest | 1 | 2 | 0 | 2 | true |
| hills | Hills | 0 | 2 | 0 | 2 | true |
| mountains | Mountains | 0 | 1 | 1 | 99 | false |
| tundra | Tundra | 1 | 0 | 0 | 1 | true |

### Resources (7 total)
`{ name, symbol, color, bonus: {food, prod, gold}, terrain[], techRequired }`

| Key | Tech Required | Bonus |
|-----|--------------|-------|
| horses | animalHusbandry | +1F +1P |
| iron | ironWorking | +2P |
| gems | none | +3G |
| spices | none | +1F +2G |
| silk | none | +3G |
| wheat | none | +3F |
| stone | none | +3P |

Resources only yield bonuses if the player has the required tech. Rendered as colored dots on visible tiles.

### Tech Tree (22 techs, 6 eras)

**Ancient:** agriculture, mining, pottery, animalHusbandry, archery, writing
**Classical:** bronzeWorking, mathematics, construction, currency
**Medieval:** ironWorking, education, theology, chivalry, machinery
**Renaissance:** gunpowder, printingPress, astronomy, banking, navigation
**Industrial:** economics, scientificTheory, steamPower, industrialization
**Modern:** electricity, radio, flight, rocketry, nuclearFission, spaceTravel

Each tech has: `{ name, era, cost (science points), prereqs[], unlocks: {buildings[], units[], wonders[]} }`

### Units (15 total)
`{ name, cost (production), attack, defense, moves, techRequired, type ('military'|'civilian'), symbol }`

| Unit | Atk | Def | Moves | Tech |
|------|-----|-----|-------|------|
| Settler | 0 | 0 | 2 | none |
| Worker | 0 | 0 | 2 | none |
| Scout | 2 | 1 | 3 | animalHusbandry |
| Warrior | 4 | 3 | 2 | none |
| Archer | 5 | 2 | 2 | archery |
| Spearman | 5 | 5 | 2 | bronzeWorking |
| Catapult | 8 | 2 | 1 | mathematics |
| Swordsman | 8 | 5 | 2 | ironWorking |
| Knight | 10 | 5 | 3 | chivalry |
| Crossbowman | 9 | 4 | 2 | machinery |
| Musketman | 12 | 8 | 2 | gunpowder |
| Cannon | 14 | 4 | 1 | gunpowder |
| Infantry | 16 | 12 | 2 | industrialization |
| Fighter | 18 | 10 | 4 | flight |
| Tank | 22 | 14 | 3 | rocketry |

### Buildings (23 total)
Each: `{ name, cost, maintenance (gold/turn), effects: {food|prod|gold|science|culture|defense|xp}, techRequired }`

Key buildings and their effects:
- **granary** (40p): +2 food
- **library** (60p): +3 science
- **barracks** (50p): +15 XP to new units
- **marketplace** (60p): +3 gold
- **temple** (50p): +2 culture
- **walls** (50p): +5 defense
- **university** (100p): +5 science
- **factory** (150p): +5 production
- **nuclearPlant** (200p): +8 production

### Wonders (15 total)
`{ name, cost, era, techRequired, effects, description }`

| Wonder | Era | Tech | Effect |
|--------|-----|------|--------|
| Pyramids | Ancient | mining | +3P +2C; free Worker |
| Great Library | Ancient | writing | +5 sci +2C; free tech |
| Hanging Gardens | Ancient | agriculture | +5F +1C |
| Colosseum | Classical | bronzeWorking | +4C |
| Great Wall | Classical | construction | +10 defense all cities |
| Oxford University | Medieval | education | +8 sci +3C; free tech |
| Sistine Chapel | Medieval | theology | +8C |
| Shakespeare's Theatre | Renaissance | printingPress | +10C |
| Copernicus' Observatory | Renaissance | astronomy | +8 sci +2C |
| Magellan's Expedition | Renaissance | navigation | +5G +3C |
| Darwin's Voyage | Industrial | scientificTheory | +10 sci +3C; 2 free techs |
| Big Ben | Industrial | industrialization | +8G +3C |
| United Nations | Modern | radio | +10C +5G |
| Apollo Program | Modern | rocketry | enables science victory |
| Manhattan Project | Modern | nuclearFission | +8P +5 sci |

Each wonder can only be built by one civilization. If snipe-raced and lost, the city gets its queue refunded.

---

## `hex.js` — Hex Grid System

Uses **odd-r offset coordinates** (flat-top hexes, odd rows shifted right).

### Key Functions

```js
hexToPixel(col, row) → { x, y }
// Converts grid coordinates to pixel center

pixelToHex(px, py) → { col, row } | null
// Converts pixel position to nearest hex; returns null if too far from any hex

hexCorners(cx, cy) → [{x,y}, ...]
// Returns 6 corner points for drawing a hex at center (cx, cy)

getNeighbors(col, row) → [{col, row}, ...]
// Returns up to 6 valid neighbors (bounded by MAP_COLS/MAP_ROWS)

hexesInRange(col, row, range) → [{col, row}, ...]
// BFS: all hexes within range steps (inclusive of center)

hexDistance(c1, r1, c2, r2) → number
// Converts to cube coordinates for accurate distance
```

### Constants
- `HEX_SIZE = 28` — circumradius in pixels
- `MAP_COLS = 30`, `MAP_ROWS = 25` — medium-size map

---

## `mapGen.js` — Procedural Map Generation

### Algorithm
1. **Multi-octave value noise** — 3 octaves (scales 0.04, 0.08, 0.15) for elevation; separate noise for moisture
2. **Edge bias** — ocean forced near map edges using a linear falloff function
3. **Terrain assignment** by elevation + moisture thresholds
4. **Resource placement** — ~1.2% density per resource type, placed on matching terrain, randomized with seeded noise

### `generateMap(seed)` → `tiles[][]`
Each tile: `{ terrain, resource, improvement, col, row }`

### `findStartPositions(tiles, numPlayers)` → `[{col, row}, ...]`
- Scans only interior land tiles (avoids 3-tile border)
- Iteratively picks positions maximizing minimum distance from already-chosen positions
- Guarantees players start on grassland or plains

---

## `gameState.js` — Core Game Logic

### State Shape
```js
gameState = {
  tiles: Tile[][],           // MAP_ROWS × MAP_COLS
  players: Player[],
  currentPlayer: 0,          // always human's turn (0)
  turn: number,
  selectedUnit: Unit | null,
  selectedCity: City | null,
  gameOver: boolean,
  winner: number | null,
  victoryType: string | null,
  notifications: string[],   // queued for human player display
  wondersBuiltGlobal: {},    // { wonderKey: playerId } — prevents double-build
  log: LogEntry[],
}
```

### Player Shape
```js
{
  id, name, civName, color, darkColor,
  isHuman: bool,
  cities: City[],
  units: Unit[],
  techs: string[],            // array of tech keys
  currentResearch: string | null,
  researchProgress: number,
  gold, goldPerTurn,
  science, sciencePerTurn,
  culture, culturePerTurn, totalCulture,
  fog: number[][],            // FOG_UNEXPLORED=0, FOG_EXPLORED=1, FOG_VISIBLE=2
  alive: bool,
  capitalCol, capitalRow,
  wondersBuilt: string[],
  hasApollo: bool,
}
```

### City Shape
```js
{
  id, name, col, row, playerId, isCapital,
  population: number,
  food: number,               // current food stockpile
  foodToGrow: number,         // threshold for next population growth
  production: number,
  buildings: string[],        // array of building keys
  buildQueue: { type, key, progress } | null,
  defense: number,            // base 5; walls +5
  territory: [{col, row}],    // worked tiles
}
```

### Unit Shape
```js
{
  id, type, playerId, col, row,
  hp: 0–100,
  maxHp: 100,
  movesLeft: number,
  maxMoves: number,
  fortified: bool,
}
```

### Key Functions

**`createGame(numPlayers, playerName, seed)`**
Initializes full game state. Generates map, finds start positions, creates players, founds initial capital cities, spawns starting units (2 warriors), updates fog.

**`getCityYields(city)` → `{food, prod, gold, science, culture}`**
Sums: base values (2F/1P) + territory tiles + unlocked resource bonuses + building effects + wonder effects + population science bonus. This is the single source of truth for city output.

**`moveUnit(unit, targetCol, targetRow)`**
Checks passability, move cost, adjacency (distance must be exactly 1). Handles: friendly block (fail), enemy unit (combat), enemy city (capture attempt), empty tile (move).

**`combat(attacker, defender)` (private)**
Simultaneous damage model: both attacker and defender take damage proportional to opponent's power / total power × 50 + 10 random. Terrain bonus: forest/hills give 1.3× to defender. Fortify: 1.5×. Both can die simultaneously.

**`captureCity(unit, city)` (private)**
Unit attacks city defense. Unit takes damage. If unit survives and attack > defense: transfers city to attacker's player array, resets defense to 3. Checks if captured player is eliminated (no cities left).

**`updateFog(playerId)`**
1. Dims all VISIBLE tiles to EXPLORED
2. Reveals HEX_RANGE=2 around all units (civilian: range 1)
3. Reveals range 2 around all owned cities

**`endTurn()`**
Processes human turn, then all AI turns (economy only — AI movement was already run in `ui.js:doEndTurn`). Resets human unit moves. Increments turn counter. Checks victory.

**`checkVictory()` (private)**
- **Domination:** Only one player has cities remaining, OR all other players' capitals are captured
- **Science:** Player has researched `spaceTravel` AND `player.hasApollo === true` (set by building Apollo Program wonder)
- **Culture:** `player.totalCulture >= CULTURE_VICTORY_THRESHOLD` (500)

### City Yields Formula
```
food = 2 (base) + sum(territory tile food) + resource food bonuses + building bonuses
prod = 1 (base) + sum(territory tile prod) + resource prod bonuses + building bonuses
gold = sum(territory tile gold) + resource gold bonuses + building bonuses - maintenance costs
science = building bonuses + wonder bonuses + population (1 per citizen)
culture = 1 (base) + building bonuses + wonder bonuses
```

### Population Growth
```
city.food += yields.food - (population × 2)   // net food per turn
// Grows when food >= foodToGrow
// foodToGrow multiplies by 1.3 each time
// Starves (loses pop) if food goes negative
```

---

## `ai.js` — AI Logic

Four phases per AI turn, called from `ui.js:doEndTurn` before `endTurn()`:

### `aiDiplomacy(player)` *(v1.2)*
Runs first. Iterates all living opponents:

| Condition | Action |
|-----------|--------|
| At war, own strength < 45% theirs, rand < 20% | Offer peace (queue proposal if target is human; call `makePeace` if AI-to-AI) |
| At peace, goodwill < 12, strength > 70% theirs, rand < 12% | Declare war |
| At peace, goodwill ≥ 68, target is human, rand < 7% | Queue alliance proposal |
| At peace, goodwill ≥ 72, target is AI, rand < 7% | Form alliance directly |
| Allied, goodwill < 20 or ally is 3.5× stronger | Break alliance (revert to peace) |

### `aiResearch(player)`
If no current research: picks from available techs (prereqs met, not yet researched). Sorts by: `-cost + (units_unlocked × 20) + (buildings_unlocked × 10)`. Prefers cheap techs that unlock units.

### `aiProduction(player)`
For each city with empty queue, priority order:
1. Military: if `militaryUnits < 2 + cityCount` → build strongest unlocked military unit
2. Worker: if no worker exists and civilians < 2 → build worker
3. Settler: if < 3 cities and no existing settler → build settler
4. Buildings: sorted by `prod×3 + science×2 + gold` score
5. Wonders: first available
6. Fallback: military unit

### `aiMoveUnits(player)`
Per unit (copies array to handle mid-loop deaths):
- **Settler:** Try to found city if current tile is good land and >3 tiles from any city; else `moveTowardGoodLand`
- **Worker:** Just fortify (simple behavior)
- **Military:** *(v1.2)* Only targets civs in `'war'` state — ignores peaceful and allied civs entirely. Finds nearest visible enemy unit/city within range 8 → `moveToward`. Otherwise `moveTowardUnexplored`.

`moveToward(unit, targetCol, targetRow)`: BFS-like greedy — pick neighbor that minimizes hex distance to target, skipping impassable, friendly-occupied, and *(v1.2)* allied-occupied tiles.

---

## Diplomacy System *(v1.2)*

### Overview

Every pair of players has a shared `diplomacy[a][b]` entry (mirrored at `[b][a]`) containing:
```js
{ relation: 'peace' | 'war' | 'alliance', goodwill: 0–100 }
```

The matrix is initialised in `buildDiplomacyMatrix(n)` with all pairs starting at `{ relation: 'peace', goodwill: 50 }`. It lives on `gameState.diplomacy`.

### Relation States

| State | Meaning |
|-------|---------|
| `peace` | No active conflict. Player can still walk into their territory; doing so auto-declares war. |
| `war` | Active hostility. AI military units seek out this civ's units and cities. Combat / city capture are allowed. |
| `alliance` | Mutual non-aggression. `moveUnit` blocks movement into allied tiles. AI never targets allied civs. |

### Goodwill (0–100) — Labels

| Range | Label |
|-------|-------|
| 80–100 | Cordial |
| 60–79  | Friendly |
| 40–59  | Neutral |
| 20–39  | Unfriendly |
| 0–19   | Hostile |

### Exported Functions (`gameState.js`)

```js
getDiplomacy(a, b)                      // → { relation, goodwill }
setRelation(a, b, relation)             // Sets both [a][b] and [b][a]
changeGoodwill(a, b, delta)             // Clamps 0–100, mirrors both sides
declareWar(attackerId, targetId)        // → sets 'war', −30 goodwill, notifies both
makePeace(a, b)                         // → sets 'peace', goodwill resets to 35, notifies
formAlliance(a, b)                      // → sets 'alliance', goodwill to 80, notifies
giftGold(fromId, toId, amount=50)       // Deducts from sender, +15 goodwill
demandTribute(demanderId, targetId, amount=50)
  // Compares getCivStrength; complies if target < 71% demander. −20 gw on success, −25 gw on refusal
getCivStrength(playerId)                // cities×10 + units×5 + techs×2 + floor(gold/20)
queueProposal(fromId, toId, type)       // Pushes { fromId, toId, type } to pendingProposals[]
popNextProposal()                       // Shifts and returns the oldest pending proposal
goodwillLabel(g)                        // → 'Hostile' | 'Unfriendly' | 'Neutral' | 'Friendly' | 'Cordial'
```

### Auto-War on Attack (`moveUnit`)
If the player moves a unit onto a tile containing an enemy unit or city while `relation === 'peace'`, `declareWar()` is called automatically before the combat/capture attempt. This prevents silent backstabs from the player side and mirrors real Civ etiquette.

### Per-Turn Decay (`processDiplomacyTick`)
Called once per `endTurn()` after all player turns are processed:
- **At peace, goodwill < 50:** +1 goodwill per turn (slow recovery toward neutral)
- **At peace:** −1 to −3 goodwill if units are within 4 tiles of enemy cities (proximity tension, capped at 3/turn)
- **Allied:** +1 goodwill per turn up to 90

### Pending Proposals Queue
AI civs call `queueProposal(fromId, 0, 'peace'|'alliance')` to request human response. After `endTurn()`, `ui.js:doEndTurn` calls `showNextProposal()` which pops one proposal and displays the modal. Proposals from dead civs are skipped. Multiple proposals queue up and are shown one per turn.

### Player-Facing UI (`ui.js`)

**Diplomacy Panel** (`#diplomacyPanel`, toggled by ⚔ Diplomacy button):
- One `diplo-row` per living AI civ
- Shows: civ name + leader + relation badge + goodwill bar + strength stats
- Action buttons rendered conditionally:

| Relation | Available Actions |
|----------|------------------|
| War | Offer Peace |
| Peace | Declare War, Propose Alliance (if goodwill ≥ 55), Gift 50 Gold, Demand Tribute (if strength ≥ 1.2×) |
| Alliance | Break Alliance, Gift 50 Gold |

Alliance proposal acceptance threshold: goodwill ≥ 60 → accepted; below → declined with −5 goodwill.

**Incoming Proposal Modal** (`#proposalModal`):
- Full-screen dim overlay, centered dialog
- Colored top bar = proposing civ's color
- Accept → calls `makePeace` or `formAlliance`; Reject → −10 goodwill + notification
- Calls `showNextProposal()` recursively to drain the queue

### Sound Cues (v1.2, `sound.js`)

| Function | Trigger | Description |
|----------|---------|-------------|
| `playDeclareWar()` | War declared | 3-note descending sawtooth + noise |
| `playPeace()` | Peace made / offered | 4-note ascending sine resolution |
| `playAlliance()` | Alliance formed | 6-note warm fanfare + triangle harmony |
| `playDiplomacyOpen()` | Panel opened | Quick 2-tone sine blip |

---

## `renderer.js` — Canvas Rendering

### Camera System
- `cameraX, cameraY` — world-space top-left corner of viewport
- `scale` — zoom level (0.3 to 2.5, default 1.0)
- `ctx.save() → ctx.scale(scale,scale) → ctx.translate(-cameraX,-cameraY)` per frame

### Render Order (painter's algorithm)
1. Background fill (`#0a0a12`)
2. Terrain hexes (for visible range only — culled by viewport)
3. Territory border overlays (semi-transparent player color fill)
4. Cities (for all explored+)
5. Units (for visible only — fog reveals enemies)
6. Selection highlight (white outline on selected unit)
7. Movement range highlights (green = can move, red = enemy)
8. Hover highlight
9. Minimap (drawn to separate canvas inside `#minimap` div)

### Terrain Details (per-hex pixel art)
- **Forest:** 3 green triangles
- **Hills:** 2 overlapping arc shapes
- **Mountains:** Triangle with white snow cap
- **Desert:** Sand dune arc
- **Coast/Ocean:** Wavy line
- **Tundra:** Scattered dots

### City Rendering
Pixel-art building silhouette (3 rectangular towers with roofs), capital star (★) above, white name label with dark background, population badge (colored circle top-right), build progress bar below.

### Unit Rendering
Colored circle with unit symbol (2-char code), green dot if has moves left, HP bar below if damaged, blue ring if fortified.

### Minimap
Created dynamically as a `<canvas>` child of `#minimap` div. Draws 1-pixel-per-tile terrain grid, city dots, viewport rectangle. Respects fog (50% alpha for explored tiles, nothing for unexplored).

---

## `ui.js` — User Interface

### Input Handling

**Mouse click (left):**
1. If selected unit has moves: try `moveUnit(unit, hex)` → if success, update fog, check if unit exhausted
2. Else if own unit at hex: select it
3. Else if own city at hex: open city panel
4. Else: deselect

**Mouse drag (right-click / middle-click):** Pan camera by delta pixels / scale

**Scroll wheel:** `zoomCamera(±0.1)`

**Keyboard shortcuts:**
| Key | Action |
|-----|--------|
| Enter | End Turn |
| Tab | Select next unit with moves |
| F | Fortify selected unit |
| B | Found city (Settler) |
| I | Improve tile (Worker) |
| WASD / Arrows | Scroll camera by 30px |
| Escape | Deselect / close panels |

### Panels

**City Panel** (`#cityPanel`, right side of canvas):
- Shows city yields, population, food progress, buildings list, current build queue with % and ETA
- Build options: units, buildings, wonders — each with production cost and estimated turns
- Closes on X button or clicking a different city

**Tech Tree Panel** (`#techPanel`, centered):
- Grouped by era with color-coded headers
- Each tech button shows: researched (green, disabled), available (clickable, yellow border), current research (blue border), unavailable (dimmed)
- Click available tech → `startResearch(0, key)` → updates top bar

**Event Log** (`#logPanel`, bottom-right):
- Shows last 30 entries for player 0, newest first
- Each entry: `[Turn N] message`

**Notifications** (`#notifications`, top-center):
- Auto-dismisses after 4 seconds
- Stack of toast messages from `gameState.notifications`

**Victory Overlay** (`#victoryOverlay`, full-screen):
- Gold "VICTORY!" or red "DEFEAT"
- Shows winner's stats, turn count, victory type
- New Game button → returns to start screen

### Top Bar
Displays: Turn counter | Gold (+rate) | Science rate | Culture (total + rate) | Current research (% complete) — updates after each End Turn.

---

## `sound.js` — Audio System

All sounds are generated procedurally via Web Audio API. No audio files required.

### Architecture
- `audioCtx` — AudioContext singleton
- `masterGain` (0.4) → speakers
  - `musicGain` (0.25) → ambient music
  - `sfxGain` (0.5) → sound effects

`initAudio()` called on first user interaction (required by browser autoplay policy).

### Sound Effects

| Function | Trigger | Description |
|----------|---------|-------------|
| `playSelect()` | Unit/city selected | Single 600Hz square tone |
| `playMove()` | Unit moved | Two-tone blip (400→500Hz) |
| `playAttack()` | Combat | Noise burst + falling sawtooth |
| `playBuild()` | Building/unit completed | Rising 3-tone triangle |
| `playResearch()` | Tech discovered | Rising 3-sine arpegio |
| `playWonder()` | Wonder built | 5-tone ascending scale |
| `playFoundCity()` | City founded | 4-tone ascending fanfare |
| `playEndTurn()` | Turn ended | 2-tone descending sine |
| `playVictory()` | Player wins | 6-note major scale arpeggio |
| `playDefeat()` | Player loses | 5-note descending sawtooth |
| `playError()` | Invalid action | 2-tone descending buzz |
| `playNewEra()` | (reserved) | 6-note rising fanfare |
| `playUnitDeath()` | Unit destroyed | Noise + falling sawtooth |
| `playClick()` | UI button | Single 800Hz blip |
| `playTitleFanfare()` | Start screen click | 8-note signature fanfare |

### Ambient Music
`startMusic()` / `stopMusic()` — sets an interval (2000ms) that plays random notes from a pentatonic scale `[262, 294, 330, 392, 440, 524, 588, 660]` Hz using sine + triangle oscillators. Occasionally adds harmony at a lower octave. Very quiet (gain 0.06).

`toggleMusic()` / `toggleSfx()` — zero the respective gain nodes; return new state.

---

## `css/style.css` — Styling

### Theme
Retro Civ 2: earth tones (ochre, brown, dark olive), dark backgrounds, `'Press Start 2P'` pixel font (Google Fonts) for titles/buttons, `Courier New` for UI text.

### Layout
```
body (100vh, overflow hidden)
├── #startScreen (flex column, centered, gradient bg)
└── #gameScreen (flex column)
    ├── #topBar (40px, flex row)
    ├── #mainArea (flex row, flex:1)
    │   ├── #canvasContainer (flex:1, relative)
    │   │   ├── #gameCanvas (fills container)
    │   │   ├── #notifications (fixed, top-center)
    │   │   ├── #cityPanel (absolute, right:230px, top:50px)
    │   │   ├── #techPanel (absolute, centered)
    │   │   └── #logPanel (absolute, right:230px, bottom:50px)
    │   └── #sidebar (220px fixed width)
    │       ├── unit info
    │       ├── tile info
    │       └── #minimap (120px canvas)
    └── #bottomBar (44px, flex row)
```

### Color Variables (used inline, not CSS vars)
- Text: `#d0c8b0`
- Border: `#4a3a20` (standard), `#6a5a30` (highlight)
- Gold text: `#ffd700`
- Science text: `#60b0ff`
- Culture text: `#d070ff`
- Backgrounds: `#0a0a12` (darkest), `#1a1810` (panel), `#2a2818` (hover)

---

## Victory Conditions Detail

### Domination
- **Trigger:** `checkVictory()` detects only 1 player with remaining cities, OR all other players' `isCapital` cities have been captured
- **How:** Capture capital cities. Capturing any city that was the last city of a civ eliminates them.
- **Note:** Civs are eliminated when `player.cities.length === 0` after a capture event

### Science
- **Trigger:** Player has both `'spaceTravel'` in `player.techs` AND `player.hasApollo === true`
- **How:** Research the full tech tree to `spaceTravel` (requires `rocketry + nuclearFission`) AND build the Apollo Program wonder
- **Apollo** sets `player.hasApollo = true` in `completeBuild()`

### Culture
- **Trigger:** `player.totalCulture >= CULTURE_VICTORY_THRESHOLD` (500)
- **How:** Accumulate culture via buildings (Temple +2, Cathedral +4, Broadcast Tower +5), wonders (Sistine +8, Shakespeare +10, etc.)
- **Note:** `totalCulture` is the all-time accumulation, not a one-time check — it grows each turn

---

## Known Limitations & Future Work

### Current Limitations
1. **No water movement** — naval units not implemented; coast/ocean are impassable
2. **Workers are passive** — `aiMoveWorker` just fortifies; worker improvements have no yield bonus beyond a visual marker
3. **No city happiness/health** — population can grow unchecked
4. **Combat is single-step** — no multi-turn sieges; city is captured/defended in one action
5. **No unit experience** — barracks XP bonus defined but not applied to combat
6. **No religion or espionage** — these Civ systems are absent
7. **AI doesn't use settlers efficiently** — settler logic is basic
8. **Minimap is not clickable** — can't click minimap to navigate
9. **Diplomacy: no resource trade** — civs can gift gold and demand tribute, but no per-turn luxury/strategic resource deals
10. **Diplomacy: no joint war** — alliances don't trigger co-war declarations against a third party
11. **Diplomacy: proposals are one-per-turn** — the proposal queue shows one modal per turn; if many arrive at once, they're deferred to subsequent turns

### Suggested Next Improvements
- **Naval units** — trireme/galleon/battleship; make coast passable for them
- **Resource trade** — per-turn deals (e.g. "I give you iron for 5 gold/turn for 10 turns")
- **Joint war** — declaring war invites allied civs to join
- **Tile improvements** — farms (+food on grassland), roads (reduce move cost)
- **Unit experience** — track kills, promote units with combat bonuses
- **Happiness system** — luxury resources reduce unhappiness; overcrowded cities rebel
- **Religion** — founding religions, spreading for culture/happiness bonuses
- **Animated combat** — brief flash/shake effect on attacked unit
- **Sound variety** — more musical phrases; era-specific themes
- **Save/Load** — `JSON.stringify(gameState)` to localStorage
- **Multiplayer** — WebSocket-based hot-seat or async
- **Touch support** — pinch-to-zoom, tap to select, drag to pan

---

## Running the Game

Because the game uses ES modules (`type="module"` in script tag), browsers block `file://` access. Serve with any local HTTP server:

```bash
# Python (v1.2)
cd Civ-Lite-1.2
python -m http.server 8080
# then open http://localhost:8080

# Node (npx)
npx serve Civ-Lite-1.2

# VSCode Live Server extension
# Right-click index.html → "Open with Live Server"
```

---

## Civs Available (CIV_NAMES array)

| Index | Civ | Color | Leader |
|-------|-----|-------|--------|
| 0 | (Player's Empire) | customizable | (player name) |
| 1 | Romans | `#cc3333` | Caesar |
| 2 | Greeks | `#3366cc` | Alexander |
| 3 | Egyptians | `#ccaa33` | Cleopatra |
| 4 | Chinese | `#cc6633` | Qin Shi Huang |
| 5 | Persians | `#9933cc` | Cyrus |
| 6 | Aztecs | `#33cc66` | Montezuma |
| 7 | Vikings | `#6699cc` | Ragnar |
| 8 | Mongols | `#cc9933` | Genghis Khan |

Up to 6 players supported (player + up to 5 AI from this list).

---

*End of DEVLOG.md*
