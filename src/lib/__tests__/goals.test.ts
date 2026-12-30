import { addDays, addMonths, endOfMonth, formatTime, joinWithAnd, monthGrid, ordinal, weekdayIndex } from '../dates';
import {
  addCheckIn, countPlannedDays, createGoal, describeSchedule, editGoal, isComplete, isDueToday, isExpectedOn,
  isMissedOn, percent, removeCheckIn, validateGoal, type Goal, type GoalInput, type Schedule,
} from '../goals';
import { planReminders, MAX_REMINDERS } from '../reminderPlan';
import { bestDayPart, currentStreak, dayStatus, overallPercent, progressTip, todaySummary, weeklyReview } from '../stats';
import { parseData } from '../storage';

jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn() }));

const DAILY: Schedule = { kind: 'weekly', days: [0, 1, 2, 3, 4, 5, 6] };
const MWF: Schedule = { kind: 'weekly', days: [0, 2, 4] };
const at = (day: string, hour = 8, minute = 24) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, hour, minute);
};
function goal(over: Partial<GoalInput & { id: string; createdOn: string; on: boolean; hour: number }> = {}, days: string[] = []): Goal {
  const g = createGoal(
    over.id ?? 'g', { name: over.name ?? 'Read', category: 'Other', dueOn: '2027-06-30', target: 20, schedule: DAILY, ...over },
    { enabled: over.on ?? false, hour: over.hour ?? 8, minute: 30 }, over.createdOn ?? '2026-12-01',
  );
  return days.reduce((acc, d) => addCheckIn(acc, d, at(d, over.hour ?? 8)), g);
}

describe('dates', () => {
  test('calendar maths', () => {
    expect(weekdayIndex('2026-12-30')).toBe(2);
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addMonths('2026-12', 6)).toBe('2027-06');
    expect(endOfMonth('2027-02')).toBe('2027-02-28');
    const grid = monthGrid('2026-12');
    expect(grid[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(grid).toHaveLength(5);
  });
  test('text', () => {
    expect([formatTime(0, 5), formatTime(12, 30), formatTime(8, 30, true), formatTime(20, 0)]).toEqual(['12:05 AM', '12:30 PM', '08:30 AM', '8:00 PM']);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 31].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd', '23rd', '31st']);
    expect(joinWithAnd(['Mon', 'Wed', 'Fri'])).toBe('Mon, Wed & Fri');
    expect(describeSchedule(MWF)).toBe('Mon, Wed, Fri');
  });
});

