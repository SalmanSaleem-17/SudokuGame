/**
 * Decides what a hint request costs. Pure logic; the payment itself happens in the
 * repository transaction that also stores the explanation.
 */
import { HintResult, computeHint } from '../engine/hints';
import { HINT_COST, type Wallet } from './coins';
import { Session, StoredHint, boardKey } from './session';

/** A game's free hint, then a hint bought ahead of time, then coins on the spot. */
export type HintPayment = 'free' | 'stock' | 'coins';

export type HintOffer =
  /** Already revealed for this exact board: free to reopen. */
  | { kind: 'owned'; hint: StoredHint }
  /** A hint exists and can be revealed for this cost. */
  | { kind: 'available'; cost: HintPayment; hint: StoredHint }
  /** A hint exists but the free hint is used, none is in stock and there are too few coins. */
  | { kind: 'needCoins' }
  | Extract<HintResult, { kind: 'blocked' | 'none' | 'complete' }>;

export function evaluateHint(session: Session, wallet: Pick<Wallet, 'coins' | 'hints'>): HintOffer {
  const key = boardKey(session.values);
  if (session.hint && session.hint.boardKey === key) return { kind: 'owned', hint: session.hint };
  const result = computeHint(session.values, session.solution);
  if (result.kind !== 'steps') return result;
  const hint = { boardKey: key, result };
  if (!session.freeHintUsed) return { kind: 'available', cost: 'free', hint };
  if (wallet.hints > 0) return { kind: 'available', cost: 'stock', hint };
  if (wallet.coins >= HINT_COST) return { kind: 'available', cost: 'coins', hint };
  return { kind: 'needCoins' };
}

/** How many more hints this game can show: its free one, those in stock, and those the coins would buy. */
export function hintsAvailable(session: Pick<Session, 'freeHintUsed'>, wallet: Pick<Wallet, 'coins' | 'hints'>): number {
  return Number(!session.freeHintUsed) + wallet.hints + Math.floor(wallet.coins / HINT_COST);
}

/** The session after a hint is revealed. The free allowance is consumed only here. */
export function withHintRevealed(session: Session, hint: StoredHint, cost: HintPayment): Session {
  return {
    ...session,
    hint,
    hintsUsed: session.hintsUsed + 1,
    freeHintUsed: cost === 'free' ? true : session.freeHintUsed,
  };
}
