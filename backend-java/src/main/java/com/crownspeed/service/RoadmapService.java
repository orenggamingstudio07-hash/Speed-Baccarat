package com.crownspeed.service;

import com.crownspeed.document.BaccaratRound;
import com.crownspeed.document.Shoe;
import com.crownspeed.dto.RoadmapResponse;
import com.crownspeed.enums.RoundOutcome;
import com.crownspeed.enums.ShoeStatus;
import com.crownspeed.repository.BaccaratRoundRepository;
import com.crownspeed.repository.ShoeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class RoadmapService {

    private static final int ROWS = 6;
    private static final String RED = "RED";
    private static final String BLUE = "BLUE";

    private final BaccaratRoundRepository roundRepository;
    private final ShoeRepository shoeRepository;

    @Autowired
    public RoadmapService(BaccaratRoundRepository roundRepository, ShoeRepository shoeRepository) {
        this.roundRepository = roundRepository;
        this.shoeRepository = shoeRepository;
    }

    public RoadmapService(BaccaratRoundRepository roundRepository) {
        this(roundRepository, null);
    }

    public RoadmapResponse getRoadmaps() {
        String activeShoeId = shoeRepository != null
            ? shoeRepository.findFirstByStatusOrderByCreatedAtDesc(ShoeStatus.ACTIVE)
                .map(Shoe::getId)
                .orElse(null)
            : null;

        List<BaccaratRound> rounds;
        if (activeShoeId != null) {
            rounds = roundRepository.findByShoeIdAndCompletedAtIsNotNullOrderByRoundNumberAsc(activeShoeId);
        } else {
            rounds = roundRepository.findTop100ByCompletedAtIsNotNullOrderByRoundNumberAsc();
        }
        return buildRoadmaps(activeShoeId, rounds);
    }

    public RoadmapResponse buildRoadmaps(List<BaccaratRound> chronologicalRounds) {
        String shoeId = chronologicalRounds.isEmpty() ? null : chronologicalRounds.get(0).getShoeId();
        return buildRoadmaps(shoeId, chronologicalRounds);
    }

    public RoadmapResponse buildRoadmaps(String shoeId, List<BaccaratRound> chronologicalRounds) {
        EngineOutput output = compute(chronologicalRounds);

        RoadmapResponse.ProbeResult askPlayer = simulateNext(chronologicalRounds, RoundOutcome.PLAYER, output);
        RoadmapResponse.ProbeResult askBanker = simulateNext(chronologicalRounds, RoundOutcome.BANKER, output);

        return new RoadmapResponse(
            shoeId,
            output.rounds.size(),
            output.playerWins,
            output.bankerWins,
            output.ties,
            output.playerPairCount,
            output.bankerPairCount,
            output.rounds,
            output.beadPlate,
            output.beadPlate,
            output.bigRoad,
            output.bigRoadCells,
            output.leadingTies,
            output.bigEyeBoy,
            output.smallRoad,
            output.cockroachRoad,
            askPlayer,
            askBanker
        );
    }

    private RoadmapResponse.ProbeResult simulateNext(
        List<BaccaratRound> baseRounds,
        RoundOutcome hypotheticalOutcome,
        EngineOutput currentOutput
    ) {
        List<BaccaratRound> simulated = new ArrayList<>(baseRounds.size() + 1);
        simulated.addAll(baseRounds);

        BaccaratRound probeRound = new BaccaratRound();
        long nextNum = baseRounds.isEmpty() ? 1L : baseRounds.get(baseRounds.size() - 1).getRoundNumber() + 1L;
        probeRound.setRoundNumber(nextNum);
        probeRound.setResult(hypotheticalOutcome);
        simulated.add(probeRound);

        EngineOutput nextOutput = compute(simulated);

        String bigEyeColor = nextOutput.bigEyeBoy.size() > currentOutput.bigEyeBoy.size()
            ? nextOutput.bigEyeBoy.get(nextOutput.bigEyeBoy.size() - 1).color()
            : null;
        String smallColor = nextOutput.smallRoad.size() > currentOutput.smallRoad.size()
            ? nextOutput.smallRoad.get(nextOutput.smallRoad.size() - 1).color()
            : null;
        String cockroachColor = nextOutput.cockroachRoad.size() > currentOutput.cockroachRoad.size()
            ? nextOutput.cockroachRoad.get(nextOutput.cockroachRoad.size() - 1).color()
            : null;

        return new RoadmapResponse.ProbeResult(bigEyeColor, smallColor, cockroachColor);
    }

    private EngineOutput compute(List<BaccaratRound> chronologicalRounds) {
        List<RoadmapResponse.RoundData> rounds = new ArrayList<>();
        List<RoadmapResponse.BeadCell> beadPlate = new ArrayList<>();
        List<RoadmapResponse.BigRoadColumn> bigRoad = new ArrayList<>();
        List<MutablePlacedCell> placedBigRoad = new ArrayList<>();
        Map<Integer, boolean[]> bigRoadGrid = new HashMap<>();

        List<Integer> logicalColDepths = new ArrayList<>();
        List<String> bigEyeColors = new ArrayList<>();
        List<Long> bigEyeRounds = new ArrayList<>();
        List<String> smallColors = new ArrayList<>();
        List<Long> smallRounds = new ArrayList<>();
        List<String> cockroachColors = new ArrayList<>();
        List<Long> cockroachRounds = new ArrayList<>();

        long playerWins = 0;
        long bankerWins = 0;
        long ties = 0;
        long playerPairCount = 0;
        long bankerPairCount = 0;
        int leadingTies = 0;

        int streakStartCol = -1;
        int curCol = 0;
        int curRow = 0;
        boolean inDragonTail = false;

        for (BaccaratRound r : chronologicalRounds) {
            if (r.getResult() == null) continue;
            RoundOutcome outcome = r.getResult();
            boolean pPair = BaccaratPayoutService.isPair(r.getPlayerCards());
            boolean bPair = BaccaratPayoutService.isPair(r.getBankerCards());

            rounds.add(new RoadmapResponse.RoundData(
                r.getId(),
                r.getRoundNumber(),
                outcome,
                pPair,
                bPair,
                r.getPlayerScore(),
                r.getBankerScore(),
                r.getCompletedAt()
            ));

            int beadIdx = beadPlate.size();
            beadPlate.add(new RoadmapResponse.BeadCell(
                r.getId(),
                r.getRoundNumber(),
                outcome,
                pPair,
                bPair,
                beadIdx % ROWS,
                beadIdx / ROWS
            ));

            if (pPair) playerPairCount++;
            if (bPair) bankerPairCount++;

            if (outcome == RoundOutcome.PLAYER) playerWins++;
            else if (outcome == RoundOutcome.BANKER) bankerWins++;
            else ties++;

            if (outcome == RoundOutcome.TIE) {
                if (placedBigRoad.isEmpty()) {
                    leadingTies++;
                } else {
                    MutablePlacedCell last = placedBigRoad.get(placedBigRoad.size() - 1);
                    last.tieCount++;
                    if (pPair) last.playerPair = true;
                    if (bPair) last.bankerPair = true;

                    RoadmapResponse.BigRoadColumn lastCol = bigRoad.get(bigRoad.size() - 1);
                    List<RoadmapResponse.BigRoadCell> cells = lastCol.cells();
                    int lastIdx = cells.size() - 1;
                    RoadmapResponse.BigRoadCell lastCell = cells.get(lastIdx);
                    cells.set(lastIdx, new RoadmapResponse.BigRoadCell(
                        lastCell.roundNumber(),
                        lastCell.outcome(),
                        lastCell.tieCount() + 1,
                        lastCell.playerPair() || pPair,
                        lastCell.bankerPair() || bPair
                    ));
                }
                continue;
            }

            // Decisive PLAYER or BANKER result
            boolean startsNewCol = bigRoad.isEmpty() || bigRoad.get(bigRoad.size() - 1).outcome() != outcome;
            int initialTies = placedBigRoad.isEmpty() ? leadingTies : 0;

            if (startsNewCol) {
                int nextCol = streakStartCol + 1;
                while (isOccupied(bigRoadGrid, nextCol, 0)) {
                    nextCol++;
                }
                streakStartCol = nextCol;
                curCol = nextCol;
                curRow = 0;
                inDragonTail = false;

                List<RoadmapResponse.BigRoadCell> cells = new ArrayList<>();
                cells.add(new RoadmapResponse.BigRoadCell(r.getRoundNumber(), outcome, initialTies, pPair, bPair));
                bigRoad.add(new RoadmapResponse.BigRoadColumn(outcome, cells));
                logicalColDepths.add(1);
            } else {
                if (!inDragonTail && curRow + 1 < ROWS && !isOccupied(bigRoadGrid, curCol, curRow + 1)) {
                    curRow++;
                } else {
                    inDragonTail = true;
                    curCol++;
                }
                bigRoad.get(bigRoad.size() - 1).cells().add(
                    new RoadmapResponse.BigRoadCell(r.getRoundNumber(), outcome, 0, pPair, bPair)
                );
                int lastColIdx = logicalColDepths.size() - 1;
                logicalColDepths.set(lastColIdx, logicalColDepths.get(lastColIdx) + 1);
            }

            markOccupied(bigRoadGrid, curCol, curRow);
            placedBigRoad.add(new MutablePlacedCell(r.getRoundNumber(), outcome, initialTies, pPair, bPair, curRow, curCol));

            int c = logicalColDepths.size() - 1;
            int rIdx = logicalColDepths.get(c) - 1;

            // Derived Road calculations (only on non-Tie)
            if ((c == 1 && rIdx >= 1) || c >= 2) {
                bigEyeColors.add(computeDerivedColor(logicalColDepths, c, rIdx, 1));
                bigEyeRounds.add(r.getRoundNumber());
            }
            if ((c == 2 && rIdx >= 1) || c >= 3) {
                smallColors.add(computeDerivedColor(logicalColDepths, c, rIdx, 2));
                smallRounds.add(r.getRoundNumber());
            }
            if ((c == 3 && rIdx >= 1) || c >= 4) {
                cockroachColors.add(computeDerivedColor(logicalColDepths, c, rIdx, 3));
                cockroachRounds.add(r.getRoundNumber());
            }
        }

        List<RoadmapResponse.BigRoadPlacedCell> bigRoadCells = placedBigRoad.stream()
            .map(m -> new RoadmapResponse.BigRoadPlacedCell(
                m.roundNumber, m.outcome, m.tieCount, m.playerPair, m.bankerPair, m.row, m.col
            ))
            .toList();

        return new EngineOutput(
            rounds,
            beadPlate,
            bigRoad,
            bigRoadCells,
            leadingTies,
            placeDerivedRoad(bigEyeColors, bigEyeRounds),
            placeDerivedRoad(smallColors, smallRounds),
            placeDerivedRoad(cockroachColors, cockroachRounds),
            playerWins,
            bankerWins,
            ties,
            playerPairCount,
            bankerPairCount
        );
    }

    private String computeDerivedColor(List<Integer> depths, int c, int rIdx, int offset) {
        if (rIdx == 0) {
            // Case 1: New Big Road column started -> compare depths of (c - 1) and (c - 1 - offset)
            int prevDepth = depths.get(c - 1);
            int refDepth = depths.get(c - 1 - offset);
            return prevDepth == refDepth ? RED : BLUE;
        } else {
            // Case 2: Continues existing column -> compare (c - offset, rIdx) and (c - offset, rIdx - 1)
            int refDepth = depths.get(c - offset);
            boolean curOccupied = rIdx < refDepth;
            boolean aboveOccupied = (rIdx - 1) < refDepth;
            return curOccupied == aboveOccupied ? RED : BLUE;
        }
    }

    private List<RoadmapResponse.DerivedPlacedCell> placeDerivedRoad(List<String> colors, List<Long> roundNums) {
        List<RoadmapResponse.DerivedPlacedCell> placed = new ArrayList<>(colors.size());
        Map<Integer, boolean[]> grid = new HashMap<>();

        String lastColor = null;
        int streakStartCol = -1;
        int curCol = 0;
        int curRow = 0;
        boolean inDragonTail = false;

        for (int i = 0; i < colors.size(); i++) {
            String color = colors.get(i);
            long roundNum = roundNums.get(i);

            if (lastColor == null || !lastColor.equals(color)) {
                int nextCol = streakStartCol + 1;
                while (isOccupied(grid, nextCol, 0)) {
                    nextCol++;
                }
                streakStartCol = nextCol;
                curCol = nextCol;
                curRow = 0;
                inDragonTail = false;
                lastColor = color;
            } else {
                if (!inDragonTail && curRow + 1 < ROWS && !isOccupied(grid, curCol, curRow + 1)) {
                    curRow++;
                } else {
                    inDragonTail = true;
                    curCol++;
                }
            }

            markOccupied(grid, curCol, curRow);
            placed.add(new RoadmapResponse.DerivedPlacedCell(color, curRow, curCol, roundNum));
        }

        return placed;
    }

    private boolean isOccupied(Map<Integer, boolean[]> grid, int col, int row) {
        boolean[] colCells = grid.get(col);
        return colCells != null && row >= 0 && row < ROWS && colCells[row];
    }

    private void markOccupied(Map<Integer, boolean[]> grid, int col, int row) {
        grid.computeIfAbsent(col, k -> new boolean[ROWS])[row] = true;
    }

    private static class MutablePlacedCell {
        final long roundNumber;
        final RoundOutcome outcome;
        int tieCount;
        boolean playerPair;
        boolean bankerPair;
        final int row;
        final int col;

        MutablePlacedCell(long roundNumber, RoundOutcome outcome, int tieCount, boolean playerPair, boolean bankerPair, int row, int col) {
            this.roundNumber = roundNumber;
            this.outcome = outcome;
            this.tieCount = tieCount;
            this.playerPair = playerPair;
            this.bankerPair = bankerPair;
            this.row = row;
            this.col = col;
        }
    }

    private record EngineOutput(
        List<RoadmapResponse.RoundData> rounds,
        List<RoadmapResponse.BeadCell> beadPlate,
        List<RoadmapResponse.BigRoadColumn> bigRoad,
        List<RoadmapResponse.BigRoadPlacedCell> bigRoadCells,
        int leadingTies,
        List<RoadmapResponse.DerivedPlacedCell> bigEyeBoy,
        List<RoadmapResponse.DerivedPlacedCell> smallRoad,
        List<RoadmapResponse.DerivedPlacedCell> cockroachRoad,
        long playerWins,
        long bankerWins,
        long ties,
        long playerPairCount,
        long bankerPairCount
    ) {}
}
