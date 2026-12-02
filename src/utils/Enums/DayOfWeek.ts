export enum DayOfWeek {
  Monday = 1,
  Tuesday = 2,
  Wednesday = 3,
  Thursday = 4,
  Friday = 5,
}

export const days = Object.keys(DayOfWeek).filter((key) => Number.isNaN(Number(key)));

export const DAY_NAME_TO_ENUM: Record<string, DayOfWeek> = {
  MONDAY: DayOfWeek.Monday,
  TUESDAY: DayOfWeek.Tuesday,
  WEDNESDAY: DayOfWeek.Wednesday,
  THURSDAY: DayOfWeek.Thursday,
  FRIDAY: DayOfWeek.Friday,
};

export const DAY_NAME_TO_INDEX: Record<string, number> = {
  MONDAY: DayOfWeek.Monday - 1,
  TUESDAY: DayOfWeek.Tuesday - 1,
  WEDNESDAY: DayOfWeek.Wednesday - 1,
  THURSDAY: DayOfWeek.Thursday - 1,
  FRIDAY: DayOfWeek.Friday - 1,
};

export function getDayIndexFromName(dayName: string): number {
  return DAY_NAME_TO_INDEX[dayName.trim().toUpperCase()] ?? -1;
}
