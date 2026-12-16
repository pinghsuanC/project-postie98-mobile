// Calendar helpers shared by Home's greeting, the file times and the quote of the day.

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The date's local calendar day as a whole number (days since 1970-01-01), counted from the
 * local year, month and day, so DST and time zones never move a day boundary off midnight.
 */
export function localDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS);
}
