import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  calculateRemainingSeconds,
  buildRoadmapsFromRounds,
  calculateCardTotalDisplay,
  formatCredits,
} from './baccarat';
import { BaccaratBetTable } from '../components/BaccaratBetTable';

describe('baccarat utilities', () => {
  it('calculates remaining countdown seconds from server timestamps', () => {
    const serverTime = '2026-12-08T10:00:00.000Z';
    const closesAt = '2026-12-08T10:00:18.000Z';
    const receivedAt = 1000;
    expect(calculateRemainingSeconds(serverTime, closesAt, receivedAt, 4000)).toBe(15);
    expect(calculateRemainingSeconds(serverTime, closesAt, receivedAt, 25000)).toBe(0);
  });

  it('builds Bead Road and Big Road with Tie overlaying previous column', () => {
    const rounds = [
      { roundNumber: 1, result: 'PLAYER' },
      { roundNumber: 2, result: 'PLAYER' },
      { roundNumber: 3, result: 'TIE' },
      { roundNumber: 4, result: 'PLAYER' },
      { roundNumber: 5, result: 'BANKER' },
    ];
    const maps = buildRoadmapsFromRounds(rounds);
    expect(maps.beadRoad).toHaveLength(5);
    expect(maps.playerWins).toBe(3);
    expect(maps.bankerWins).toBe(1);
    expect(maps.ties).toBe(1);
    expect(maps.bigRoad).toHaveLength(2);
    expect(maps.bigRoad[0].outcome).toBe('PLAYER');
    expect(maps.bigRoad[0].cells).toHaveLength(3);
    expect(maps.bigRoad[0].cells[1].tieCount).toBe(1);
    expect(maps.bigRoad[1].outcome).toBe('BANKER');
  });

  it('calculates card point totals modulo 10', () => {
    expect(calculateCardTotalDisplay([{ rank: 'SEVEN' }, { rank: 'EIGHT' }])).toBe(5);
    expect(calculateCardTotalDisplay([{ rank: 'KING' }, { rank: 'NINE' }])).toBe(9);
  });

  it('formats demo credit amounts cleanly', () => {
    expect(formatCredits(50000)).toBe('50,000');
  });
});

describe('BaccaratBetTable bet amount display', () => {
  it('displays user stake badge on accepted bet spots', () => {
    render(
      <BaccaratBetTable
        currentBets={[
          { id: 'b1', betType: 'PLAYER', stakeMinor: 1500, status: 'ACCEPTED' },
          { id: 'b2', betType: 'TIE', stakeMinor: 200, status: 'ACCEPTED' },
        ]}
        disabled={false}
        onPlaceBet={() => {}}
      />
    );
    expect(screen.getByText('1,500')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();
  });
});
