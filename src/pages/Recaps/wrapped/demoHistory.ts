import type {
  UserWeeklyHistoryItem,
  WeeklyUserMealSelection,
} from '../../../api/Services/MealSelectionServices';
import { DEMO_IMAGES } from './demoRecap';
import { WEEKDAY_KEYS, isoWeekMonday } from './history';
import { seeded } from './wrappedData';

/* A believable year of lunches for the local demo, built from the real meal library. */

type DemoMeal = [id: number, name: string, file: string, calories: number];

const FAVES = {
  jollof: [38, 'Jollof with Grilled Chicken', 'jollofgrilledchicken.webp', 750],
  waakye: [83, 'Waakye', 'waakye.webp', 600],
  banku: [61, 'Banku with Grilled Tilapia', 'bankugrilledtilapia.webp', 650],
  fufu: [67, 'Fufu with Goat Light Soup', 'fufusoup.webp', 800],
  kenkey: [114, 'Kenkey with Gravy and Fish', 'kenkeygravyfish.webp', 550],
  tz: [90, 'Tuozaafi with Ayoyo Soup', 'tzayoyosoup.webp', 600],
} satisfies Record<string, DemoMeal>;

const VARIETY: DemoMeal[] = [
  [46, 'Fried Rice with Grilled Chicken', 'friedrice.webp', 800],
  [45, 'Assorted Jollof with Chicken', 'assortedjollof.webp', 850],
  [44, 'Jollof Check Check with Chicken', 'jollofcheckcheck.webp', 750],
  [51, 'Plain Rice with Stew', 'plainricestew.webp', 550],
  [59, 'Angwamo with Egg and Chicken', 'anguamoeggsardine.webp', 720],
  [69, 'Omotuo with Palmnut Soup', 'omotuolightsoup.webp', 800],
  [75, 'Yam with Palava Sauce', 'yampalavasauce.webp', 500],
  [79, 'Chicken Wrap with Fries and Chicken', 'chickenwrap.webp', 900],
  [81, 'Beef Burger with Fries', 'burgerandfries.webp', 1000],
  [82, 'Noodles with Chicken', 'noodlesandchicken.webp', 700],
  [128, 'Efie Jollof with Chicken', 'efiejollofchicken.webp', 700],
  [132, 'Yam Chips with Chicken', 'friedyam.webp', 600],
  [147, 'Gobe with Egg and Sausages', 'gobe.webp', 700],
  [119, 'Zongo Rice with Egg and Chicken', 'zongoricefish.webp', 650],
  [142, 'Garifotor with Egg Chicken and Korkor', 'garifotor.webp', 820],
  [163, 'Eba with Grilled Tilapia', 'ebagrilledtilapia.webp', 820],
  [91, 'Atcheke with Tilapia Fried Eggs And Plantain', 'atcheke.webp', 750],
  [136, 'Vegetable Rice with Cow Leg Stew and Egg', 'vegetablerice.webp', 750],
  [144, 'Assorted Fried Rice with Chicken', 'assortedfriedrice.webp', 850],
  [99, 'Korkor with Palava Sauce', 'korkorpalavasauce.webp', 500],
  [84, 'Tuna Salad', 'tunasalad.webp', 300],
];

/** Weighted favourites per weekday; whatever weight is left goes to the variety pool. */
const WEEKDAY_TASTE: Array<Array<[DemoMeal, number]>> = [
  [
    [FAVES.waakye, 0.55],
    [FAVES.jollof, 0.2],
  ],
  [
    [FAVES.jollof, 0.45],
    [FAVES.kenkey, 0.12],
  ],
  [
    [FAVES.banku, 0.35],
    [FAVES.jollof, 0.25],
  ],
  [
    [FAVES.jollof, 0.35],
    [FAVES.kenkey, 0.25],
  ],
  [
    [FAVES.fufu, 0.5],
    [FAVES.tz, 0.12],
    [FAVES.jollof, 0.12],
  ],
];

/** Public holidays that land on weekdays (month is 1-based). */
const HOLIDAYS = ['03-06', '04-03', '04-06', '05-01', '07-01', '09-21', '12-04'];
const VACATION_WEEKS = new Set([33]);

function pickMeal(weekday: number, roll: number, varietyRoll: number): DemoMeal {
  let cumulative = 0;
  for (const [meal, weight] of WEEKDAY_TASTE[weekday]) {
    cumulative += weight;
    if (roll < cumulative) return meal;
  }
  return VARIETY[Math.floor(varietyRoll * VARIETY.length)];
}

export function buildDemoHistory(year: number, lastWeek = 48): UserWeeklyHistoryItem[] {
  const weeks: UserWeeklyHistoryItem[] = [];
  for (let week = 2; week <= lastWeek; week += 1) {
    if (VACATION_WEEKS.has(week)) continue;
    const monday = isoWeekMonday(year, week);
    const mealSelections: Partial<Record<string, WeeklyUserMealSelection>> = {};
    WEEKDAY_KEYS.forEach((key, weekday) => {
      const date = new Date(monday.getTime() + weekday * 86_400_000);
      const stamp = `${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
      const id = week * 10 + weekday;
      if (HOLIDAYS.includes(stamp)) {
        mealSelections[key] = {
          id,
          mealName: '',
          mealID: null,
          mealImagePath: null,
          foodCode: '',
          calories: null,
          selectionType: 'HOLIDAY',
        };
        return;
      }
      if (seeded(id, 11) < 0.1) {
        mealSelections[key] = {
          id,
          mealName: '',
          mealID: null,
          mealImagePath: null,
          foodCode: '',
          calories: null,
          selectionType: 'NO_MEAL',
        };
        return;
      }
      const [mealId, name, file, calories] = pickMeal(weekday, seeded(id, 3), seeded(id, 7));
      mealSelections[key] = {
        id,
        mealName: name,
        mealID: mealId,
        mealImagePath: `${DEMO_IMAGES}${file}`,
        foodCode: '',
        calories,
        selectionType: 'MEAL',
      };
    });
    weeks.push({
      weekMenuScheduleId: week,
      week,
      year,
      menu: { id: 1, title: 'Demo menu' } as UserWeeklyHistoryItem['menu'],
      status: 'CLOSED',
      selection: {
        createdById: 1,
        createdBy: 'Kwame Mensah',
        createdForId: 1,
        createdFor: 'Kwame Mensah',
        selectionStatus: 'CONFIRMED',
        mealSelections,
      },
    });
  }
  return weeks;
}
