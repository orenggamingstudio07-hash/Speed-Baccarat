import { describe, it, expect } from 'vitest';
import { buildRoadmapsFromRounds, probeNextOutcome } from './roadmapEngine';

function makeRounds(outcomes) {
  return outcomes.map((o, idx) => {
    if (typeof o === 'string') {
      return { roundNumber: idx + 1, result: o, playerPair: false, bankerPair: false };
    }
    return {
      roundNumber: idx + 1,
      result: o.result,
      playerPair: Boolean(o.playerPair),
      bankerPair: Boolean(o.bankerPair),
    };
  });
}

describe('Baccarat Roadmap Engine', () => {
  it('fills Bead Plate six rows vertically then moves to next column', () => {
    const rounds = makeRounds(['PLAYER', 'BANKER', 'PLAYER', 'BANKER', 'PLAYER', 'BANKER', 'PLAYER']);
    const rm = buildRoadmapsFromRounds(rounds, 'shoe-1');

    expect(rm.beadPlate).toHaveLength(7);
    expect(rm.beadPlate[0]).toMatchObject({ row: 0, col: 0, outcome: 'PLAYER' });
    expect(rm.beadPlate[5]).toMatchObject({ row: 5, col: 0, outcome: 'BANKER' });
    expect(rm.beadPlate[6]).toMatchObject({ row: 0, col: 1, outcome: 'PLAYER' });
  });

  it('stores Tie as a separate green cell in Bead Plate', () => {
    const rm = buildRoadmapsFromRounds(makeRounds(['PLAYER', 'TIE', 'BANKER']));
    expect(rm.beadPlate[1]).toMatchObject({ outcome: 'TIE', row: 1, col: 0 });
    expect(rm.ties).toBe(1);
  });

  it('handles Big Road Player streak, Banker streak, and column switches', () => {
    const rm = buildRoadmapsFromRounds(makeRounds(['PLAYER', 'PLAYER', 'BANKER', 'BANKER', 'PLAYER']));
    expect(rm.bigRoad).toHaveLength(3);
    expect(rm.bigRoad[0].outcome).toBe('PLAYER');
    expect(rm.bigRoad[0].cells).toHaveLength(2);
    expect(rm.bigRoad[1].outcome).toBe('BANKER');
    expect(rm.bigRoad[1].cells).toHaveLength(2);
    expect(rm.bigRoad[2].outcome).toBe('PLAYER');
    expect(rm.bigRoad[2].cells).toHaveLength(1);
  });

  it('places Big Road Dragon Tail horizontally after six same results', () => {
    const rm = buildRoadmapsFromRounds(
      makeRounds(['PLAYER', 'PLAYER', 'PLAYER', 'PLAYER', 'PLAYER', 'PLAYER', 'PLAYER', 'PLAYER'])
    );
    expect(rm.bigRoadCells[5]).toMatchObject({ row: 5, col: 0 });
    expect(rm.bigRoadCells[6]).toMatchObject({ row: 5, col: 1 });
    expect(rm.bigRoadCells[7]).toMatchObject({ row: 5, col: 2 });
  });

  it('handles single Tie overlay, multiple Tie count overlay, and Leading Tie', () => {
    const rm = buildRoadmapsFromRounds(
      makeRounds(['TIE', 'TIE', 'PLAYER', 'TIE', 'BANKER', 'TIE', 'TIE'])
    );
    expect(rm.leadingTies).toBe(2);
    // Leading 2 ties + 1 tie after Player = 3 ties on first Player cell
    expect(rm.bigRoadCells[0]).toMatchObject({ outcome: 'PLAYER', tieCount: 3, row: 0, col: 0 });
    expect(rm.bigRoadCells[1]).toMatchObject({ outcome: 'BANKER', tieCount: 2, row: 0, col: 1 });
  });

  it('handles Player Pair, Banker Pair, and Both Pair overlays', () => {
    const rm = buildRoadmapsFromRounds(
      makeRounds([
        { result: 'PLAYER', playerPair: true, bankerPair: false },
        { result: 'BANKER', playerPair: false, bankerPair: true },
        { result: 'PLAYER', playerPair: true, bankerPair: true },
      ])
    );
    expect(rm.beadPlate[0]).toMatchObject({ playerPair: true, bankerPair: false });
    expect(rm.beadPlate[1]).toMatchObject({ playerPair: false, bankerPair: true });
    expect(rm.beadPlate[2]).toMatchObject({ playerPair: true, bankerPair: true });
    expect(rm.bigRoadCells[0]).toMatchObject({ playerPair: true, bankerPair: false });
    expect(rm.bigRoadCells[1]).toMatchObject({ playerPair: false, bankerPair: true });
    expect(rm.bigRoadCells[2]).toMatchObject({ playerPair: true, bankerPair: true });
  });

  it('computes Big Eye Boy, Small Road, and Cockroach Road start points, RED/BLUE results, and ignores Ties', () => {
    const rounds = makeRounds([
      'PLAYER', 'PLAYER', // col 0 depth 2
      'BANKER', 'TIE', 'BANKER', // col 1 depth 2 -> Big Eye Boy starts at round 5 (RED)
      'PLAYER', // col 2 depth 1 -> Big Eye Boy col 0(2)==col 1(2) RED
      'BANKER', // col 3 depth 1 -> Big Eye Boy col 1(2)!=col 2(1) BLUE; Small Road starts at col 3 row 0 (round 7)
      'PLAYER', // col 4 depth 1 -> Cockroach Road starts at col 4 row 0 (round 8)
    ]);
    const rm = buildRoadmapsFromRounds(rounds);

    // Tie on round 4 must not create any derived mark
    expect(rm.bigEyeBoy.some((d) => d.roundNumber === 4)).toBe(false);
    expect(rm.bigEyeBoy[0]).toMatchObject({ roundNumber: 5, color: 'RED' });
    expect(rm.bigEyeBoy[1]).toMatchObject({ roundNumber: 6, color: 'RED' });
    expect(rm.bigEyeBoy[2]).toMatchObject({ roundNumber: 7, color: 'BLUE' });

    expect(rm.smallRoad[0].roundNumber).toBe(7);
    expect(rm.cockroachRoad[0].roundNumber).toBe(8);
  });

  it('simulates Ask Player and Ask Banker without mutating saved rounds and resets on new shoe', () => {
    const saved = makeRounds(['PLAYER', 'PLAYER', 'BANKER', 'BANKER']);
    const snapshot = JSON.stringify(saved);

    const askP = probeNextOutcome(saved, 'PLAYER');
    const askB = probeNextOutcome(saved, 'BANKER');

    expect(JSON.stringify(saved)).toBe(snapshot);
    expect(askP.bigEyeBoy).toBe('RED'); // col 2 starts: col 0(2) == col 1(2) -> RED
    expect(askB.bigEyeBoy).toBe('BLUE'); // col 1 continues to row 2: col 0 row 2 empty, row 1 occupied -> BLUE

    const newShoe = buildRoadmapsFromRounds([], 'shoe-new');
    expect(newShoe.totalRounds).toBe(0);
    expect(newShoe.beadPlate).toHaveLength(0);
    expect(newShoe.bigRoad).toHaveLength(0);
    expect(newShoe.bigEyeBoy).toHaveLength(0);
    expect(newShoe.smallRoad).toHaveLength(0);
    expect(newShoe.cockroachRoad).toHaveLength(0);
  });
});
