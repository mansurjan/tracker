import {
  addDays, daysBetween, formatTime, joinWithAnd, weekdayIndex, WEEKDAYS, type DayKey,
} from './dates';
import {
  checkInOn, currentSchedule, isComplete, isDueToday, isExpectedOn, isMissedOn, percent,
  type Goal, type Reminder,
} from './goals';

export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function todaySummary(goals: Goal[], today: DayKey): { done: number; total: number } {
  const done = goals.filter((g) => checkInOn(g, today)).length;
  return { done, total: done + goals.filter((g) => isDueToday(g, today)).length };
}

export function overallPercent(goals: Goal[]): number {
  const target = goals.reduce((sum, g) => sum + g.target, 0);
  const done = goals.reduce((sum, g) => sum + Math.min(g.checkIns.length, g.target), 0);
  return percent(done, target);
}

export type DayStatus = 'done' | 'missed' | 'rest' | 'future';

/** A day counts as done with any check-in, and as missed only if one was planned. */
export function dayStatus(goals: Goal[], day: DayKey, today: DayKey): DayStatus {
  if (day > today) return 'future';
  if (goals.some((g) => checkInOn(g, day))) return 'done';
  return goals.some((g) => isMissedOn(g, day, today)) ? 'missed' : 'rest';
}

/** Days in a row with a check-in. Rest days are skipped, and today can still be saved. */
export function currentStreak(goals: Goal[], today: DayKey): number {
  const first = goals.flatMap((g) => g.checkIns).reduce((min, c) => (c.day < min ? c.day : min), today);
  let streak = 0;
  for (let day = today; day >= first; day = addDays(day, -1)) {
    const status = dayStatus(goals, day, today);
    if (status === 'missed') break;
    if (status === 'done') streak++;
  }
  return streak;
}

/* ---------- habits ---------- */

type DayPart = 'morning' | 'midday' | 'evening';
const partOf = (hour: number): DayPart => (hour < 12 ? 'morning' : hour < 17 ? 'midday' : 'evening');

/** The part of the day that holds most recent check-ins, when there is enough to tell. */
export function bestDayPart(goals: Goal[]): { part: DayPart; latest: string } | null {
  const recent = goals
    .flatMap((g) => g.checkIns)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 30);
  if (recent.length < 5) return null;
  for (const part of ['morning', 'midday', 'evening'] as const) {
    const inPart = recent.filter((c) => partOf(c.hour) === part);
    if (inPart.length / recent.length >= 0.6) {
      // The full hour by which 80% of those check-ins are done.
      const minutes = inPart.map((c) => c.hour * 60 + c.minute).sort((a, b) => a - b);
      const cutoff = Math.floor(minutes[Math.ceil(minutes.length * 0.8) - 1] / 60) + 1;
      return { part, latest: formatTime(cutoff % 24, 0) };
    }
  }
  return null;
}

export type Tip = { title: string; body: string };

export function progressTip(goals: Goal[], today: DayKey): Tip {
  const streak = currentStreak(goals, today);
  const habit = bestDayPart(goals);
  if (!habit) {
    return streak > 0
      ? { title: 'Small steps count', body: `You are on a ${streak}-day streak. After a few more check-ins, this card will show when you do best.` }
      : { title: 'Start with one', body: 'Check in on one goal today. Your streak starts with the first one.' };
  }
  const title = {
    morning: 'Keep mornings simple', midday: 'Protect your midday', evening: 'Make evenings count',
  }[habit.part];
  const when = habit.latest === '12:00 AM' ? 'before midnight' : `before ${habit.latest}`;
  const reminder = goals.find(
    (g) => !isComplete(g) && g.reminder.enabled && partOf(g.reminder.hour) === habit.part,
  )?.reminder;
  const protect = streak > 1 ? `will help protect your ${streak}-day streak` : 'will help you build a streak';
  const advice = reminder
    ? `Keeping your reminder at ${formatTime(reminder.hour, reminder.minute)} ${protect}.`
    : `A reminder around that time ${protect}.`;
  return { title, body: `You check in most reliably ${when}. ${advice}` };
}

/* ---------- weekly review ---------- */

export type ReviewRow = { goalId: string; name: string; detail: string };
export type NextStep =
  | { kind: 'reminder'; goalId: string; reminder: Reminder; body: string }
  | { kind: 'edit'; goalId: string; body: string }
  | { kind: 'keep'; body: string };
