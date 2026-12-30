import { Redirect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { BackHandler, Linking, StyleSheet, View } from 'react-native';

import { BackHeader, Screen, StepDots } from '@/components/Screen';
import { colors, fonts } from '@/components/theme';
import { Button, Card, Chip, ConfirmSheet, Icon, RoundButton, Txt } from '@/components/ui';
import { formatTime } from '@/lib/dates';
import { currentSchedule, describeSchedule } from '@/lib/goals';
import { finishAt, goBack } from '@/lib/navigation';
import { askForReminders } from '@/lib/reminders';
import { useApp } from '@/state/AppState';

const PRESETS = [{ hour: 8, minute: 0 }, { hour: 12, minute: 30 }, { hour: 20, minute: 0 }];
const pad = (n: number) => String(n).padStart(2, '0');

export default function SetReminder() {
  const { id, setup } = useLocalSearchParams<{ id: string; setup?: string }>();
  const { goals, data, setReminder, finishOnboarding, refreshPermission } = useApp();
  const goal = goals.find((g) => g.id === id);
  const [time, setTime] = useState(() => {
    const start = goal?.reminder ?? data.lastTime;
    return { hour: start.hour, minute: start.minute };
  });
  const [blocked, setBlocked] = useState(false);
  const [busy, setBusy] = useState(false);

  const leave = useCallback(() => {
    if (!setup) return goBack('/goals');
    finishOnboarding();
    finishAt('/goals');
  }, [setup, finishOnboarding]);

  // The goal is already saved, so Android's back button should not reopen the add-goal steps.
  useEffect(() => {
    if (!setup) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      leave();
      return true;
    });
    return () => subscription.remove();
  }, [setup, leave]);

  if (!goal) return <Redirect href="/goals" />;


  const schedule = currentSchedule(goal);
  const pm = time.hour >= 12;
  const save = async () => {
    setBusy(true);
    const allowed = await askForReminders().catch(() => false);
    await refreshPermission();
    setBusy(false);
    setReminder(goal.id, { enabled: allowed, ...time });
    if (allowed) leave();
    else setBlocked(true);
  };

  return (
    <Screen
      footer={
        <>
          <Button title={setup ? 'Remind me' : 'Save reminder'} onPress={save} disabled={busy} />
          <Button title={setup ? 'Skip for now' : 'Cancel'} kind="plain" onPress={leave} />
        </>
      }
    >
      <BackHeader
        onBack={leave}
        center={setup ? <StepDots step={2} /> : <Txt variant="small" numberOfLines={1}>Reminder</Txt>}
      />
      <Txt variant="title" accessibilityRole="header">Set reminder</Txt>
      <Txt style={{ marginTop: 6, marginBottom: 32, maxWidth: 300 }}>Pick a quiet time each day for your check-in notification.</Txt>

      <Card>
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Txt variant="small">{schedule.kind === 'monthly' ? 'Monthly check-in' : 'Daily check-in'}</Txt>
            <Txt variant="caption" numberOfLines={1}>{goal.name} · {describeSchedule(schedule)}</Txt>
          </View>
          <Icon name="bell-ring-outline" color={colors.green} />
        </View>
        <View style={styles.time} accessibilityLabel={formatTime(time.hour, time.minute)}>
          <Column
            unit="hour" value={pad(time.hour % 12 === 0 ? 12 : time.hour % 12)}
            // Steps within the same half of the day, so AM and PM only change when tapped.
            onStep={(by) => setTime((t) => ({ ...t, hour: ((t.hour + by + 12) % 12) + (t.hour >= 12 ? 12 : 0) }))}
          />
          <Txt style={styles.digits}>:</Txt>
          <Column
            unit="minute" value={pad(time.minute)}
            onStep={(by) => setTime((t) => ({ ...t, minute: (t.minute + by * 5 + 60) % 60 }))}
          />
          <View style={{ gap: 8 }}>
            <Chip title="AM" selected={!pm} onPress={() => setTime((t) => ({ ...t, hour: t.hour % 12 }))} />
            <Chip title="PM" selected={pm} onPress={() => setTime((t) => ({ ...t, hour: (t.hour % 12) + 12 }))} />
          </View>
        </View>
        <View style={styles.presets}>
          {PRESETS.map((p) => (
            <Chip
              key={p.hour} title={formatTime(p.hour, p.minute)} onPress={() => setTime(p)}
              selected={time.hour === p.hour && time.minute === p.minute}
              style={{ flex: 1, paddingHorizontal: 4 }} textStyle={{ fontSize: 13 }}
            />
          ))}
        </View>
      </Card>

      <ConfirmSheet
        visible={blocked}
        title="Notifications are off"
        body="Your phone is blocking notifications for this app. Allow them in Settings, then turn on the reminder from your goal."
        confirm="Open Settings"
        onConfirm={() => { setBlocked(false); Linking.openSettings().catch(() => {}); leave(); }}
        onClose={() => { setBlocked(false); leave(); }}
      />
    </Screen>
  );
}

function Column({ unit, value, onStep }: { unit: string; value: string; onStep: (by: 1 | -1) => void }) {
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <RoundButton filled icon="chevron-up" label={`Later ${unit}`} onPress={() => onStep(1)} />
      <Txt style={styles.digits} maxFontSizeMultiplier={1.2}>{value}</Txt>
      <RoundButton filled icon="chevron-down" label={`Earlier ${unit}`} onPress={() => onStep(-1)} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  time: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22, paddingVertical: 28 },
  digits: { fontFamily: fonts.mono, fontSize: 28, lineHeight: 34, color: colors.text },
  presets: { flexDirection: 'row', gap: 8, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
});
