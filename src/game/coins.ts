/**
 * The coin economy: what earns coins, what they buy, and how a wallet entry is named.
 * One balance pays for hints, extra undos and board themes. Pure rules only; storage
 * records every change.
 */
import { DIFFICULTY_NAMES, type Difficulty } from '../engine/grader';
import { freeUndosLeft, type Session } from './session';
import { FREE_BOARD_THEMES, isBoardTheme, type BoardTheme } from './settings';

/** Paid once to every player, the first time the game opens. */
export const STARTING_COINS = 40;
/** Paid for the first clear of each level. */
export const LEVEL_CLEAR_COINS = 5;
/** Paid for finishing a day's Daily Puzzle on time. */
export const DAILY_COINS = 10;
/** Paid for every seventh day in a row of Daily Puzzles. */
export const STREAK_COINS = 15;
/** Paid once a week, when all three stages of the Weekly Challenge are solved. */
export const WEEKLY_COINS = 30;

export const HINT_COST = 10;
export const UNDO_COST = 5;
/** Undos a Play Now game allows before an extra undo is needed. */
export const FREE_UNDOS = 3;

/** The id under which the starting coins are recorded, so they are paid only once. */
export const WELCOME_GRANT = 'welcome';
/** Prefix of the id recorded when a board theme is bought. */
export const THEME_GRANT = 'theme:';

/** What the player holds: coins, and hints and extra undos bought ahead of time. */
export interface Wallet {
  coins: number;
  hints: number;
  undos: number;
}

export const EMPTY_WALLET: Wallet = { coins: 0, hints: 0, undos: 0 };

/**
 * What the next undo in a game costs: nothing where undo is not limited or free ones are
 * left, then an extra undo bought ahead of time, then coins. `none` means it cannot be paid for.
 */
export type UndoPayment = 'unlimited' | 'free' | 'stock' | 'coins' | 'none';

export function undoPayment(session: Pick<Session, 'slot' | 'undosUsed'>, wallet: Pick<Wallet, 'coins' | 'undos'>): UndoPayment {
  const free = freeUndosLeft(session, FREE_UNDOS);
  if (free === null) return 'unlimited';
  if (free > 0) return 'free';
  if (wallet.undos > 0) return 'stock';
  return wallet.coins >= UNDO_COST ? 'coins' : 'none';
}

export type PaidTheme = Exclude<BoardTheme, 'charcoal' | 'light' | 'contrast'>;

/** Coins that unlock each board theme for good. The three free themes are not listed. */
export const THEME_PRICES: Record<PaidTheme, number> = {
  midnight: 180,
  slate: 200,
  sand: 220,
  forest: 250,
  mint: 280,
  amber: 300,
  ocean: 350,
  arctic: 400,
  lavender: 450,
  rose: 600,
  sakura: 700,
  emerald: 800,
  sunset: 900,
  royal: 1200,
  aurora: 1500,
};

/** Themes from this price up are sold as premium. */
export const PREMIUM_FROM = 600;

/** The price of a theme, or 0 for the free ones. */
export function themePrice(theme: BoardTheme): number {
  return FREE_BOARD_THEMES.includes(theme) ? 0 : THEME_PRICES[theme as PaidTheme];
}

export const isPremiumTheme = (theme: BoardTheme): boolean => themePrice(theme) >= PREMIUM_FROM;

/** One line of the wallet's history. */
export interface WalletEntry {
  type: 'earn' | 'spend';
  /** The reward id of an earning, or the kind of a spend. */
  ref: string;
  amount: number;
  at: number;
}

const SPEND_NAMES: Record<string, string> = {
  hint: 'Hint used',
  undo: 'Extra undo used',
  'buy-hint': 'Hint bought',
  'buy-undo': 'Extra undo bought',
};

/** What a wallet entry is shown as. `themeName` gives a theme's display name. */
export function walletEntryLabel({ type, ref }: Pick<WalletEntry, 'type' | 'ref'>, themeName: (theme: BoardTheme) => string): string {
  const [kind, ...rest] = ref.split(':');
  if (type === 'spend') {
    if (kind === 'theme' && isBoardTheme(rest[0])) return `${themeName(rest[0])} theme`;
    return SPEND_NAMES[ref] ?? 'Coins spent';
  }
  if (ref === WELCOME_GRANT) return 'Welcome gift';
  if (kind === 'daily') return 'Daily Puzzle';
  if (kind === 'streak') return 'Daily streak bonus';
  if (kind === 'weekly') return 'Weekly Challenge';
  if (kind === 'level' && rest.length === 2) return `Level ${rest[1]} · ${DIFFICULTY_NAMES[rest[0] as Difficulty] ?? rest[0]}`;
  if (kind === 'achievement') return 'Achievement badge';
  // Rewards the game paid before coins replaced hint credits.
  if (kind === 'player-level') return `Player level ${rest[0]}`;
  if (kind === 'gift') return 'Daily gift';
  if (kind === 'double') return 'Doubled reward';
  // An ad attempt has a random id of its own.
  return 'Rewarded ad';
}

/** A balance short enough to fit inside a shortcut button: 950, 1.2k, 12k, 1.2M. */
export function shortCoins(coins: number): string {
  const value = Math.max(0, Math.floor(coins));
  const short = (n: number, unit: string) => `${n < 10 ? Math.floor(n * 10) / 10 : Math.floor(n)}${unit}`;
  if (value < 1000) return String(value);
  if (value < 1_000_000) return short(value / 1000, 'k');
  return short(value / 1_000_000, 'M');
}