export type WeeklyReview = {
  from: DayKey;
  to: DayKey;
  done: ReviewRow[];
  doneCount: number;
  missed: ReviewRow[];
  missedCount: number;
  next: NextStep;
};

const weekdayNames = (days: DayKey[]) => days.map((d) => WEEKDAYS[weekdayIndex(d)]);

/** Looks back over the last seven days, today included. */
export function weeklyReview(goals: Goal[], today: DayKey): WeeklyReview {
  const from = addDays(today, -6);
  const week = daysBetween(from, today);
  const rows = goals.map((goal) => {
    const doneDays = week.filter((d) => checkInOn(goal, d));
    const missedDays = week.filter((d) => isMissedOn(goal, d, today));
    const planned = week.filter((d) => isExpectedOn(goal, d)).length;
    return { goal, doneDays, missedDays, planned };
  });

  const done = rows.filter((r) => r.doneDays.length > 0);
  const missed = rows.filter((r) => r.missedDays.length > 0);
  return {
    from,
    to: today,
    done: done.map(({ goal, doneDays }) => ({
      goalId: goal.id,
      name: goal.name,
      detail:
        currentSchedule(goal).kind === 'monthly'
          ? `Logged ${joinWithAnd(weekdayNames(doneDays))}`
          : doneDays.length > 3
            ? `${doneDays.length} of 7 days`
            : weekdayNames(doneDays).join(', '),
    })),
    doneCount: done.reduce((n, r) => n + r.doneDays.length, 0),
    missed: missed.map(({ goal, missedDays }) => ({
      goalId: goal.id,
      name: goal.name,
      detail:
        missedDays.length > 3
          ? `Missed ${missedDays.length} days`
          : `Missed ${joinWithAnd(weekdayNames(missedDays))}`,
    })),
    missedCount: missed.reduce((n, r) => n + r.missedDays.length, 0),
    next: nextStep(rows),
  };
}

function nextStep(
  rows: { goal: Goal; doneDays: DayKey[]; missedDays: DayKey[]; planned: number }[],
): NextStep {
  const worst = rows
    .filter((r) => r.missedDays.length > 0 && !isComplete(r.goal))
    .sort((a, b) => b.missedDays.length - a.missedDays.length)[0];
  if (!worst) {
    return { kind: 'keep', body: 'Nothing slipped this week. Keep the same plan and let it get easier.' };
  }
  const { goal } = worst;
  if (!goal.reminder.enabled) {
    const time = formatTime(goal.reminder.hour, goal.reminder.minute);
    return {
      kind: 'reminder',
      goalId: goal.id,
      reminder: { ...goal.reminder, enabled: true },
      body: `Turn on a ${time} reminder for “${goal.name}” so it is harder to forget.`,
    };
  }
  // Borrow the reminder time of a goal that is going well in a different part of the day.
  const steady = rows
    .filter(
      (r) =>
        r.goal.id !== goal.id && r.goal.reminder.enabled &&
        r.doneDays.length > 0 && r.missedDays.length === 0 &&
        partOf(r.goal.reminder.hour) !== partOf(goal.reminder.hour),
    )
    .sort((a, b) => a.goal.reminder.hour - b.goal.reminder.hour)[0]?.goal.reminder;
  if (steady) {
    const part = partOf(steady.hour);
    const reason = part === 'morning' ? 'so it happens before the day gets busy' : 'when your other check-ins already work';
    return {
      kind: 'reminder',
      goalId: goal.id,
      reminder: { ...steady },
      body: `Move “${goal.name}” to your ${formatTime(steady.hour, steady.minute)} ${part} block ${reason}.`,
    };
  }
  const schedule = currentSchedule(goal);
  const lighten = schedule.kind === 'weekly' && schedule.days.length > 1 && worst.missedDays.length * 2 >= worst.planned;
  return {
    kind: 'edit',
    goalId: goal.id,
    body: lighten
      ? `“${goal.name}” may be planned too often. Drop a day or two and build back up.`
      : `“${goal.name}” slipped ${worst.missedDays.length === 1 ? 'once' : `${worst.missedDays.length} times`}. Check that its days still suit your week.`,
  };
}
