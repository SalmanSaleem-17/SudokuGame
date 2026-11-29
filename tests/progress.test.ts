import { describe, expect, it } from 'vitest';

import type { Difficulty } from '../src/engine/grader';
import { applyAlternateInput, createAlternateProgress, getAlternatePuzzle } from '../src/game/alternate';
import { LEVEL_COUNT } from '../src/game/levels';
import { formatPlayTime, gameLabel, levelPosition, variantPosition } from '../src/game/progress';
import type { Completion } from '../src/storage/repository';

/** Level stars with the first `cleared` levels of each track cleared with one star. */
function stars(cleared: Partial<Record<Difficulty, number>>): Record<Difficulty, number[]> {
  const track = (count = 0) => Array.from({ length: LEVEL_COUNT }, (_, index) => (index < count ? 1 : 0));
  return { easy: track(cleared.easy), medium: track(cleared.medium), hard: track(cleared.hard), expert: track(cleared.expert) };
}

describe('level position', () => {
  it('starts a new player at level 1 of the first track', () => {
    expect(levelPosition(stars({}), null, null)).toEqual({ difficulty: 'easy', next: 1, cleared: 0, total: LEVEL_COUNT * 4, stars: 0 });
  });

  it('follows the track in play, then the track cleared last', () => {
    const progress = stars({ easy: 11, medium: 3 });
    expect(levelPosition(progress, 'medium', 'easy')).toMatchObject({ difficulty: 'medium', next: 4, cleared: 14, stars: 14 });
    expect(levelPosition(progress, null, 'easy')).toMatchObject({ difficulty: 'easy', next: 12 });
    expect(levelPosition(progress, null, null)).toMatchObject({ difficulty: 'easy', next: 12 });
  });

  it('moves on from a finished track to the first one with a level left', () => {
    const progress = stars({ easy: LEVEL_COUNT, medium: 2 });
    expect(levelPosition(progress, null, 'easy')).toMatchObject({ difficulty: 'medium', next: 3 });
    expect(levelPosition(progress, 'easy', null)).toMatchObject({ difficulty: 'medium', next: 3 });
  });

  it('reports no next level once everything is cleared', () => {
    const all = stars({ easy: LEVEL_COUNT, medium: LEVEL_COUNT, hard: LEVEL_COUNT, expert: LEVEL_COUNT });
    expect(levelPosition(all, null, 'hard')).toMatchObject({ next: null, cleared: LEVEL_COUNT * 4, total: LEVEL_COUNT * 4 });
  });
});

describe('play time', () => {
  it('shows hours and minutes', () => {
    expect(formatPlayTime(0)).toBe('0m');
    expect(formatPlayTime(20_000)).toBe('<1m');
    expect(formatPlayTime(24 * 60_000)).toBe('24m');
    expect(formatPlayTime((6 * 60 + 24) * 60_000 + 30_000)).toBe('6h 24m');
    expect(formatPlayTime(2 * 60 * 60_000)).toBe('2h 0m');
  });
});

describe('variant position', () => {
  it('reads a variant that was never opened as not started', () => {
    expect(variantPosition('thermo', null)).toEqual({ mode: 'thermo', puzzle: 1, count: 6, started: false, solved: false, progress: 0 });
  });

  it('counts a first entry as started, and a finished puzzle as one step of the set', () => {
    const puzzle = getAlternatePuzzle('kropki', 0);
    const empty = puzzle.givens.indexOf(0);
    const played = applyAlternateInput(puzzle, createAlternateProgress(puzzle), empty, puzzle.solution[empty], false, false);
    expect(variantPosition('kropki', played)).toMatchObject({ puzzle: 1, started: true, solved: false, progress: 0 });

    const solved = puzzle.givens.reduce((progress, given, cell) => given
      ? progress : applyAlternateInput(puzzle, progress, cell, puzzle.solution[cell], false, false), createAlternateProgress(puzzle));
    expect(variantPosition('kropki', solved)).toMatchObject({ puzzle: 1, started: true, solved: true, progress: 1 / 6 });
  });

  it('places a later puzzle part-way through the set even before a digit is entered', () => {
    const fresh = createAlternateProgress(getAlternatePuzzle('sandwich', 3));
    expect(variantPosition('sandwich', fresh)).toMatchObject({ puzzle: 4, count: 6, started: true, solved: false, progress: 0.5 });
  });
});

describe('recent game labels', () => {
  const game = (overrides: Partial<Completion>): Completion => ({
    sessionId: 's', slot: 'classic', puzzleId: 'p', difficulty: 'medium', dateKey: null, challengeCode: null,
    timeMs: 1000, mistakes: 0, hints: 0, completedAt: 0, ...overrides,
  });

  it('names each kind of game with its difficulty', () => {
    expect(gameLabel(game({}))).toBe('Classic · Medium');
    expect(gameLabel(game({ slot: 'mini', difficulty: 'easy' }))).toBe('Classic · Easy');
    expect(gameLabel(game({ slot: 'level', level: 12, difficulty: 'easy' }))).toBe('Level 12 · Easy');
    expect(gameLabel(game({ slot: 'daily', dateKey: '2026-11-29' }))).toBe('Daily Puzzle · Medium');
    expect(gameLabel(game({ slot: 'weekly', difficulty: 'hard' }))).toBe('Weekly Challenge · Hard');
    expect(gameLabel(game({ slot: 'challenge', challengeCode: 'X' }))).toBe('Challenge · Medium');
    expect(gameLabel(game({ slot: 'technique', techniquePack: 'pairs', difficulty: 'hard' }))).toBe('Pairs practice · Hard');
  });
});
