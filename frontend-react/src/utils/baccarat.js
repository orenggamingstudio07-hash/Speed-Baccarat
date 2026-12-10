const RANK_VALUES = {
  ACE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
  SIX: 6,
  SEVEN: 7,
  EIGHT: 8,
  NINE: 9,
  TEN: 0,
  JACK: 0,
  QUEEN: 0,
  KING: 0,
};

const RANK_SYMBOLS = {
  ACE: 'A',
  TWO: '2',
  THREE: 3,
  FOUR: '4',
  FIVE: '5',
  SIX: '6',
  SEVEN: '7',
  EIGHT: '8',
  NINE: '9',
  TEN: '10',
  JACK: 'J',
  QUEEN: 'Q',
  KING: 'K',
};

const SUIT_SYMBOLS = {
  SPADES: '♠',
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
};

export function getCardDisplay(card) {
  if (!card) return { rank: '?', suit: '?', isRed: false };
  const isRed = card.suit === 'HEARTS' || card.suit === 'DIAMONDS';
  return {
    rank: String(RANK_SYMBOLS[card.rank] ?? card.rank ?? '?'),
    suit: SUIT_SYMBOLS[card.suit] ?? '♠',
    isRed,
  };
}

export function calculateCardTotalDisplay(cards = []) {
  const sum = cards.reduce((acc, c) => acc + (RANK_VALUES[c.rank] ?? 0), 0);
  return sum % 10;
}

export function calculateRemainingSeconds(serverTimeIso, targetTimeIso, receivedAtMs, nowMs = Date.now()) {
  if (!serverTimeIso || !targetTimeIso) return 0;
  const serverMs = new Date(serverTimeIso).getTime();
  const targetMs = new Date(targetTimeIso).getTime();
  const elapsedSinceFetch = Math.max(0, nowMs - receivedAtMs);
  const estimatedServerNow = serverMs + elapsedSinceFetch;
  return Math.max(0, Math.ceil((targetMs - estimatedServerNow) / 1000));
}

export function formatCredits(minor) {
  return Number(minor || 0).toLocaleString();
}

export function buildRoadmapsFromRounds(rounds = []) {
  const beadRoad = [];
  const bigRoad = [];
  let playerWins = 0;
  let bankerWins = 0;
  let ties = 0;

  for (const r of rounds) {
    const outcome = r.result;
    if (!outcome) continue;
    beadRoad.push({
      roundNumber: r.roundNumber,
      outcome,
      playerPair: Boolean(r.playerPair),
      bankerPair: Boolean(r.bankerPair),
    });

    if (outcome === 'PLAYER') playerWins += 1;
    else if (outcome === 'BANKER') bankerWins += 1;
    else ties += 1;

    if (outcome === 'TIE') {
      if (bigRoad.length > 0) {
        const lastCol = bigRoad[bigRoad.length - 1];
        const lastCell = lastCol.cells[lastCol.cells.length - 1];
        lastCell.tieCount += 1;
      }
    } else {
      if (bigRoad.length === 0 || bigRoad[bigRoad.length - 1].outcome !== outcome) {
        bigRoad.push({
          outcome,
          cells: [{ roundNumber: r.roundNumber, outcome, tieCount: 0 }],
        });
      } else {
        bigRoad[bigRoad.length - 1].cells.push({
          roundNumber: r.roundNumber,
          outcome,
          tieCount: 0,
        });
      }
    }
  }

  return {
    beadRoad,
    bigRoad,
    playerWins,
    bankerWins,
    ties,
    totalRounds: beadRoad.length,
  };
}
