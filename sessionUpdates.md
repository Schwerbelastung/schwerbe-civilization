# SchwerbeCivilization v1.3 — Session Updates

This file tracks every change made during the v1.3 session so future sessions can resume seamlessly.

**Base:** Copied from `Civ-Lite-1.2/` — all v1.2 features intact (diplomacy, civ selection, save/load, landmass fix).

---

## Session: Worker Improvements

### Goal
Workers can build meaningful tile improvements that boost city yields. Improvements take multiple turns to build and are rendered visually on the map.

### Improvement Types
| Improvement | Terrain | Bonus | Turns |
|-------------|---------|-------|-------|
| Farm | grassland, plains, tundra | +2 Food | 3 |
| Mine | hills, mountains, desert | +2 Production | 3 |
| Lumber Mill | forest | +1 Production | 2 |
| Road | any passable land | move cost → 1 | 2 |

### Multi-turn task system
- Pressing **I** sets `unit.task = { improvement: type, turnsLeft: N }` on the worker
- Each `processPlayerTurn`, living workers with a task auto-decrement `turnsLeft` and spend all moves
- On completion, `tile.improvement` is set and task is cleared
- Moving the worker cancels the task
- Cannot start on a tile that already has an improvement or has a pending one

### Yield application
- `getCityYields()` checks `tile.improvement` for each territory tile and adds bonuses

### Renderer
- In-progress improvements shown as a pulsing outline marker (different color per type)
- Completed improvements shown as distinct colored icons: Farm=green, Mine=gray, Lumber Mill=brown, Road=tan strip

### UI changes
- "Improve (I)" button shows what improvement would be built (e.g. "Build Farm (I)")
- Button disabled/hidden if tile has no valid improvement or already improved
- Sidebar shows worker task status and turns remaining when a worker is selected

### Files changed
| File | Change |
|------|--------|
| `js/gameState.js` | `workerBuildImprovement()` replaced with task-setting logic; `processPlayerTurn()` auto-works worker tasks; `getCityYields()` applies improvement bonuses; `moveUnit()` clears worker task on move |
| `js/renderer.js` | `drawHex()` renders distinct improvement icons; pending improvements shown differently |
| `js/ui.js` | Improve button label dynamic; sidebar shows task progress |

---

## Session: Cheats Menu

### Goal
Add a collapsible cheats panel accessible from a small button in the top-right corner of the game screen.

### Cheats included
| Cheat | Effect |
|-------|--------|
| Complete All Production | Sets all player city build queues to `progress = cost` and triggers `completeBuild` next tick — implemented by setting `progress` to a very large number |
| 10x Yields (toggle) | Multiplies gold, science, and culture per turn by 10 for the player; toggleable on/off |
| Reveal Map | Sets all fog tiles to `FOG_VISIBLE` for the player (persists as explored) |
| Add 500 Gold | Adds 500 gold directly to the player |
| Research All Techs | Grants every tech to the player instantly |
| Spawn Friendly Unit | Spawns a Tank near the player's capital |
| Spawn Enemy Unit | Spawns a Tank near a random enemy capital (or first enemy city) |
| Max Population | Sets all player cities to population 10 |
| Win Game | Triggers domination victory for the player immediately |

### Implementation
- Cheat panel is a `<div id="cheatPanel">` in the HTML, toggled by a `<button id="btnCheat">` in the top-right corner
- All cheat logic lives in a new `js/cheats.js` module, imported in `ui.js`
- `js/cheats.js` imports from `gameState.js` and calls exported functions; no new gameState exports needed
- The 10x toggle state lives in `cheats.js` as a module-level variable; it multiplies `goldPerTurn`, `sciencePerTurn`, `culturePerTurn` by patching `updateTopBar` display, but actually achieves the effect by directly adding 9× the per-turn value to the player's resources each turn via a `cheatTick()` call in `doEndTurn()` in `ui.js`

### Files changed
| File | Change |
|------|--------|
| `js/cheats.js` | New file — all cheat functions + `initCheats()` + `cheatTick()` |
| `js/ui.js` | Import cheats; call `initCheats()` in `initUI()`; call `cheatTick()` in `doEndTurn()` |
| `index.html` | `#cheatPanel` div + `#btnCheat` button |
| `css/style.css` | Cheat panel styles |

---

## Session: Naval Units

### Goal
Add naval units: a civilian Fishing Boat that harvests water resources, and three military ships (Galley, Caravel, Frigate). No transport ships yet.

