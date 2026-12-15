import type { Player } from "./grouping";

export type CourtAssignment = {
  courtNumber: 1 | 2 | 3;
  players: Player[];
};

export type RotationRound = {
  roundNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  timeLabel: string;
  courts: CourtAssignment[];
  /** 本輪所有輪休者；12 人既有排程維持未設定。 */
  restingPlayers?: Player[];
  /** 相容既有 13 人顯示與測試的第一位輪休者。 */
  restingPlayer?: Player;
};

export type RotationSchedule = {
  rounds: RotationRound[];
  repeatPartnerCount: number;
  minimumCourtVariety: number;
  mode?: "doubles-rotation" | "singles" | "small-group";
  smallGroupPlayerCount?: 3 | 4 | 5 | 6 | 7;
};

export interface RotationStrategy {
  createSchedule(players: Player[], variation: number): RotationSchedule;
}

const TIME_LABELS = [
  "09:00 — 09:18",
  "09:20 — 09:38",
  "09:40 — 09:58",
  "10:00 — 10:18",
  "10:20 — 10:38",
  "10:40 — 10:58",
  "11:00 — 11:18",
];

const COURT_PLAYER_INDEXES = [
  [
    [2, 1, 0, 5],
    [3, 9, 6, 8],
    [10, 11, 4, 7],
  ],
  [
    [6, 7, 0, 1],
    [9, 5, 4, 3],
    [11, 8, 2, 10],
  ],
  [
    [11, 8, 4, 6],
    [7, 2, 10, 5],
    [9, 0, 3, 1],
  ],
  [
    [9, 10, 7, 3],
    [1, 0, 11, 8],
    [5, 2, 4, 6],
  ],
] as const;

function rotatePlayers(players: Player[], variation: number) {
  const offset = players.length === 0 ? 0 : (variation * 3) % players.length;
  return players.map((_, index) => players[(index + offset) % players.length]);
}

function buildRounds(players: Player[]): RotationRound[] {
  return COURT_PLAYER_INDEXES.map((roundCourts, roundIndex) => {
    const courts: CourtAssignment[] = roundCourts.map((playerIndexes, courtIndex) => ({
      courtNumber: (courtIndex + 1) as CourtAssignment["courtNumber"],
      players: playerIndexes.map((playerIndex) => players[playerIndex]),
    }));

    return {
      roundNumber: (roundIndex + 1) as RotationRound["roundNumber"],
      timeLabel: TIME_LABELS[roundIndex],
      courts,
    };
  });
}

function getRestCount(playerCount: number) {
  if (playerCount <= 8 || playerCount === 12) return 0;
  if (playerCount >= 9 && playerCount <= 11) return playerCount - 8;
  if (playerCount >= 12 && playerCount <= 16) return playerCount - 12;
  return 0;
}

export function createSmartRotationSchedule(
  players: Player[],
  variation: number,
  firstRestingPlayerId?: string,
): RotationSchedule {
  if (players.length < 8 || players.length > 16) {
    throw new Error("智慧輪轉排程需要 8 至 16 位已報到球員。");
  }

  if (players.length === 12) return demoRotationStrategy.createSchedule(players, variation);

  const restCount = getRestCount(players.length);
  const selectedRestingIndex = firstRestingPlayerId
    ? players.findIndex((player) => player.id === firstRestingPlayerId)
    : (variation * Math.max(restCount, 1)) % players.length;

  if (firstRestingPlayerId && selectedRestingIndex < 0) {
    throw new Error("第一輪輪休球員必須存在於正式名單中。");
  }

  const rounds: RotationRound[] = TIME_LABELS.slice(0, 4).map((timeLabel, roundIndex) => {
    const restingPlayers = Array.from(
      { length: restCount },
      (_, restIndex) => players[(selectedRestingIndex + roundIndex * restCount + restIndex) % players.length],
    );
    const restingPlayerIds = new Set(restingPlayers.map((player) => player.id));
    const activePlayers = players.filter((player) => !restingPlayerIds.has(player.id));
    const rotatedPlayers = rotatePlayers(activePlayers, variation + roundIndex);
    const courts: CourtAssignment[] = Array.from({ length: activePlayers.length / 4 }, (_, courtIndex) => ({
      courtNumber: (courtIndex + 1) as CourtAssignment["courtNumber"],
      players: rotatedPlayers.slice(courtIndex * 4, courtIndex * 4 + 4),
    }));

    return {
      roundNumber: (roundIndex + 1) as RotationRound["roundNumber"],
      timeLabel,
      courts,
      ...(restingPlayers.length > 0 ? { restingPlayers, restingPlayer: restingPlayers[0] } : {}),
    };
  });

  return {
    rounds,
    repeatPartnerCount: calculateRepeatPartners(rounds),
    minimumCourtVariety: calculateMinimumCourtVariety(rounds, players),
  };
}

