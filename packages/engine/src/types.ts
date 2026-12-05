import type { BattleStage, ColorId, GamePhase, GameSettings, TopicId, WaveEvent } from '@tb/shared';

export type Rng = () => number;

export interface Question {
  id: string;
  text: string;
  correct: string;
  wrong: [string, string, string];
}

// Sudden death questions follow the round's topic.
export interface DeathQuestion extends Question {
  topic: TopicId;
}

export interface QuestionSet {
  id: string;
  topic: TopicId;
  questions: Question[];
}

export interface QuestionBank {
  sets: QuestionSet[];
  death: DeathQuestion[];
}

export interface ServedQuestion {
  id: string;
  text: string;
  options: string[];
  correct: number;
}

export interface Tile {
  id: number;
  q: number;
  r: number;
  owner: string;
  decor: number;
}

export interface Side {
  id: string;
  name: string;
  color: ColorId;
  memberIds: string[];
  isTeam: boolean;
  namerId: string | null;
  named: boolean;
  eliminated: boolean;
}

export interface Player {
  id: string;
  name: string;
  sideId: string;
  credits: number;
  inventory: string[];
  roundsPlayed: number;
  // Opponents faced since this player's history last cleared (rule 3).
  played: string[];
  setsPlayed: string[];
  deathPlayed: string[];
  // The round this player is spectating, if any.
  watching: number | null;
  // Includes sudden death. No answer in time counts as wrong.
  correct: number;
  wrong: number;
  answered: number;
  roundsWon: number;
  tilesCaptured: number;
  connected: boolean;
  left: boolean;
}

export interface Battle {
  id: number;
  a: string;
  b: string;
  setId: string;
  // The set's topic, shown by the raffle before the round. Sudden death questions share it.
  topic: TopicId;
  questionIndex: number;
  sudden: boolean;
  suddenCount: number;
  scoreA: number;
  scoreB: number;
  stage: BattleStage;
  current: ServedQuestion | null;
  answerA: number | null;
  answerB: number | null;
  // Wrong answers each player paid to remove from the current question.
  removedA: number[];
  removedB: number[];
  winner: string | null;
  finishOrder: number | null;
  forfeit: boolean;
}

export interface GameState {
  phase: GamePhase;
  settings: GameSettings;
  sides: Side[];
  players: Player[];
  tiles: Tile[];
  wave: number;
  completedWaves: number;
  // Hexagons a loss costs in the current wave, or the next one during the break.
  cost: number;
  // Set during the break when the wave just finished left the cost higher.
  costRose: boolean;
  battles: Battle[];
  sittingOut: string[];
  lastWave: WaveEvent[];
  winnerSide: string | null;
  setUse: Record<string, number>;
  deathUse: Record<string, number>;
  nextBattleId: number;
  finishCounter: number;
}
