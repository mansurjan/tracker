import { addDays, fromDayKey, monthKey, type DayKey } from './dates';
import {
  checkInOn, currentSchedule, hasCheckInInMonth, isComplete, isPlannedDay, type Goal,
} from './goals';

/**
 * iOS keeps at most 64 pending notifications per app, so upcoming reminders are planned as
 * single dated notifications and refreshed every time the app opens or a goal changes.
 * That is what lets a reminder stay silent once you have checked in.
 */
export const MAX_REMINDERS = 60;
const HORIZON_DAYS = 120;

export type PlannedReminder = { at: Date; title: string; body: string; goalIds: string[] };

export function planReminders(goals: Goal[], now: Date, today: DayKey): PlannedReminder[] {
  const active = goals.filter((g) => g.reminder.enabled && !isComplete(g) && g.dueOn >= today);
  const plan: PlannedReminder[] = [];
  if (active.length === 0) return plan;

  for (let i = 0; i <= HORIZON_DAYS && plan.length < MAX_REMINDERS; i++) {
    const day = addDays(today, i);
    const slots = new Map<number, Goal[]>();
    for (const goal of active) {
      const schedule = currentSchedule(goal);
      if (day > goal.dueOn || !isPlannedDay(schedule, day) || checkInOn(goal, day)) continue;
      if (schedule.kind === 'monthly' && hasCheckInInMonth(goal, monthKey(day))) continue;
      const minutes = goal.reminder.hour * 60 + goal.reminder.minute;
      slots.set(minutes, [...(slots.get(minutes) ?? []), goal]);
    }
    for (const [minutes, due] of [...slots].sort(([a], [b]) => a - b)) {
      const at = fromDayKey(day);
      at.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
      if (at <= now || plan.length >= MAX_REMINDERS) continue;
      plan.push({
        at,
        title: due.length === 1 ? due[0].name : `${due.length} goals to check in`,
        body: due.length === 1 ? 'Time for a quiet check-in.' : due.map((g) => g.name).join(', '),
        goalIds: due.map((g) => g.id),
      });
    }
  }

  // The list ran out of room: say so in the last one instead of going quiet without a word.
  if (plan.length === MAX_REMINDERS) {
    plan[plan.length - 1].body = 'Open the app to keep your reminders coming.';
  }
  return plan;
}