### New Tech
- **`sailing`** — Ancient era, cost 30, no prereqs, unlocks Fishing Boat + Galley

### New Units (all have `isNaval: true`)
| Unit | Type | Cost | Atk | Def | Moves | Tech |
|------|------|------|-----|-----|-------|------|
| Fishing Boat | civilian | 40 | 0 | 1 | 3 | sailing |
| Galley | military | 50 | 7 | 4 | 3 | sailing |
| Caravel | military | 80 | 12 | 7 | 4 | navigation |
| Frigate | military | 110 | 18 | 12 | 4 | gunpowder |

### Movement Rules
- Naval units: can only move on `ocean` and `coast` tiles (moveCost 1 for both); blocked from land
- Land units: already blocked from ocean/coast by `passable: false` — no change needed
- Naval civ bonus (`unitMoves`) applies to ships too

### Fishing Boat — Harvest Action
- When a Fishing Boat sits on an `ocean` or `coast` tile that has a resource, pressing **H** (or the Harvest button) adds the tile to the nearest friendly city's territory and marks `tile.improvement = 'fished'`
- This makes the resource count in that city's `getCityYields()` like any territory tile
- Costs all remaining moves; cannot re-harvest an already-improved tile

### Coastal City Rule
- Naval units can only be built in cities that have at least one adjacent ocean/coast tile
- New helper `isCoastalCity(city)` checks this

