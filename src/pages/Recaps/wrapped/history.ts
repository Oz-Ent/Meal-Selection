import type {
  SelectionItemType,
  UserWeeklyHistoryItem,
} from '../../../api/Services/MealSelectionServices';
import type { MealRef } from './mealImages';

/* ------------------------------------------------------------------
 * Turns a year of weekly selections into the facts the extra Wrapped scenes need:
 * every plate with its photo, weekday favourites, a calendar, streaks and calories.
 * ------------------------------------------------------------------ */

export const WEEKDAY_KEYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY'] as const;
export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'] as const;
export const WEEKDAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] as const;
export const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;
export const MONTH_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export interface HistoryMeal extends MealRef {
  name: string;
  calories: number | null;
}

export interface HistoryDay {
  /** UTC midnight of the day */
  date: Date;
  /** 0 = Monday … 4 = Friday */
  weekday: number;
  type: SelectionItemType;
  meal: HistoryMeal | null;
}

export interface MealTally {
  key: string;
  meal: HistoryMeal;
  count: number;
  first: Date;
  last: Date;
}

export interface WeekdayFavourite {
  weekday: number;
  plates: number;
  top: MealTally | null;
}

export interface MonthSummary {
  month: number;
  plates: number;
  top: MealTally | null;
}

export interface HistoryInsights {
  year: number;
  days: HistoryDay[];
  plates: number;
  tallies: MealTally[];
  weekdays: WeekdayFavourite[];
  months: MonthSummary[];
  firstPlate: HistoryDay | null;
  lastPlate: HistoryDay | null;
  longestStreak: number;
  skipped: number;
  holidays: number;
  calories: number;
  busiestMonth: MonthSummary | null;
}

/** Monday of an ISO week, at UTC midnight. */
export function isoWeekMonday(year: number, week: number): Date {
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Weekday = jan4.getUTCDay() || 7;
  return new Date(Date.UTC(year, 0, 4 - jan4Weekday + 1 + (week - 1) * 7));
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function formatDay(date: Date): string {
  return `${date.getUTCDate()} ${MONTH_SHORT[date.getUTCMonth()]}`;
}

function mealKey(meal: HistoryMeal): string {
  return meal.id ? `id:${meal.id}` : `name:${meal.name.trim().toLowerCase()}`;
}

function tallyBy(days: HistoryDay[]): MealTally[] {
  const map = new Map<string, MealTally>();
  for (const day of days) {
    if (day.type !== 'MEAL' || !day.meal) continue;
    const key = mealKey(day.meal);
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      if (day.date < existing.first) existing.first = day.date;
      if (day.date > existing.last) existing.last = day.date;
      // Prefer whichever record actually carries a photo
      if (!existing.meal.imageUrl && day.meal.imageUrl) existing.meal = day.meal;
    } else {
      map.set(key, { key, meal: day.meal, count: 1, first: day.date, last: day.date });
    }
  }
  return [...map.values()].sort(
    (a, b) => b.count - a.count || a.first.getTime() - b.first.getTime(),
  );
}

export function buildHistoryInsights(
  weeks: UserWeeklyHistoryItem[] | null | undefined,
  year: number,
): HistoryInsights | null {
  if (!Array.isArray(weeks) || weeks.length === 0) return null;

  const days: HistoryDay[] = [];
  const seen = new Set<string>();
  for (const item of weeks) {
    if (!item || item.year !== year || !item.week) continue;
    const monday = isoWeekMonday(item.year, item.week);
    const selections = item.selection?.mealSelections ?? {};
    WEEKDAY_KEYS.forEach((dayKey, weekday) => {
      const entry = selections[dayKey];
      if (!entry) return;
      const date = new Date(monday.getTime() + weekday * DAY_MS);
      const stamp = date.toISOString().slice(0, 10);
      if (seen.has(stamp)) return;
      seen.add(stamp);
      const type: SelectionItemType = entry.selectionType ?? (entry.mealName ? 'MEAL' : 'NO_MEAL');
      const meal: HistoryMeal | null =
        type === 'MEAL' && entry.mealName
          ? {
              id: entry.mealID ?? undefined,
              name: entry.mealName,
              imageUrl: entry.mealImagePath ?? null,
              calories: typeof entry.calories === 'number' ? entry.calories : null,
            }
          : null;
      days.push({ date, weekday, type: meal ? 'MEAL' : type === 'MEAL' ? 'NO_MEAL' : type, meal });
    });
  }
  days.sort((a, b) => a.date.getTime() - b.date.getTime());

  const mealDays = days.filter((d) => d.type === 'MEAL');
  if (mealDays.length === 0) return null;

  const tallies = tallyBy(days);

  const weekdays: WeekdayFavourite[] = WEEKDAY_KEYS.map((_, weekday) => {
    const subset = mealDays.filter((d) => d.weekday === weekday);
    return { weekday, plates: subset.length, top: tallyBy(subset)[0] ?? null };
  });

  const months: MonthSummary[] = MONTH_SHORT.map((_, month) => {
    const subset = mealDays.filter((d) => d.date.getUTCMonth() === month);
    return { month, plates: subset.length, top: tallyBy(subset)[0] ?? null };
  });

  // Longest run of lunches without a skipped day. Holidays don't break it; a gap in the record does.
  let longestStreak = 0;
  let current = 0;
  let previous: HistoryDay | null = null;
  for (const day of days) {
    if (previous) {
      const gapDays = Math.round((day.date.getTime() - previous.date.getTime()) / DAY_MS);
      const nextWorkday = gapDays === 1 || (previous.weekday === 4 && gapDays === 3);
      if (!nextWorkday) current = 0;
    }
    if (day.type === 'MEAL') {
      current += 1;
      longestStreak = Math.max(longestStreak, current);
    } else if (day.type === 'NO_MEAL') {
      current = 0;
    }
    previous = day;
  }

  const busiestMonth = months.reduce<MonthSummary | null>(
    (best, month) => (month.plates > (best?.plates ?? 0) ? month : best),
    null,
  );

  return {
    year,
    days,
    plates: mealDays.length,
    tallies,
    weekdays,
    months,
    firstPlate: mealDays[0] ?? null,
    lastPlate: mealDays[mealDays.length - 1] ?? null,
    longestStreak,
    skipped: days.filter((d) => d.type === 'NO_MEAL').length,
    holidays: days.filter((d) => d.type === 'HOLIDAY').length,
    calories: mealDays.reduce((sum, d) => sum + (d.meal?.calories ?? 0), 0),
    busiestMonth,
  };
}

