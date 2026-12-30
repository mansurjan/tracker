import AsyncStorage from '@react-native-async-storage/async-storage';

import { isDayKey, toDayKey } from './dates';
import type { CheckIn, Goal, Reminder, Schedule } from './goals';

const KEY = 'goals2027/data';
const BACKUP_KEY = 'goals2027/unreadable-backup';

export type AppData = {
  version: 1;
  onboarded: boolean;
  /** Offered when setting the next reminder */
  lastTime: { hour: number; minute: number };
  goals: Goal[];
};

export const EMPTY: AppData = {
  version: 1,
  onboarded: false,
  lastTime: { hour: 8, minute: 30 },
  goals: [],
};

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;
const isTime = (v: unknown): v is { hour: number; minute: number } =>
  isObject(v) && isInt(v.hour, 0, 23) && isInt(v.minute, 0, 59);

function isSchedule(v: unknown): v is Schedule {
  if (!isObject(v)) return false;
  if (v.kind === 'monthly') return isInt(v.day, 1, 31);
  return (
    v.kind === 'weekly' && Array.isArray(v.days) && v.days.length > 0 &&
    v.days.every((d) => isInt(d, 0, 6))
  );
}

function isCheckIn(v: unknown): v is CheckIn {
  return isTime(v) && isDayKey((v as Json).day) && typeof (v as Json).at === 'string';
}

function isGoal(v: unknown): v is Goal {
  return (
    isObject(v) &&
    typeof v.id === 'string' && typeof v.name === 'string' && typeof v.category === 'string' &&
    isDayKey(v.createdOn) && isDayKey(v.dueOn) && isInt(v.target, 1, 9999) &&
    Array.isArray(v.schedules) && v.schedules.length > 0 &&
    v.schedules.every((s) => isObject(s) && isDayKey(s.from) && isSchedule(s.schedule)) &&
    isTime(v.reminder) && typeof (v.reminder as unknown as Reminder).enabled === 'boolean' &&
    Array.isArray(v.checkIns) && v.checkIns.every(isCheckIn)
  );
}

/** Returns null when the text is not data this version understands. */
export function parseData(text: string): AppData | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw) || raw.version !== 1 || !Array.isArray(raw.goals)) return null;
  if (!raw.goals.every(isGoal)) return null;
  return {
    version: 1,
    onboarded: raw.onboarded === true,
    lastTime: isTime(raw.lastTime) ? raw.lastTime : EMPTY.lastTime,
    goals: raw.goals,
  };
}

/** Throws if the device storage cannot be read, so callers never save over data they did not see. */
export async function loadData(): Promise<AppData> {
  const text = await AsyncStorage.getItem(KEY);
  if (text === null) return EMPTY;
  const data = parseData(text);
  if (data) return data;
  // Unreadable: keep a copy before starting fresh.
  await AsyncStorage.setItem(`${BACKUP_KEY}/${toDayKey(new Date())}`, text);
  return EMPTY;
}

let lastWrite: Promise<void> = Promise.resolve();

/** Writes run one after another, so an older save can never land on top of a newer one. */
export function saveData(data: AppData): Promise<void> {
  const write = () => AsyncStorage.setItem(KEY, JSON.stringify(data));
  lastWrite = lastWrite.then(write, write);
  return lastWrite;
}