### AI Naval Behavior
- AI passable checks updated to allow ocean/coast for naval units (currently they'd skip all water neighbors)
- AI naval military units behave like land military — move toward enemies, attack on contact
- AI will not build fishing boats (civilian naval logic not added to AI build queue)

### Files Changed
| File | Change |
|------|--------|
| `js/constants.js` | `sailing` tech added; 4 naval units added with `isNaval: true` |
| `js/gameState.js` | `moveUnit()` naval movement rules; `spawnUnit()` finds water spawn for naval; `isCoastalCity()` export; `getBuildableUnits()` filters naval for non-coastal; `fishingBoatHarvest()` export |
| `js/ai.js` | Passable checks updated to respect `isNaval` flag |
| `js/ui.js` | `fishingBoatHarvest` + `isCoastalCity` imported; Harvest button in sidebar; 'H' keybind; `window.gameUI.harvest()` |

---

## Session: Landmass Connectivity Fix

### Goal
Prevent players from spawning on separate islands when there are no naval units.

### Design
- `floodFillLand(tiles, startCol, startRow)` — BFS from a tile, returns all reachable passable land tiles
- `largestLandmass(tiles)` — scans entire map, runs flood fill from each unvisited land tile, returns the biggest connected component
- `findStartPositions()` now filters candidates to the largest landmass before doing spread-apart selection
- Fallback: if not enough grassland/plains on the mainland, relaxes to any mainland passable tile

### Files changed
| File | Change |
|------|--------|
| `js/mapGen.js` | Added `floodFillLand()` and `largestLandmass()`; `findStartPositions()` now restricts candidate pool to largest landmass |

---

## Session: Save / Load System

### Goal
Add save and load functionality using `localStorage` (single save slot, no backend needed).

### Design
- Single save slot stored under `localStorage` key `'schwerbe_save'`
- `selectedUnit` and `selectedCity` are nulled before saving (they are live references that don't survive serialization safely)
- Load can be triggered from the **start screen** ("Load Save" button, only shown if a save exists) or from the **in-game bottom bar** ("Save" button)
- Loading from the start screen skips `createGame()` and jumps straight to the game screen with restored state

### Files changed
| File | Change |
|------|--------|
| `js/gameState.js` | Added `saveGame()`, `loadGame()`, `hasSave()` exports |
| `js/main.js` | Imported save functions; added `loadAndStartGame()`; Load Save button wired in `setupStartScreen()`; Save button wired in `startGame()` |
| `index.html` | "Load Save" button added to start screen; "Save" button added to bottom bar |

---

## Session: Civilization Selection + Unique Civ Bonuses

### Goal
Allow the player to choose their civilization from the start screen. Each civ has unique strengths, weaknesses, an assigned historical leader, and all bonuses are applied throughout gameplay.

### Civs Added (replaces old CIV_NAMES)
8 civilizations: Denmark, Finland, Iceland, Norway, Sweden, USA, Germany, France.
Each has: `key`, `name`, `color`, `darkColor`, `leader`, `bonusLabel`, `bonusDesc`, `malusDesc`, and a `bonus` object.

Bonus object fields:
- `food/prod/gold/science/culture` — flat per-city per-turn modifiers
- `unitAttack/unitDefense` — flat modifier to all military unit combat stats
- `unitMoves` — extra moves added to all units on spawn
- `wonderCostMult` — multiplier on wonder production cost (0.8 = 20% cheaper)
- `unitCostMult` — multiplier on unit production cost
- `coastGold` — extra gold per worked coast tile
- `forestProd` — extra production per worked forest tile
- `forestDefBonus` — flat defense added to units defending in forest or tundra
- `wonderCultureBonus` — extra culture per wonder already built

### Civ Roster

| Civ | Leader | Bonus | Malus |
|-----|--------|-------|-------|
| Denmark | Harald Bluetooth | +3 Gold, +2 Food/city | -1 Prod/city |
| Finland | Mannerheim | +2 Prod/forest tile, +3 Def in forest/tundra | -1 Food/city |
| Iceland | Jón Sigurðsson | +4 Science/city, Wonders 20% cheaper | -2 Prod/city |
| Norway | Harald Hardrada | +1 Move all units, +2 Gold/coast tile | -1 Science/city |
| Sweden | Gustav Vasa | +3 Culture/city, +2 Wonder culture bonus | -1 Prod/city |
| USA | George Washington | +3 Prod/city, Units 20% cheaper | -2 Culture/city |
| Germany | Otto von Bismarck | +2 Unit Attack, +2 Prod/city | -1 Gold/city |
| France | Napoleon Bonaparte | +4 Culture/city, +2 Wonder culture bonus | -2 Unit Attack |

---

## Changes Made (in order)

### 1. `js/constants.js` — CIV_NAMES replaced
- Old array of simple `{ name, color, darkColor }` objects replaced with full 8-civ roster above.
- Each entry now includes `key`, `leader`, `bonusLabel`, `bonusDesc`, `malusDesc`, `bonus`.

### 2. `js/gameState.js` — createGame() updated
- Signature: `createGame(numPlayers, playerName, seed, playerCivKey)`
- Human player gets their chosen civ (by `key`); AIs get the remaining 7 civs in order.
- Player object now has `civKey` field.
- `civName` is always `civInfo.name` (not "PlayerName's Empire").
- Player `name` is their own name for human (i=0) or the civ's `leader` for AIs.

### 3. `js/gameState.js` — getCityYields() updated
- Calls `getCivBonusForPlayer(city.playerId)` to get civ bonus object.
- Applies `food/prod/gold/science/culture` flat bonuses to base city yields.
- Applies `forestProd` per worked forest tile.
- Applies `coastGold` per worked coast tile.
- Applies `wonderCultureBonus` on top of each wonder's culture output.

### 4. `js/gameState.js` — spawnUnit() updated
- Applies `getCivBonusForPlayer(playerId).unitMoves` to all spawned units.
- `unit.movesLeft = unit.maxMoves = unitDef.moves + moveBonus`

### 5. `js/gameState.js` — endTurn() fixed
- Human player unit reset now uses `unit.movesLeft = unit.maxMoves` (was `UNITS[unit.type].moves`).

### 6. `js/gameState.js` — getCivBonusForPlayer() added (NEW EXPORT)
- Returns the `.bonus` object from `CIV_NAMES` for the given player's `civKey`.
- Falls back to zeroed bonus object if player/civ not found.

### 7. `js/gameState.js` — processPlayerTurn() AI reset fixed
- Line 733: `unit.movesLeft = UNITS[unit.type].moves` → `unit.movesLeft = unit.maxMoves`

### 8. `js/gameState.js` — combat() updated
- Attacker's `atkPower` now factors in `getCivBonusForPlayer(attacker.playerId).unitAttack`
- Defender's `defPower` now factors in `getCivBonusForPlayer(defender.playerId).unitDefense`
- Forest/tundra terrain defense bonus now also adds `getCivBonusForPlayer(defender.playerId).forestDefBonus` (Finland perk)

### 9. `js/gameState.js` — processProduction() updated
- Unit builds: `cost = Math.round(item.cost * cb.unitCostMult)` where `cb = getCivBonusForPlayer(city.playerId)`
- Wonder builds: `cost = Math.round(item.cost * cb.wonderCostMult)`
- Buildings unchanged (no multiplier defined for buildings).

### 10. `index.html` — Civ picker added to start screen
- New `<select id="civPicker">` below the player name input.
- Each `<option>` shows: `[CivName] — Leader: LeaderName | BonusLabel: bonusDesc / malusDesc`
- Styled to match existing start-screen aesthetic.

### 11. `js/main.js` — startGame() updated
- Reads `civPicker` value from start screen.
- Calls `createGame(numPlayers, playerName, undefined, playerCivKey)`.

### 12. `js/ui.js` — Civ traits banner added
- After game starts, sidebar shows the human player's civ name, leader, bonus, and malus in a styled "civ card" at the top of the sidebar.

---

---

## Session: Version Badge, Resource Visibility Fix, Win/Loss Popup, Map Type & Size

### Goal
- Display game version on splash screen and in-game sidebar
- Fix resource icons not appearing on explored (but not currently visible) tiles
- Replace basic victory overlay with a proper styled modal popup for both win and defeat
- Add map type and size selectors to the start screen

---

### Version Badge
- `GAME_VERSION = '1.3'` exported from `constants.js`
- `#splashVersion` span on start screen shows `SchwerbeCivilization v1.3`
- `#versionBadge` div in sidebar shows `v1.3`
- `main.js` sets both on load

---

### Resource Visibility Fix
**Root cause:** `renderer.js` was drawing resource icons only when `fog === FOG_VISIBLE`. Tiles that were once seen but not currently in range show `FOG_EXPLORED`, causing resources to be invisible on explored tiles.
**Fix:** Changed the condition from `fog === FOG_VISIBLE` to `fog !== FOG_UNEXPLORED` for resources, roads, and improvements — all three now show on both visible and explored tiles.

---

### Win/Loss Popup
- `#victoryOverlay` now wraps content in a `.victory-dialog` box (CSS panel) rather than raw centered text
- Victory shows gold title "VICTORY!", defeat shows red title "DEFEAT"
- Stats shown: winner civ, victory type, turn, leader, cities, techs, culture, gold
- For defeat, explanation text: "Your civilization has fallen."
- CSS updated: `.victory-dialog` uses the panel styling matching other game panels

---

### Map Type & Size
**Sizes (3 options):**
| Label | MAP_COLS | MAP_ROWS |
|-------|----------|----------|
| Small | 22 | 18 |
| Medium | 30 | 25 |
| Large | 40 | 32 |

**Map Types (3 options):**
| Type | Description |
|------|-------------|
| Pangaea | One large central continent (default — edge ocean bias) |
| Islands | Many smaller islands scattered across the map (high-frequency noise, higher ocean threshold) |
| Donut | Ring of land around a central ocean (Gaussian ring elevation shaping) |

**Implementation:**
- `MAP_COLS` and `MAP_ROWS` in `constants.js` changed from `const` to `export let`
- New `export function setMapDimensions(cols, rows)` in `constants.js` — called before `createGame()` to set map size
- `generateMap(seed, mapType)` in `mapGen.js` — new `mapType` parameter controls elevation shaping
- `createGame(numPlayers, playerName, seed, playerCivKey, mapType)` in `gameState.js` — passes mapType to `generateMap`
- `startGame()` in `main.js` reads selectors and calls `setMapDimensions()` + passes mapType
- Start screen (`index.html`) adds `<select id="mapType">` and `<select id="mapSize">` dropdowns

### Files changed
| File | Change |
|------|--------|
| `js/constants.js` | MAP_COLS/ROWS → `let`; new `setMapDimensions()` |
| `js/renderer.js` | Resource/road/improvement fog condition: `fog === FOG_VISIBLE` → `fog !== FOG_UNEXPLORED` |
| `js/mapGen.js` | `generateMap(seed, mapType)` — pangaea/islands/donut elevation logic |
| `js/gameState.js` | `createGame()` accepts `mapType`; passes to `generateMap` |
| `js/main.js` | Reads mapSize/mapType selectors; calls `setMapDimensions()` before game start |
| `index.html` | Map type + size selectors on start screen; `.victory-dialog` wrapper in overlay |
| `css/style.css` | `.victory-dialog` panel styles; map selector styles |

---

## Known Remaining Gaps (current)
- No resource trade deals
- No joint war with allies
- No city happiness system
- No unit experience/promotions
- Minimap not clickable
- Single save slot only (no multiple saves, no autosave)
- Islands map type puts all players on the largest island (no inter-island navigation without naval)