describe('check-ins', () => {
  test('one per day, stops at the target, and can be undone', () => {
    let g = goal({ target: 2 }, ['2026-12-01', '2026-12-01']);
    expect(g.checkIns).toHaveLength(1);
    g = addCheckIn(g, '2026-12-02', at('2026-12-02'));
    expect(isComplete(g)).toBe(true);
    expect(addCheckIn(g, '2026-12-03', at('2026-12-03'))).toBe(g);
    expect(isComplete(removeCheckIn(g, '2026-12-02'))).toBe(false);
  });
  test('percent never rounds up to 100', () => {
    expect([percent(13, 20), percent(8, 20), percent(299, 300), percent(3, 3)]).toEqual([65, 40, 99, 100]);
  });
  test('planned days respect start, due date and completion', () => {
    const g = goal({ schedule: MWF, dueOn: '2026-12-11', target: 1 });
    expect(isExpectedOn(g, '2026-11-30')).toBe(false); // before it was created
    expect(isExpectedOn(g, '2026-12-02')).toBe(true);
    expect(isExpectedOn(g, '2026-12-03')).toBe(false);
    expect(isExpectedOn(g, '2026-12-14')).toBe(false); // after due
    expect(isExpectedOn(addCheckIn(g, '2026-12-02', at('2026-12-02')), '2026-12-04')).toBe(false); // done
    expect(countPlannedDays(MWF, '2026-12-28', '2027-01-03')).toBe(3);
  });
  test('editing the days does not rewrite the past', () => {
    const g = editGoal(goal({ schedule: MWF }), { name: 'Read', category: 'Other', dueOn: '2027-06-30', target: 20, schedule: DAILY }, '2026-12-10');
    expect(isMissedOn(g, '2026-12-03', '2026-12-20')).toBe(false); // Thursday, not planned back then
    expect(isMissedOn(g, '2026-12-17', '2026-12-20')).toBe(true);
  });
  test('monthly goals are covered by any day that month and clamp to short months', () => {
    const g = goal({ schedule: { kind: 'monthly', day: 31 }, createdOn: '2027-01-01' });
    expect(isExpectedOn(g, '2027-02-28')).toBe(true);
    expect(isDueToday(g, '2027-02-27')).toBe(false);
    expect(isDueToday(g, '2027-02-28')).toBe(true);
    const early = addCheckIn(g, '2027-02-10', at('2027-02-10'));
    expect(isMissedOn(early, '2027-02-28', '2027-03-05')).toBe(false);
    expect(isMissedOn(early, '2027-01-31', '2027-03-05')).toBe(true);
    const late = goal({ schedule: { kind: 'monthly', day: 1 }, createdOn: '2026-12-30' });
    expect(isDueToday(late, '2026-12-30')).toBe(false);
    expect(isDueToday(late, '2027-01-03')).toBe(true);
  });
  test('validation', () => {
    const input: GoalInput = { name: ' ', category: 'Other', dueOn: '2026-12-01', target: 0, schedule: { kind: 'weekly', days: [] } };
    expect(Object.keys(validateGoal(input, '2026-12-30')).sort()).toEqual(['dueOn', 'name', 'schedule', 'target']);
    const old = goal({ dueOn: '2026-12-05', target: 5 }, ['2026-12-01', '2026-12-02']);
    const same = { name: 'New', category: 'Other', dueOn: '2026-12-05', target: 5, schedule: DAILY };
    expect(validateGoal(same, '2026-12-30', old)).toEqual({});
    expect(validateGoal({ ...same, target: 1 }, '2026-12-30', old).target).toMatch(/already have 2/);
  });
});

describe('stats', () => {
  const today = '2026-12-30';
  test('streak skips rest days, allows an open today and stops at a miss', () => {
    const g = goal({ schedule: MWF, createdOn: '2026-12-20' }, ['2026-12-23', '2026-12-25', '2026-12-28']);
    expect(dayStatus([g], '2026-12-21', today)).toBe('missed');
    expect(dayStatus([g], '2026-12-24', today)).toBe('rest');
    expect(currentStreak([g], today)).toBe(3);
    expect(currentStreak([addCheckIn(g, today, at(today))], today)).toBe(4);
    expect(currentStreak([g], '2026-12-31')).toBe(0);
    expect(currentStreak([], today)).toBe(0);
  });
  test('today summary and overall percent', () => {
    const goals = [goal({ id: 'a', schedule: MWF }), goal({ id: 'b' }, [today]), goal({ id: 'c', schedule: { kind: 'weekly', days: [1] } })];
    expect(todaySummary(goals, today)).toEqual({ done: 1, total: 2 });
    expect(overallPercent(goals)).toBe(2);
    expect(overallPercent([])).toBe(0);
  });
  test('weekly review lists done and missed days', () => {
    const run = goal({ id: 'run', name: 'Run', schedule: MWF, on: true, createdOn: '2026-12-20' }, ['2026-12-25', '2026-12-28', '2026-12-30']);
    const read = goal({ id: 'read', on: true, hour: 20, createdOn: '2026-12-20' }, ['2026-12-24', '2026-12-25', '2026-12-27', '2026-12-28', '2026-12-30']);
    const review = weeklyReview([run, read], today);
    expect([review.from, review.to]).toEqual(['2026-12-24', today]);
    expect(review.done.map((r) => r.detail)).toEqual(['Fri, Mon, Wed', '5 of 7 days']);
    expect(review.missed).toEqual([{ goalId: 'read', name: 'Read', detail: 'Missed Sat & Tue' }]);
    expect([review.doneCount, review.missedCount]).toEqual([8, 2]);
    expect(review.next).toMatchObject({ kind: 'reminder', goalId: 'read', reminder: { enabled: true, hour: 8, minute: 30 } });
    expect(review.next.body).toContain('8:30 AM morning block');
  });
  test('next step covers no reminder, too many days and nothing missed', () => {
    const off = goal({ createdOn: '2026-12-20' });
    expect(weeklyReview([off], today).next).toMatchObject({ kind: 'reminder', reminder: { enabled: true } });
    expect(weeklyReview([goal({ on: true, createdOn: '2026-12-20' })], today).next.kind).toBe('edit');
    expect(weeklyReview([goal({ createdOn: today })], today).next.kind).toBe('keep');
    expect(weeklyReview([], today).next.kind).toBe('keep');
  });
  test('habit tip', () => {
    const days = ['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29'];
    const g = goal({ on: true, createdOn: '2026-12-24' }, days);
    expect(bestDayPart([g])).toEqual({ part: 'morning', latest: '9:00 AM' });
    expect(progressTip([g], today)).toEqual({
      title: 'Keep mornings simple',
      body: 'You check in most reliably before 9:00 AM. Keeping your reminder at 8:30 AM will help protect your 6-day streak.',
    });
    expect(progressTip([goal({ hour: 23 }, days)], today).body).toContain('before midnight');
    expect(progressTip([], today).title).toBe('Start with one');
  });
});