export type SmallGroupRule = {
  playerCount: 3 | 4 | 5 | 6 | 7;
  rounds: number;
  restCount: number;
};

export const SMALL_GROUP_RULES: Record<3 | 4 | 5 | 6 | 7, SmallGroupRule> = {
  3: { playerCount: 3, rounds: 3, restCount: 1 },
  4: { playerCount: 4, rounds: 3, restCount: 0 },
  5: { playerCount: 5, rounds: 5, restCount: 1 },
  6: { playerCount: 6, rounds: 3, restCount: 2 },
  7: { playerCount: 7, rounds: 7, restCount: 3 },
};

function pairKey(first: Player, second: Player) {
  return [first.id, second.id].sort().join("-");
}

function generatePairings(players: Player[]): Player[][][] {
  if (players.length === 0) return [[]];
  const first = players[0];
  return players.slice(1).flatMap((second, index) =>
    generatePairings([...players.slice(1, index + 1), ...players.slice(index + 2, players.length)]).map((rest) => [
      [first, second],
      ...rest,
    ]),
  );
}

function pairSkillDifference(pairing: Player[][]) {
  const average = (pair: Player[]) => pair.reduce((sum, player) => sum + player.skillLevel, 0) / pair.length;
  return Math.abs(average(pairing[0]) - average(pairing[1]));
}

function rotateFrom<T>(items: T[], start: number) {
  return items.map((_, index) => items[(index + start) % items.length]);
}

/** 3–7 人固定一面球場的小團體排程；每場均為 1v1 或 2v2。 */
export function createSmallGroupRotationSchedule(
  players: Player[],
  variation = 0,
  firstRestingPlayerId?: string,
): RotationSchedule {
  if (players.length < 3 || players.length > 7) {
    throw new Error("小團體排程需要 3 至 7 位已報到球員。");
  }
  const rule = SMALL_GROUP_RULES[players.length as 3 | 4 | 5 | 6 | 7];
  const selectedIndex = firstRestingPlayerId
    ? players.findIndex((player) => player.id === firstRestingPlayerId)
    : 0;
  if (selectedIndex < 0) throw new Error("第一輪輪休球員必須存在於正式名單中。");

  if (players.length === 3) {
    const ordered = rotateFrom(players, selectedIndex);
    const rounds: RotationRound[] = ordered.map((restingPlayer, roundIndex) => {
      const active = ordered.filter((player) => player.id !== restingPlayer.id);
      return {
        roundNumber: (roundIndex + 1) as RotationRound["roundNumber"],
        timeLabel: TIME_LABELS[roundIndex],
        courts: [{ courtNumber: 1 as const, players: active }],
        restingPlayers: [restingPlayer],
        restingPlayer,
      };
    });
    return {
      rounds,
      repeatPartnerCount: 0,
      minimumCourtVariety: 1,
      mode: "small-group",
      smallGroupPlayerCount: 3,
    };
  }

  const restCount = rule.restCount;
  const roundsPlayers = Array.from({ length: rule.rounds }, (_, roundIndex) => {
    const restingPlayers = Array.from(
      { length: restCount },
      (_, restIndex) => players[(selectedIndex + roundIndex * restCount + restIndex) % players.length],
    );
    const restingIds = new Set(restingPlayers.map((player) => player.id));
    return {
      restingPlayers,
      activePlayers: players.filter((player) => !restingIds.has(player.id)),
    };
  });

  const options = roundsPlayers.map(({ activePlayers }) =>
    generatePairings(activePlayers).sort((first, second) => pairSkillDifference(first) - pairSkillDifference(second)),
  );
  let best: { pairings: Player[][][]; score: number; signature: string } | null = null;
  const usedPartners = new Set<string>();
  const selected: Player[][][] = [];

  const search = (roundIndex: number, score: number) => {
    if (roundIndex === options.length) {
      const signature = selected.flat().flat().map((player) => player.id).join("-");
      if (!best || score < best.score || (score === best.score && signature < best.signature)) {
        best = { pairings: selected.map((round) => round.map((pair) => [...pair])), score, signature };
      }
      return;
    }
    for (const pairing of options[roundIndex]) {
      const keys = pairing.map(([first, second]) => pairKey(first, second));
      if (keys.some((key) => usedPartners.has(key))) continue;
      keys.forEach((key) => usedPartners.add(key));
      selected.push(pairing);
      search(roundIndex + 1, score + pairSkillDifference(pairing));
      selected.pop();
      keys.forEach((key) => usedPartners.delete(key));
    }
  };
  search(0, 0);
  if (!best) throw new Error("無法產生符合不重複隊友條件的小團體排程。");

  const rounds: RotationRound[] = roundsPlayers.map(({ restingPlayers }, roundIndex) => ({
    roundNumber: (roundIndex + 1) as RotationRound["roundNumber"],
    timeLabel: TIME_LABELS[roundIndex],
    courts: [{ courtNumber: 1 as const, players: best!.pairings[roundIndex].flat() }],
    ...(restingPlayers.length > 0 ? { restingPlayers, restingPlayer: restingPlayers[0] } : {}),
  }));

  return {
    rounds,
    repeatPartnerCount: calculateRepeatPartners(rounds),
    minimumCourtVariety: 1,
    mode: "small-group",
    smallGroupPlayerCount: players.length as 4 | 5 | 6 | 7,
  };
}

