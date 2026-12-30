import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as Notifications from 'expo-notifications';
import { renderRouter } from 'expo-router/testing-library';

import { toDayKey } from '@/lib/dates';
import { createGoal } from '@/lib/goals';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('expo-font', () => ({ ...jest.requireActual('expo-font'), useFonts: () => [true, null] }));
jest.mock('expo-notifications', () => ({
  setNotificationHandler: jest.fn(),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
  scheduleNotificationAsync: jest.fn(async () => 'id'),
  dismissAllNotificationsAsync: jest.fn(async () => {}),
  useLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  AndroidImportance: { DEFAULT: 5 },
  IosAuthorizationStatus: { PROVISIONAL: 3 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
}));

const mocked = jest.mocked(Notifications);
const permission = (granted: boolean) => ({ granted }) as Notifications.NotificationPermissionsStatus;
const KEY = 'goals2027/data';

/** What the phone would hold after the latest "replace everything". */
function scheduled() {
  const lastCancel = Math.max(...mocked.cancelAllScheduledNotificationsAsync.mock.invocationCallOrder);
  return mocked.scheduleNotificationAsync.mock.calls
    .filter((_, i) => mocked.scheduleNotificationAsync.mock.invocationCallOrder[i] > lastCancel)
    .map(([request]) => request);
}
const press = async (target: string | RegExp) => {
  await act(async () => { await fireEvent.press(await screen.findByRole('button', { name: target })); });
};
const open = async () => { await renderRouter('./src/app', { initialUrl: '/' }); };

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  mocked.getPermissionsAsync.mockResolvedValue(permission(false));
  mocked.requestPermissionsAsync.mockImplementation(async () => {
    mocked.getPermissionsAsync.mockResolvedValue(permission(true));
    return permission(true);
  });
  mocked.useLastNotificationResponse.mockReturnValue(null);
});

test('first goal: template, reminder, check-in, saved on the phone', async () => {
  await open();
  await press('Start');
  await press(/^Read 20 pages daily/);
  await press('Continue');
  await press('Remind me');
  await screen.findByText('0 of 1 checked in today');

  expect(mocked.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(scheduled()).toHaveLength(60));
  expect(scheduled()[0].content.title).toBe('Read 20 pages daily');
  const first = (scheduled()[0].trigger as { date: Date }).date;
  expect([first.getHours(), first.getMinutes()]).toEqual([8, 30]);
  expect(first.getTime()).toBeGreaterThan(Date.now());

  await press(/^Check in: Read/);
  await screen.findByText('1 of 1 checked in today');
  // Today stays quiet once it is done.
  await waitFor(() => {
    expect(scheduled()).toHaveLength(60);
    expect(toDayKey((scheduled()[0].trigger as { date: Date }).date) > toDayKey(new Date())).toBe(true);
  });
  const saved = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '{}');
  expect(saved).toMatchObject({ onboarded: true, goals: [{ reminder: { enabled: true }, checkIns: [{}] }] });
});

test('blocked notifications are explained and nothing is scheduled', async () => {
  mocked.requestPermissionsAsync.mockResolvedValue(permission(false));
  await open();
  await press('Start');
  await press(/^Run 5k/);
  await press('Continue');
  await press('Remind me');
  await screen.findByText('Notifications are off');
  await press('Cancel');
  await screen.findByText(/checked in today|Nothing planned today/);
  expect(mocked.scheduleNotificationAsync).not.toHaveBeenCalled();
});

test('tapping a reminder that started the app opens its goal', async () => {
  const today = toDayKey(new Date());
  const goal = createGoal(
    'g1', { name: 'Stretch', category: 'Other', dueOn: today, target: 5, schedule: { kind: 'weekly', days: [0, 1, 2, 3, 4, 5, 6] } },
    { enabled: true, hour: 8, minute: 30 }, today,
  );
  await AsyncStorage.setItem(KEY, JSON.stringify({ version: 1, onboarded: true, lastTime: { hour: 8, minute: 30 }, goals: [goal] }));
  const tap = { notification: { request: { identifier: 'n1', content: { data: { goalId: 'g1' } } } } };
  let response: unknown = tap;
  mocked.useLastNotificationResponse.mockImplementation(() => response as Notifications.NotificationResponse);
  mocked.clearLastNotificationResponse.mockImplementation(() => { response = null; });
  await open();
  await screen.findByText('Goal detail');
  expect(mocked.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
});

test('unreadable data is kept as a backup, and a storage failure never overwrites it', async () => {
  await AsyncStorage.setItem(KEY, '{broken');
  await open();
  await screen.findByText('Reach your 2027 goals');
  const keys = await AsyncStorage.getAllKeys();
  const backup = keys.find((k) => k.includes('unreadable-backup'));
  expect(await AsyncStorage.getItem(backup!)).toBe('{broken');
});

test('a failed read offers another try', async () => {
  jest.mocked(AsyncStorage.getItem).mockRejectedValueOnce(new Error('disk'));
  await open();
  await screen.findByText('Your goals could not be read');
  expect(AsyncStorage.setItem).not.toHaveBeenCalled();
  await press('Try again');
  await screen.findByText('Reach your 2027 goals');
});
