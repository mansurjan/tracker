import {
  dayOfMonth, daysBetween, daysInMonth, monthKey, ordinal, weekdayIndex, WEEKDAYS,
  type DayKey,
} from './dates';

export type Schedule =
  | { kind: 'weekly'; days: number[] } // 0 = Monday … 6 = Sunday
  | { kind: 'monthly'; day: number }; // 1–31, clamped to the end of short months

export type Reminder = { enabled: boolean; hour: number; minute: number };

export type CheckIn = {
  day: DayKey;
  /** ISO timestamp of the tap */
  at: string;
  /** Local time of the tap, kept so history reads the same after travelling */
  hour: number;
  minute: number;
};

export type Goal = {
  id: string;
  name: string;
  category: string;
  createdOn: DayKey;
  dueOn: DayKey;
  /** Number of check-ins that completes the goal */
  target: number;
  /** Oldest first. Editing the schedule adds an entry so past days keep their old rules. */
  schedules: { from: DayKey; schedule: Schedule }[];
  reminder: Reminder;
  /** Sorted by day, at most one per day */
  checkIns: CheckIn[];
};

export type GoalInput = {
  name: string;
  category: string;
  dueOn: DayKey;
  target: number;
  schedule: Schedule;
};

export const CATEGORIES = [
  'Get healthier', 'Learn more', 'Save money', 'Feel calmer', 'Build something', 'Other',
];
export const MAX_NAME = 60;
export const MAX_TARGET = 999;
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

export type Template = {
  id: string;
  icon: 'run' | 'book' | 'piggy' | 'meditation' | 'dumbbell' | 'language';
  name: string;
  category: string;
  schedule: Schedule;
  target: number;
  /** Due at the end of the month this many months from now */
  dueInMonths: number;
};

export const TEMPLATES: Template[] = [
  { id: 'run', icon: 'run', name: 'Run 5k three times a week', category: 'Get healthier', schedule: { kind: 'weekly', days: [0, 2, 4] }, target: 20, dueInMonths: 6 },
  { id: 'read', icon: 'book', name: 'Read 20 pages daily', category: 'Learn more', schedule: { kind: 'weekly', days: EVERY_DAY }, target: 20, dueInMonths: 3 },
  { id: 'save', icon: 'piggy', name: 'Save $200 every month', category: 'Save money', schedule: { kind: 'monthly', day: 1 }, target: 12, dueInMonths: 12 },
  { id: 'meditate', icon: 'meditation', name: 'Meditate 10 minutes', category: 'Feel calmer', schedule: { kind: 'weekly', days: EVERY_DAY }, target: 30, dueInMonths: 3 },
  { id: 'strength', icon: 'dumbbell', name: 'Strength training', category: 'Get healthier', schedule: { kind: 'weekly', days: [1, 3] }, target: 24, dueInMonths: 6 },
  { id: 'language', icon: 'language', name: 'Practice a language', category: 'Learn more', schedule: { kind: 'weekly', days: [0, 1, 2, 3, 4] }, target: 50, dueInMonths: 6 },
];

export function currentSchedule(goal: Goal): Schedule {
  return goal.schedules[goal.schedules.length - 1].schedule;
}

function scheduleOn(goal: Goal, day: DayKey): Schedule {
  let found = goal.schedules[0].schedule;
  for (const entry of goal.schedules) if (entry.from <= day) found = entry.schedule;
  return found;
}

export function isPlannedDay(schedule: Schedule, day: DayKey): boolean {
  if (schedule.kind === 'weekly') return schedule.days.includes(weekdayIndex(day));
  return dayOfMonth(day) === Math.min(schedule.day, daysInMonth(monthKey(day)));
}

export function countPlannedDays(schedule: Schedule, from: DayKey, to: DayKey): number {
  return daysBetween(from, to).filter((day) => isPlannedDay(schedule, day)).length;
}

export function checkInOn(goal: Goal, day: DayKey): CheckIn | undefined {
  return goal.checkIns.find((c) => c.day === day);
}

export function isComplete(goal: Goal): boolean {
  return goal.checkIns.length >= goal.target;
}

function completedOn(goal: Goal): DayKey | undefined {
  return goal.checkIns[goal.target - 1]?.day;
}

/** Whole percent. Only a finished goal shows 100. */
export function percent(done: number, target: number): number {
  if (target <= 0) return 0;
  if (done >= target) return 100;
  return Math.min(99, Math.round((done / target) * 100));
}

export function hasCheckInInMonth(goal: Goal, month: string): boolean {
  return goal.checkIns.some((c) => monthKey(c.day) === month);
}

