import { ROADMAP_ROWS, normalizeOutcome } from './roadmapUtils';

const RED = 'RED';
const BLUE = 'BLUE';

function isOccupied(grid, col, row) {
  const colArr = grid.get(col);
  return Boolean(colArr && row >= 0 && row < ROADMAP_ROWS && colArr[row]);
}

function markOccupied(grid, col, row) {
  if (!grid.has(col)) {
    grid.set(col, Array(ROADMAP_ROWS).fill(false));
  }
  grid.get(col)[row] = true;
}

function computeDerivedColor(depths, c, rIdx, offset) {
  if (rIdx === 0) {
    return depths[c - 1] === depths[c - 1 - offset] ? RED : BLUE;
  }
  const refDepth = depths[c - offset];
  const curOccupied = rIdx < refDepth;
  const aboveOccupied = rIdx - 1 < refDepth;
  return curOccupied === aboveOccupied ? RED : BLUE;
}

function placeDerivedRoad(entries) {
  const placed = [];
  const grid = new Map();
  let lastColor = null;
  let streakStartCol = -1;
  let curCol = 0;
  let curRow = 0;
  let inDragonTail = false;

  for (const entry of entries) {
    if (lastColor === null || lastColor !== entry.color) {
      let nextCol = streakStartCol + 1;
      while (isOccupied(grid, nextCol, 0)) {
        nextCol += 1;
      }
      streakStartCol = nextCol;
      curCol = nextCol;
      curRow = 0;
      inDragonTail = false;
      lastColor = entry.color;
    } else if (!inDragonTail && curRow + 1 < ROADMAP_ROWS && !isOccupied(grid, curCol, curRow + 1)) {
      curRow += 1;
    } else {
      inDragonTail = true;
      curCol += 1;
    }

    markOccupied(grid, curCol, curRow);
    placed.push({
      color: entry.color,
      row: curRow,
      col: curCol,
      roundNumber: entry.roundNumber,
    });
  }

  return placed;
}

/**
 * Pure Baccarat Roadmap Engine.
 * Builds Bead Plate, Big Road (with Dragon Tail & Leading Tie),
 * Big Eye Boy, Small Road, Cockroach Road, and Ask Player/Banker probes
 * dynamically from completed round records without mutating inputs.
 */
export function buildRoadmapsFromRounds(rounds = [], shoeId = null) {
  const beadPlate = [];
  const bigRoadColumns = [];
  const bigRoadCells = [];
  const bigRoadGrid = new Map();
  const logicalColDepths = [];

  const bigEyeEntries = [];
  const smallEntries = [];
  const cockroachEntries = [];

  let playerWins = 0;
  let bankerWins = 0;
  let ties = 0;
  let playerPairCount = 0;
  let bankerPairCount = 0;
  let leadingTies = 0;

  let streakStartCol = -1;
  let curCol = 0;
  let curRow = 0;
  let inDragonTail = false;

  for (let i = 0; i < rounds.length; i += 1) {
    const r = rounds[i];
    const outcome = normalizeOutcome(r?.result ?? r?.outcome);
    if (!outcome) continue;

    const roundNumber = r?.roundNumber ?? i + 1;
    const playerPair = Boolean(r?.playerPair);
    const bankerPair = Boolean(r?.bankerPair);

    const beadIdx = beadPlate.length;
    beadPlate.push({
      roundId: r?.roundId ?? String(roundNumber),
      roundNumber,
      outcome,
      playerPair,
      bankerPair,
      row: beadIdx % ROADMAP_ROWS,
      col: Math.floor(beadIdx / ROADMAP_ROWS),
    });

    if (playerPair) playerPairCount += 1;
    if (bankerPair) bankerPairCount += 1;

    if (outcome === 'PLAYER') playerWins += 1;
    else if (outcome === 'BANKER') bankerWins += 1;
    else ties += 1;

    if (outcome === 'TIE') {
      if (bigRoadCells.length === 0) {
        leadingTies += 1;
      } else {
        const lastPlaced = bigRoadCells[bigRoadCells.length - 1];
        lastPlaced.tieCount += 1;
        if (playerPair) lastPlaced.playerPair = true;
        if (bankerPair) lastPlaced.bankerPair = true;

        const lastCol = bigRoadColumns[bigRoadColumns.length - 1];
        const lastCell = lastCol.cells[lastCol.cells.length - 1];
        lastCell.tieCount += 1;
        if (playerPair) lastCell.playerPair = true;
        if (bankerPair) lastCell.bankerPair = true;
      }
      continue;
    }

    const startsNewCol =
      bigRoadColumns.length === 0 ||
      bigRoadColumns[bigRoadColumns.length - 1].outcome !== outcome;
    const initialTies = bigRoadCells.length === 0 ? leadingTies : 0;

    if (startsNewCol) {
      let nextCol = streakStartCol + 1;
      while (isOccupied(bigRoadGrid, nextCol, 0)) {
        nextCol += 1;
      }
      streakStartCol = nextCol;
      curCol = nextCol;
      curRow = 0;
      inDragonTail = false;

      bigRoadColumns.push({
        outcome,
        cells: [{ roundNumber, outcome, tieCount: initialTies, playerPair, bankerPair }],
      });
      logicalColDepths.push(1);
    } else {
      if (!inDragonTail && curRow + 1 < ROADMAP_ROWS && !isOccupied(bigRoadGrid, curCol, curRow + 1)) {
        curRow += 1;
      } else {
        inDragonTail = true;
        curCol += 1;
      }
      bigRoadColumns[bigRoadColumns.length - 1].cells.push({
        roundNumber,
        outcome,
        tieCount: 0,
        playerPair,
        bankerPair,
      });
      logicalColDepths[logicalColDepths.length - 1] += 1;
    }

    markOccupied(bigRoadGrid, curCol, curRow);
    bigRoadCells.push({
      roundNumber,
      outcome,
      tieCount: initialTies,
      playerPair,
      bankerPair,
      row: curRow,
      col: curCol,
    });

    const c = logicalColDepths.length - 1;
    const rIdx = logicalColDepths[c] - 1;

    if ((c === 1 && rIdx >= 1) || c >= 2) {
      bigEyeEntries.push({
        color: computeDerivedColor(logicalColDepths, c, rIdx, 1),
        roundNumber,
      });
    }
    if ((c === 2 && rIdx >= 1) || c >= 3) {
      smallEntries.push({
        color: computeDerivedColor(logicalColDepths, c, rIdx, 2),
        roundNumber,
      });
    }
    if ((c === 3 && rIdx >= 1) || c >= 4) {
      cockroachEntries.push({
        color: computeDerivedColor(logicalColDepths, c, rIdx, 3),
        roundNumber,
      });
    }
  }

  return {
    shoeId,
    totalRounds: beadPlate.length,
    playerWins,
    bankerWins,
    ties,
    playerPairCount,
    bankerPairCount,
    beadPlate,
    bigRoad: bigRoadColumns,
    bigRoadCells,
    leadingTies,
    bigEyeBoy: placeDerivedRoad(bigEyeEntries),
    smallRoad: placeDerivedRoad(smallEntries),
    cockroachRoad: placeDerivedRoad(cockroachEntries),
  };
}