/* ------------------------------------------------------------------
 * Which extra scenes this person gets
 * ------------------------------------------------------------------ */

export type InsightKind =
  | 'plate-wall'
  | 'this-or-that'
  | 'weekdays'
  | 'calendar'
  | 'fuel'
  | 'first-last';

export interface CountedMeal extends MealRef {
  name: string;
  count: number;
}

export interface ThisOrThatRound {
  left: CountedMeal;
  right: CountedMeal;
}

/** Up to three "which did you order more?" rounds, never two plates with the same count. */
export function buildThisOrThatRounds(meals: CountedMeal[]): ThisOrThatRound[] {
  const sorted = [...meals]
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  // Neighbouring ranks first: close counts make it a real guess
  const candidates: Array<[number, number]> = [
    [1, 2],
    [0, 1],
    [2, 3],
    [3, 4],
    [0, 3],
    [1, 4],
    [2, 5],
  ];
  const rounds: ThisOrThatRound[] = [];
  const used = new Set<string>();
  for (const [a, b] of candidates) {
    if (rounds.length === 3) break;
    const first = sorted[a];
    const second = sorted[b];
    if (!first || !second || first.count === second.count) continue;
    if (first.name.toLowerCase() === second.name.toLowerCase()) continue;
    const id = `${first.name}|${second.name}`;
    if (used.has(id)) continue;
    used.add(id);
    // Alternate sides so the right answer isn't always on the left
    rounds.push(
      rounds.length % 2 === 0 ? { left: second, right: first } : { left: first, right: second },
    );
  }
  return rounds;
}

export function countedMealsFrom(
  history: HistoryInsights | null,
  topMeals: Array<{ id: number; name: string; count: number; imageUrl: string | null }>,
): CountedMeal[] {
  if (history && history.tallies.length >= 3) {
    return history.tallies.map((t) => ({ ...t.meal, count: t.count }));
  }
  return topMeals.map((m) => ({
    id: m.id || undefined,
    name: m.name,
    imageUrl: m.imageUrl,
    count: m.count,
  }));
}

export function availableInsights(
  history: HistoryInsights | null,
  counted: CountedMeal[],
): InsightKind[] {
  const kinds: InsightKind[] = [];
  if (history && history.tallies.length >= 4) kinds.push('plate-wall');
  if (buildThisOrThatRounds(counted).length >= 2) kinds.push('this-or-that');
  if (history && history.weekdays.filter((w) => w.top).length >= 3) kinds.push('weekdays');
  if (history && history.plates >= 10) kinds.push('calendar');
  if (history && history.calories >= 2000) kinds.push('fuel');
  if (history && history.firstPlate && history.lastPlate && history.plates >= 5)
    kinds.push('first-last');
  return kinds;
}

export const INSIGHT_LABELS: Record<InsightKind, string> = {
  'plate-wall': 'Your year in plates',
  'this-or-that': 'This or that?',
  weekdays: 'Your week on a plate',
  calendar: 'Your year, day by day',
  fuel: 'Fuel gauge',
  'first-last': 'First plate, latest plate',
};
