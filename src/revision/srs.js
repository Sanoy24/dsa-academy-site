// SM-2 spaced repetition (Wozniak, 1987), with four grades in place of SM-2's 0–5 scale.
// Pure functions, no storage: progress.rateCard() saves what schedule() returns.

/** @typedef {{ ef: number, reps: number, interval: number, due: number, at: number }} CardState */

export const GRADES = [
  { id: 'again', label: 'Again', q: 2 },   // did not recall
  { id: 'hard', label: 'Hard', q: 3 },     // recalled with real effort
  { id: 'good', label: 'Good', q: 4 },     // recalled after a moment
  { id: 'easy', label: 'Easy', q: 5 },     // instant
];

const START_EF = 2.5, MIN_EF = 1.3;

/** Local midnight `days` days from `now`, so a card is due for the whole of its day. */
export function dayStart(now, days) {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/**
 * The next state of a card. A lapse (q < 3) starts the intervals over; otherwise they run
 * 1 day, 6 days, then previous × ease. Ease drifts down on hard recalls and up on easy ones.
 * @param {CardState|null} card @param {number} q 0–5 @returns {CardState}
 */
export function schedule(card, q, now = Date.now()) {
  const ef = Math.max(MIN_EF, (card?.ef ?? START_EF) + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  const reps = q < 3 ? 0 : (card?.reps ?? 0) + 1;
  const interval = reps <= 1 ? 1 : reps === 2 ? 6 : Math.round((card?.interval ?? 6) * ef);
  return { ef: Math.round(ef * 100) / 100, reps, interval, due: dayStart(now, interval), at: now };
}

export const isDue = (card, now = Date.now()) => card.due <= now;

export const intervalLabel = (days) => days === 1 ? '1 day' : days < 45 ? `${days} days` : days < 365 ? `${Math.round(days / 30)} months` : `${(days / 365).toFixed(1)} years`;