/**
 * Simulates a hypothetical next PLAYER or BANKER outcome without mutating rounds.
 */
export function probeNextOutcome(rounds = [], hypotheticalOutcome) {
  const base = buildRoadmapsFromRounds(rounds);
  const nextNum = rounds.length > 0 ? (rounds[rounds.length - 1]?.roundNumber ?? rounds.length) + 1 : 1;
  const simulated = buildRoadmapsFromRounds([
    ...rounds,
    { roundNumber: nextNum, result: hypotheticalOutcome, playerPair: false, bankerPair: false },
  ]);

  return {
    bigEyeBoy:
      simulated.bigEyeBoy.length > base.bigEyeBoy.length
        ? simulated.bigEyeBoy[simulated.bigEyeBoy.length - 1].color
        : null,
    smallRoad:
      simulated.smallRoad.length > base.smallRoad.length
        ? simulated.smallRoad[simulated.smallRoad.length - 1].color
        : null,
    cockroachRoad:
      simulated.cockroachRoad.length > base.cockroachRoad.length
        ? simulated.cockroachRoad[simulated.cockroachRoad.length - 1].color
        : null,
  };
}

/**
 * Normalizes backend RoadmapResponse or raw rounds into the unified shape
 * expected by all Roadmap UI components.
 */
export function resolveRoadmapData(roadmaps) {
  if (!roadmaps) {
    return {
      ...buildRoadmapsFromRounds([]),
      askPlayer: { bigEyeBoy: null, smallRoad: null, cockroachRoad: null },
      askBanker: { bigEyeBoy: null, smallRoad: null, cockroachRoad: null },
    };
  }

  if (Array.isArray(roadmaps.bigRoadCells) && Array.isArray(roadmaps.beadPlate)) {
    return {
      shoeId: roadmaps.shoeId ?? null,
      totalRounds: roadmaps.totalRounds ?? roadmaps.beadPlate.length,
      playerWins: roadmaps.playerWins ?? 0,
      bankerWins: roadmaps.bankerWins ?? 0,
      ties: roadmaps.ties ?? 0,
      playerPairCount: roadmaps.playerPairCount ?? 0,
      bankerPairCount: roadmaps.bankerPairCount ?? 0,
      beadPlate: roadmaps.beadPlate,
      bigRoad: roadmaps.bigRoad ?? [],
      bigRoadCells: roadmaps.bigRoadCells,
      leadingTies: roadmaps.leadingTies ?? 0,
      bigEyeBoy: roadmaps.bigEyeBoy ?? [],
      smallRoad: roadmaps.smallRoad ?? [],
      cockroachRoad: roadmaps.cockroachRoad ?? [],
      askPlayer: roadmaps.askPlayer ?? { bigEyeBoy: null, smallRoad: null, cockroachRoad: null },
      askBanker: roadmaps.askBanker ?? { bigEyeBoy: null, smallRoad: null, cockroachRoad: null },
    };
  }

  if (Array.isArray(roadmaps.rounds)) {
    const computed = buildRoadmapsFromRounds(roadmaps.rounds, roadmaps.shoeId ?? null);
    return {
      ...computed,
      askPlayer: probeNextOutcome(roadmaps.rounds, 'PLAYER'),
      askBanker: probeNextOutcome(roadmaps.rounds, 'BANKER'),
    };
  }

  // Fallback for legacy beadRoad shape
  const legacyRounds = (roadmaps.beadRoad ?? []).map((b) => ({
    roundNumber: b.roundNumber,
    result: b.outcome,
    playerPair: Boolean(b.playerPair),
    bankerPair: Boolean(b.bankerPair),
  }));
  const computed = buildRoadmapsFromRounds(legacyRounds, roadmaps.shoeId ?? null);
  return {
    ...computed,
    askPlayer: probeNextOutcome(legacyRounds, 'PLAYER'),
    askBanker: probeNextOutcome(legacyRounds, 'BANKER'),
  };
}
