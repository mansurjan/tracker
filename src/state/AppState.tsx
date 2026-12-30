import {
  createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode,
} from 'react';
import { AppState as NativeAppState } from 'react-native';

import { toDayKey, type DayKey } from '@/lib/dates';
import {
  addCheckIn, createGoal, editGoal, removeCheckIn, type Goal, type GoalInput, type Reminder,
} from '@/lib/goals';
import { clearDelivered, remindersAllowed, syncReminders } from '@/lib/reminders';
import { EMPTY, loadData, saveData, type AppData } from '@/lib/storage';

type AppContextValue = {
  status: 'loading' | 'ready' | 'error';
  retry: () => void;
  /** The last save failed, so recent changes may be lost when the app closes */
  saveFailed: boolean;
  data: AppData;
  goals: Goal[];
  today: DayKey;
  /** False when the phone's settings block notifications */
  notificationsAllowed: boolean;
  refreshPermission: () => Promise<void>;
  finishOnboarding: () => void;
  addGoal: (input: GoalInput) => string;
  updateGoal: (id: string, input: GoalInput) => void;
  deleteGoal: (id: string) => void;
  checkIn: (id: string) => void;
  undoCheckIn: (id: string) => void;
  setReminder: (id: string, reminder: Reminder) => void;
};

const Context = createContext<AppContextValue | null>(null);

const newId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function AppProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AppContextValue['status']>('loading');
  const [saveFailed, setSaveFailed] = useState(false);
  const [data, setData] = useState<AppData>(EMPTY);
  const [today, setToday] = useState(() => toDayKey(new Date()));
  const [notificationsAllowed, setNotificationsAllowed] = useState(true);
  const loaded = useRef<AppData | null>(null);

  const load = useCallback(() => {
    loadData().then(
      (stored) => {
        loaded.current = stored;
        setData(stored);
        setStatus('ready');
      },
      () => setStatus('error'),
    );
  }, []);

  useEffect(load, [load]);

  const retry = useCallback(() => {
    setStatus('loading');
    load();
  }, [load]);

  useEffect(() => {
    if (status !== 'ready' || data === loaded.current) return;
    saveData(data).then(() => setSaveFailed(false), () => setSaveFailed(true));
  }, [data, status]);

  const refreshPermission = useCallback(async () => {
    setNotificationsAllowed(await remindersAllowed().catch(() => true));
  }, []);

  // Reminders follow the goals, and are topped up whenever the app is opened.
  const [openings, setOpenings] = useState(0);
  useEffect(() => {
    if (status !== 'ready') return;
    syncReminders(data.goals).catch((e) => console.warn('Could not schedule reminders', e));
  }, [data.goals, status, today, openings, notificationsAllowed]);

  useEffect(() => {
    const tick = () => setToday(toDayKey(new Date()));
    const opened = () => {
      tick();
      setOpenings((n) => n + 1);
      refreshPermission();
      clearDelivered().catch(() => {});
    };
    opened();
    const timer = setInterval(tick, 30_000);
    const subscription = NativeAppState.addEventListener('change', (state) => {
      if (state === 'active') opened();
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [refreshPermission]);

  const actions = useMemo(() => {
    const change = (id: string, fn: (goal: Goal) => Goal) =>
      setData((d) => ({ ...d, goals: d.goals.map((g) => (g.id === id ? fn(g) : g)) }));
    const now = () => new Date();
    return {
      finishOnboarding: () => setData((d) => ({ ...d, onboarded: true })),
      addGoal: (input: GoalInput) => {
        const id = newId();
        setData((d) => ({
          ...d,
          goals: [
            ...d.goals,
            createGoal(id, input, { enabled: false, ...d.lastTime }, toDayKey(now())),
          ],
        }));
        return id;
      },
      updateGoal: (id: string, input: GoalInput) =>
        change(id, (g) => editGoal(g, input, toDayKey(now()))),
      deleteGoal: (id: string) =>
        setData((d) => ({ ...d, goals: d.goals.filter((g) => g.id !== id) })),
      checkIn: (id: string) => {
        const at = now();
        change(id, (g) => addCheckIn(g, toDayKey(at), at));
      },
      undoCheckIn: (id: string) => change(id, (g) => removeCheckIn(g, toDayKey(now()))),
      setReminder: (id: string, reminder: Reminder) =>
        setData((d) => ({
          ...d,
          lastTime: { hour: reminder.hour, minute: reminder.minute },
          goals: d.goals.map((g) => (g.id === id ? { ...g, reminder } : g)),
        })),
    };
  }, []);

  const value = useMemo(
    () => ({
      status, retry, saveFailed, data, goals: data.goals, today,
      notificationsAllowed, refreshPermission, ...actions,
    }),
    [status, retry, saveFailed, data, today, notificationsAllowed, refreshPermission, actions],
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(Context);
  if (!value) throw new Error('useApp must be used inside AppProvider');
  return value;
}