describe('reminders', () => {
  const today = '2026-12-30'; // Wednesday
  test('skips days already checked in and times that have passed', () => {
    const g = goal({ schedule: MWF, on: true });
    expect(planReminders([g], at(today, 7), today)[0].at).toEqual(at(today, 8, 30));
    expect(planReminders([g], at(today, 9), today)[0].at).toEqual(at('2027-01-01', 8, 30));
    expect(planReminders([addCheckIn(g, today, at(today, 7))], at(today, 7), today)[0].at).toEqual(at('2027-01-01', 8, 30));
  });
  test('groups goals at the same time and stays under the iOS limit', () => {
    const goals = [goal({ id: 'a', on: true }), goal({ id: 'b', name: 'Run', on: true }), goal({ id: 'c', on: true, hour: 20 })];
    const plan = planReminders(goals, at(today, 7), today);
    expect(plan).toHaveLength(MAX_REMINDERS);
    expect(plan[0]).toMatchObject({ title: '2 goals to check in', body: 'Read, Run', goalIds: ['a', 'b'] });
    expect(plan[plan.length - 1].body).toMatch(/Open the app/);
    expect(plan.every((p, i) => i === 0 || p.at > plan[i - 1].at)).toBe(true);
  });
  test('stops at the due date, when finished, or when off', () => {
    expect(planReminders([goal({ on: true, dueOn: '2027-01-02' })], at(today, 9), today)).toHaveLength(3);
    expect(planReminders([goal({ on: true, target: 1 }, [today])], at(today, 7), today)).toEqual([]);
    expect(planReminders([goal()], at(today, 7), today)).toEqual([]);
  });
});

describe('stored data', () => {
  const data = { version: 1, onboarded: true, lastTime: { hour: 8, minute: 30 }, goals: [goal({}, ['2026-12-02'])] };
  test('round trips', () => expect(parseData(JSON.stringify(data))).toEqual(data));
  test('rejects anything it cannot trust', () => {
    expect(parseData('{oops')).toBeNull();
    expect(parseData('null')).toBeNull();
    expect(parseData(JSON.stringify({ ...data, version: 2 }))).toBeNull();
    expect(parseData(JSON.stringify({ ...data, goals: [{ ...data.goals[0], dueOn: '2027-02-31' }] }))).toBeNull();
    expect(parseData(JSON.stringify({ ...data, goals: [{ ...data.goals[0], schedules: [] }] }))).toBeNull();
  });
});
