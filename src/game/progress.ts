/**
 * What the Your Progress screen shows, worked out from saved data: where the player stands
 * in Levels, how far along each variant is, and a few labels.
 */
import { DIFFICULTIES, DIFFICULTY_NAMES, type Difficulty } from '../engine/grader';
import type { Completion } from '../storage/repository';
import { alternatePuzzleCount, getAlternatePuzzle, isAlternateComplete, loadAlternateProgress } from './alternate';
import { TECHNIQUE_PACKS } from './learning';
import { nextLevel, totalStars } from './levels';
import type { VariantMode } from './variantGuides';

export interface LevelPosition {
  /** The track the player is on. */
  difficulty: Difficulty;
  /** The next level to clear on that track, or null once every level of every track is cleared. */
  next: number | null;
  /** Levels cleared, levels that exist and stars earned, across all tracks. */
  cleared: number;
  total: number;
  stars: number;
}

/**
 * Where the player stands in Levels. The track is the one with a level in play; failing
 * that, the one cleared most recently; failing that, the first with a level left to clear.
 */
export function levelPosition(
  levelStars: Record<Difficulty, readonly number[]>,
  playing: Difficulty | null,
  lastCleared: Difficulty | null,
): LevelPosition {
  const open = (difficulty: Difficulty | null): difficulty is Difficulty => difficulty !== null && nextLevel(levelStars[difficulty]) !== null;
  const difficulty = open(playing) ? playing : open(lastCleared) ? lastCleared
    : DIFFICULTIES.find(open) ?? DIFFICULTIES[DIFFICULTIES.length - 1];
  const all = DIFFICULTIES.flatMap((track) => levelStars[track]);
  return {
    difficulty,
    next: nextLevel(levelStars[difficulty]),
    cleared: all.filter((earned) => earned > 0).length,
    total: all.length,
    stars: totalStars(all),
  };
}

/** Play time in hours and minutes: "6h 24m", "24m", "<1m" or "0m". */
export function formatPlayTime(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return ms > 0 ? '<1m' : '0m';
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

export interface VariantPosition {
  mode: VariantMode;
  /** The puzzle the player is on, counting from 1. */
  puzzle: number;
  count: number;
  /** A digit has been entered, or an earlier puzzle has been passed. */
  started: boolean;
  /** The puzzle the player is on is finished. */
  solved: boolean;
  /** How far through the set, from 0 to 1. */
  progress: number;
}

/** How far a variant's set of puzzles has been played, from that variant's saved game. */
export function variantPosition(mode: VariantMode, saved: unknown): VariantPosition {
  const { index, progress } = loadAlternateProgress(mode, saved);
  const puzzle = getAlternatePuzzle(mode, index);
  const count = alternatePuzzleCount(mode);
  const solved = isAlternateComplete(puzzle, progress);
  return {
    mode,
    puzzle: index + 1,
    count,
    started: index > 0 || progress.values.some((value, cell) => value !== puzzle.givens[cell]),
    solved,
    progress: (index + (solved ? 1 : 0)) / count,
  };
}

/** A short name for a finished game, for the list of recent games: "Level 12 · Easy". */
export function gameLabel(completion: Completion): string {
  const { slot, level, techniquePack } = completion;
  const kind = slot === 'level' && level ? `Level ${level}`
    : slot === 'daily' ? 'Daily Puzzle'
      : slot === 'weekly' ? 'Weekly Challenge'
        : slot === 'challenge' ? 'Challenge'
          : techniquePack ? `${TECHNIQUE_PACKS[techniquePack].title} practice`
            : 'Classic';
  return `${kind} · ${DIFFICULTY_NAMES[completion.difficulty]}`;
}
