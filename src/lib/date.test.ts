// Calendar helpers shared by the greeting, the file times and the quote of the day.
import { localDayNumber } from '@/lib/date';

describe('localDayNumber', () => {
  it('is the same all day and one more the next day', () => {
    expect(localDayNumber(new Date(2026, 10, 13, 0, 0))).toBe(localDayNumber(new Date(2026, 10, 13, 23, 59)));
    expect(localDayNumber(new Date(2026, 10, 14, 0, 0)) - localDayNumber(new Date(2026, 10, 13, 23, 59))).toBe(1);
  });

  it('counts days since 1970-01-01', () => {
    expect(localDayNumber(new Date(1970, 0, 1, 12))).toBe(0);
    expect(localDayNumber(new Date(1970, 0, 2, 0))).toBe(1);
  });
});
