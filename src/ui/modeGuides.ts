/**
 * The short "how it works" guide behind the ? button on each mode's screen.
 * Numbers come from the game's own constants, so a guide never disagrees with the rules.
 */
import { DIFFICULTY_NAMES } from '../engine/grader';
import { SPEED_EXTENSION_MS, SPEED_MINUTES } from '../game/eventSpeed';
import { WEEKLY_DIFFICULTIES } from '../game/events';
import { DAILY_COINS, LEVEL_CLEAR_COINS, STREAK_COINS, WEEKLY_COINS } from '../game/coins';
import { LEVEL_BOARD_SIZES, LEVEL_COUNT, MAX_EXTRA_MISTAKES } from '../game/levels';
import { STREAK_REWARD_INTERVAL } from '../game/rewards';
import type { IconName } from './controls';

export interface GuidePoint {
  icon: IconName;
  title: string;
  body: string;
}

export interface ModeGuide {
  /** The mode's name, as on its own screen. */
  name: string;
  intro: string;
  points: GuidePoint[];
}

const board = (size: number) => `${size} × ${size}`;
const weeklyStages = WEEKLY_DIFFICULTIES.map((difficulty) => DIFFICULTY_NAMES[difficulty]);

export const MODE_GUIDES = {
  'speed-round': {
    name: 'Speed Round',
    intro: 'Fill in as many squares as you can before the time runs out.',
    points: [
      { icon: 'flash', title: 'A point for every digit', body: 'Tap an empty square, then a digit. Each correct digit scores a point.' },
      { icon: 'close-circle', title: 'Wrong digits', body: 'A digit that does not fit is counted as a mistake and is not placed. It costs no points, but the clock keeps running.' },
      { icon: 'refresh', title: 'Boards keep coming', body: 'Clear a board and the next one appears straight away, so the score can keep climbing.' },
      {
        icon: 'options', title: 'Choose your round',
        body: `Pick a difficulty and a length from ${SPEED_MINUTES[0]} to ${SPEED_MINUTES[SPEED_MINUTES.length - 1]} minutes. Easy uses ${board(LEVEL_BOARD_SIZES.easy)} boards, Medium ${board(LEVEL_BOARD_SIZES.medium)}, Hard and Expert ${board(LEVEL_BOARD_SIZES.hard)}. Every combination keeps its own best score.`,
      },
      { icon: 'time', title: 'Extra time', body: `When the time is up, one optional ad can add ${SPEED_EXTENSION_MS / 1000} seconds. This works once per round.` },
    ],
  },
  daily: {
    name: 'Daily Puzzle',
    intro: 'One new puzzle every day, and a streak for coming back.',
    points: [
      { icon: 'calendar', title: 'A puzzle a day', body: 'Today’s puzzle changes at midnight on your phone’s clock. Solve it to mark the day on your calendar and earn ' + DAILY_COINS + ' coins.' },
      { icon: 'flame', title: 'Build a streak', body: `Solve the puzzle on days in a row to grow your streak. Every ${STREAK_REWARD_INTERVAL}th day in a row earns ${STREAK_COINS} more coins.` },
      { icon: 'bandage', title: 'Missed yesterday?', body: 'If yesterday is the only day you missed, one optional ad repairs it and keeps the streak going.' },
      { icon: 'arrow-undo', title: 'Earlier days', body: 'Tap an earlier date on the calendar to play its puzzle. It fills the calendar but does not count toward the streak.' },
    ],
  },
  weekly: {
    name: 'Weekly Challenge',
    intro: 'Three puzzles a week, and a badge for finishing them all.',
    points: [
      { icon: 'layers', title: 'Three stages', body: `Every week has ${weeklyStages.length} puzzles: ${weeklyStages.slice(0, -1).join(', ')} and ${weeklyStages[weeklyStages.length - 1]}.` },
      { icon: 'lock-open', title: 'One at a time', body: 'Finish a stage to unlock the next one.' },
      { icon: 'ribbon', title: 'Earn the badge', body: `Complete all three stages before the week ends to earn that week’s badge and ${WEEKLY_COINS} coins.` },
      { icon: 'calendar', title: 'A new week', body: 'The week runs from Monday to Sunday. A new challenge is ready every Monday.' },
    ],
  },
  levels: {
    name: 'Levels',
    intro: 'Short puzzles against the clock, one level after another.',
    points: [
      {
        icon: 'grid', title: 'Four tracks',
        body: `Each difficulty has ${LEVEL_COUNT} levels. Easy uses ${board(LEVEL_BOARD_SIZES.easy)} boards, Medium ${board(LEVEL_BOARD_SIZES.medium)}, Hard and Expert ${board(LEVEL_BOARD_SIZES.hard)}.`,
      },
      { icon: 'timer', title: 'Beat the limits', body: 'Every level has a time limit and a mistake limit. Run out of either and the attempt ends.' },
      { icon: 'star', title: 'Earn stars', body: 'Finishing in time earns 1 star. Faster times earn 2 or 3. The times to beat are shown under the level grid.' },
      { icon: 'lock-open', title: 'Unlock the next level', body: `Clearing a level opens the next one. The first clear of each level earns ${LEVEL_CLEAR_COINS} coins.` },
      { icon: 'play-circle', title: 'Out of mistakes or time?', body: `An optional ad adds one more mistake or extra time, each up to ${MAX_EXTRA_MISTAKES} times per level.` },
    ],
  },
  challenges: {
    name: 'Challenges',
    intro: 'Five ways to test yourself beyond a regular game. Each one has its own ? with the details.',
    points: [
      { icon: 'calendar', title: 'Daily Puzzle', body: 'One new puzzle every day. Solve it on days in a row to build a streak.' },
      { icon: 'ribbon', title: 'Weekly Challenge', body: `${weeklyStages.length} puzzles every week, one after another. Finish them all to earn the week’s badge.` },
      { icon: 'people', title: 'Challenge a Friend', body: 'Share a code so a friend gets the same puzzle with the same rules, then compare results.' },
      { icon: 'pencil', title: 'Your Puzzle', body: 'Type in a puzzle from a newspaper or a book and solve it here.' },
      { icon: 'flash', title: 'Speed Round', body: 'Fill in as many squares as you can before the timer runs out.' },
    ],
  },
  challenge: {
    name: 'Challenge a Friend',
    intro: 'Play the same puzzle as a friend and compare results.',
    points: [
      { icon: 'create', title: 'Create a challenge', body: 'Choose a puzzle and its rules. The game gives you a challenge code for it.' },
      { icon: 'share-social', title: 'Share the code', body: 'Send the code to a friend. Anyone who enters it gets the same puzzle with the same rules.' },
      { icon: 'key', title: 'Got a code?', body: 'Type or paste it under “Enter a code” to preview the challenge, then play.' },
      { icon: 'podium', title: 'Compare results', body: 'Finish a challenge to share your result. Your recent results are listed at the bottom of the screen.' },
    ],
  },
  custom: {
    name: 'Your Puzzle',
    intro: 'Type in a puzzle from a newspaper or a book and solve it here.',
    points: [
      { icon: 'pencil', title: 'Copy the puzzle', body: 'Tap a cell, then a digit. Tap the same digit again to empty the cell.' },
      { icon: 'alert-circle', title: 'Clashes are marked', body: 'A digit that repeats in a row, column or box is marked, so a typing slip is easy to spot.' },
      { icon: 'checkmark-done', title: 'Check and play', body: 'A puzzle needs at least 17 digits and exactly one solution. If something is wrong, the message says what to fix.' },
      { icon: 'play', title: 'Then it plays as usual', body: 'Your puzzle opens as a normal game with checking, notes and hints. It takes the place of your current Play Now puzzle.' },
    ],
  },
} satisfies Record<string, ModeGuide>;

export type HelpTopic = keyof typeof MODE_GUIDES;

export function isHelpTopic(value: unknown): value is HelpTopic {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(MODE_GUIDES, value);
}