/** 方案 A：兩位已報到球員進行一場 1v1 正式單打；不改變多人四輪規則。 */
export function createSinglesRotationSchedule(players: Player[]): RotationSchedule {
  if (players.length !== 2) throw new Error("單打排程需要剛好 2 位已報到球員。");
  const round: RotationRound = {
    roundNumber: 1,
    timeLabel: TIME_LABELS[0],
    courts: [{ courtNumber: 1, players: [...players] }],
  };
  return { rounds: [round], repeatPartnerCount: 0, minimumCourtVariety: 1, mode: "singles" };
}

export function createThirteenPlayerRotationSchedule(players: Player[], firstRestingPlayerId: string, variation: number): RotationSchedule {
  if (players.length !== 13) throw new Error("13 人輪休排程需要剛好 13 位球員。");
  return createSmartRotationSchedule(players, variation, firstRestingPlayerId);
}

function calculateRepeatPartners(rounds: RotationRound[]) {
  const pairCounts = new Map<string, number>();
  rounds.forEach((round) => {
    round.courts.forEach((court) => {
      for (let first = 0; first < court.players.length; first += 1) {
        for (let second = first + 1; second < court.players.length; second += 1) {
          const pair = [court.players[first].id, court.players[second].id].sort().join("-");
          pairCounts.set(pair, (pairCounts.get(pair) ?? 0) + 1);
        }
      }
    });
  });
  return [...pairCounts.values()].reduce((total, count) => total + Math.max(0, count - 1), 0);
}

function calculateMinimumCourtVariety(rounds: RotationRound[], players: Player[]) {
  return Math.min(
    ...players.map((player) => {
      const courts = new Set<number>();
      rounds.forEach((round) => round.courts.forEach((court) => {
        if (court.players.some((candidate) => candidate.id === player.id)) courts.add(court.courtNumber);
      }));
      return courts.size;
    }),
  );
}

export const demoRotationStrategy: RotationStrategy = {
  createSchedule(players, variation) {
    if (players.length !== 12) throw new Error("示範輪轉需要剛好 12 位球員。");
    const rotatedPlayers = rotatePlayers(players, variation);
    const rounds = buildRounds(rotatedPlayers);
    return {
      rounds,
      repeatPartnerCount: calculateRepeatPartners(rounds),
      minimumCourtVariety: calculateMinimumCourtVariety(rounds, rotatedPlayers),
    };
  },
};
