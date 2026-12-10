export const ROADMAP_ROWS = 6;

export function normalizeOutcome(result) {
  if (!result) return null;
  const upper = String(result).toUpperCase();
  if (upper === 'PLAYER' || upper === 'P') return 'PLAYER';
  if (upper === 'BANKER' || upper === 'B') return 'BANKER';
  if (upper === 'TIE' || upper === 'T') return 'TIE';
  return null;
}

export function buildGridMatrix(cells = [], minCols = 18, rows = ROADMAP_ROWS) {
  let maxCol = minCols - 1;
  for (const c of cells) {
    if (typeof c?.col === 'number' && c.col > maxCol) {
      maxCol = c.col;
    }
  }
  const colCount = maxCol + 1;
  const matrix = Array.from({ length: colCount }, () => Array(rows).fill(null));
  for (const c of cells) {
    if (typeof c?.col === 'number' && typeof c?.row === 'number' && c.row >= 0 && c.row < rows) {
      matrix[c.col][c.row] = c;
    }
  }
  return matrix;
}

export function getLatestColIndex(cells = []) {
  if (!cells || cells.length === 0) return 0;
  return cells[cells.length - 1]?.col ?? 0;
}