/** A check-in was planned for this day, whether or not it happened. */
export function isExpectedOn(goal: Goal, day: DayKey): boolean {
  if (day < goal.createdOn || day > goal.dueOn) return false;
  const finished = completedOn(goal);
  if (finished && day > finished) return false;
  const schedule = scheduleOn(goal, day);
  if (!isPlannedDay(schedule, day)) return false;
  // Any other check-in that month covers a monthly goal.
  if (schedule.kind === 'monthly') {
    return !goal.checkIns.some((c) => c.day !== day && monthKey(c.day) === monthKey(day));
  }
  return true;
}

export function isMissedOn(goal: Goal, day: DayKey, today: DayKey): boolean {
  return day < today && isExpectedOn(goal, day) && !checkInOn(goal, day);
}

/** Waiting for a check-in today. Monthly goals stay due until that month is covered. */
export function isDueToday(goal: Goal, today: DayKey): boolean {
  if (isComplete(goal) || checkInOn(goal, today)) return false;
  if (today < goal.createdOn || today > goal.dueOn) return false;
  const schedule = currentSchedule(goal);
  if (schedule.kind === 'weekly') return isPlannedDay(schedule, today);
  const month = monthKey(today);
  const planned = Math.min(schedule.day, daysInMonth(month));
  // A goal added after this month's day has passed starts next month.
  const startsThisMonth = monthKey(goal.createdOn) < month || dayOfMonth(goal.createdOn) <= planned;
  return dayOfMonth(today) >= planned && startsThisMonth && !hasCheckInInMonth(goal, month);
}

export function describeSchedule(schedule: Schedule): string {
  if (schedule.kind === 'monthly') return `Monthly on the ${ordinal(schedule.day)}`;
  const days = [...schedule.days].sort((a, b) => a - b);
  if (days.length === 7) return 'Every day';
  if (days.join() === '0,1,2,3,4') return 'Weekdays';
  if (days.join() === '5,6') return 'Weekends';
  return days.map((d) => WEEKDAYS[d]).join(', ');
}

/* ---------- changes ---------- */

export function createGoal(id: string, input: GoalInput, reminder: Reminder, today: DayKey): Goal {
  return {
    id,
    name: input.name.trim(),
    category: input.category,
    createdOn: today,
    dueOn: input.dueOn,
    target: input.target,
    schedules: [{ from: today, schedule: input.schedule }],
    reminder,
    checkIns: [],
  };
}

export function editGoal(goal: Goal, input: GoalInput, today: DayKey): Goal {
  const changed = JSON.stringify(currentSchedule(goal)) !== JSON.stringify(input.schedule);
  return {
    ...goal,
    name: input.name.trim(),
    category: input.category,
    dueOn: input.dueOn,
    target: input.target,
    schedules: changed
      ? [
          ...goal.schedules.filter((s) => s.from < today),
          { from: today, schedule: input.schedule },
        ]
      : goal.schedules,
  };
}

export function addCheckIn(goal: Goal, day: DayKey, now: Date): Goal {
  if (isComplete(goal) || checkInOn(goal, day)) return goal;
  const checkIn: CheckIn = {
    day, at: now.toISOString(), hour: now.getHours(), minute: now.getMinutes(),
  };
  const checkIns = [...goal.checkIns, checkIn].sort((a, b) => a.day.localeCompare(b.day));
  return { ...goal, checkIns };
}

export function removeCheckIn(goal: Goal, day: DayKey): Goal {
  return { ...goal, checkIns: goal.checkIns.filter((c) => c.day !== day) };
}

export function validateGoal(
  input: GoalInput,
  today: DayKey,
  editing?: Goal,
): Partial<Record<'name' | 'schedule' | 'dueOn' | 'target', string>> {
  const errors: ReturnType<typeof validateGoal> = {};
  if (!input.name.trim()) errors.name = 'Give your goal a name.';
  if (input.schedule.kind === 'weekly' && input.schedule.days.length === 0) {
    errors.schedule = 'Pick at least one day.';
  }
  // An overdue goal can still be renamed without moving its date.
  if (input.dueOn < today && input.dueOn !== editing?.dueOn) {
    errors.dueOn = 'Pick a date from today onwards.';
  }
  if (!Number.isInteger(input.target) || input.target < 1 || input.target > MAX_TARGET) {
    errors.target = `Choose between 1 and ${MAX_TARGET} check-ins.`;
  } else if (editing && input.target < editing.checkIns.length) {
    errors.target = `You already have ${editing.checkIns.length} check-ins.`;
  }
  return errors;
}

