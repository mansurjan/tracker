import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';

import { CheckInButton } from '@/components/CheckInButton';
import { BackHeader, Screen } from '@/components/Screen';
import { colors } from '@/components/theme';
import { Badge, Button, Card, ConfirmSheet, Icon, ListRow, ProgressBar, Toggle, Txt } from '@/components/ui';
import { formatDayWithWeekday, formatDayWithYear, formatTime } from '@/lib/dates';
import { currentSchedule, describeSchedule, isComplete, percent } from '@/lib/goals';
import { goBack } from '@/lib/navigation';
import { askForReminders } from '@/lib/reminders';
import { plural } from '@/lib/stats';
import { useApp } from '@/state/AppState';

const RECENT = 3;

export default function GoalDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { goals, today, setReminder, deleteGoal, notificationsAllowed, refreshPermission } = useApp();
  const goal = goals.find((g) => g.id === id);
  const [showAll, setShowAll] = useState(false);
  const [deleting, setDeleting] = useState(false);

  if (!goal) return <Redirect href="/goals" />;

  const { reminder } = goal;
  const value = percent(goal.checkIns.length, goal.target);
  const complete = isComplete(goal);
  const overdue = goal.dueOn < today && !complete;
  const history = [...goal.checkIns].reverse();
  const blocked = reminder.enabled && !notificationsAllowed;
  const active = !complete && !overdue;

  const toggle = async (enabled: boolean) => {
    // If the phone says no, the card below the switch explains how to allow it.
    if (enabled) {
      await askForReminders().catch(() => false);
      await refreshPermission();
    }
    setReminder(goal.id, { ...reminder, enabled });
  };

  return (
    <Screen inTabs>
      <BackHeader onBack={() => goBack('/goals')} center={<Txt variant="small">Goal detail</Txt>} trailing={<Badge>{goal.category}</Badge>} />
      <View style={{ gap: 32 }}>
        <Card>
          <Txt variant="title" accessibilityRole="header">{goal.name}</Txt>
          <Txt variant="small" style={overdue && { color: colors.danger }}>
            {overdue ? 'Past due since' : 'Due'} {formatDayWithYear(goal.dueOn)}
          </Txt>
          <View style={styles.numbers}>
            <Txt variant="small">{goal.checkIns.length} of {goal.target} check-ins</Txt>
            <Txt variant="mono" style={{ color: colors.green }}>{value}%</Txt>
          </View>
          <ProgressBar value={value} height={12} label="Progress" />
          <CheckInButton goal={goal} large style={{ marginTop: 16 }} />
        </Card>

        {active && (
          <Card style={styles.reminder}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Reminder time, ${formatTime(reminder.hour, reminder.minute)}`}
              accessibilityHint="Change the time"
              onPress={() => router.push({ pathname: '/reminder', params: { id: goal.id } })}
              style={({ pressed }) => [styles.reminderText, pressed && { opacity: 0.6 }]}
            >
              <View style={styles.bell}><Icon name={reminder.enabled && !blocked ? 'bell-outline' : 'bell-off-outline'} size={18} color={colors.green} /></View>
              <View style={{ flex: 1 }}>
                <Txt variant="section">{currentSchedule(goal).kind === 'monthly' ? 'Monthly reminder' : 'Daily reminder'}</Txt>
                <Txt variant="mono" style={{ fontSize: 12 }}>
                  {formatTime(reminder.hour, reminder.minute, true)} · {describeSchedule(currentSchedule(goal))}
                </Txt>
              </View>
            </Pressable>
            <Toggle label="Reminder" value={reminder.enabled} onChange={toggle} />
          </Card>
        )}
        {active && blocked && (
          <Card tone="mint" style={{ marginTop: -20, gap: 12 }}>
            <Txt variant="small">Your phone is blocking notifications for this app, so this reminder will not arrive.</Txt>
            <Button title="Open Settings" size="small" onPress={() => Linking.openSettings().catch(() => {})} style={{ alignSelf: 'flex-start' }} />
          </Card>
        )}

        <Card style={{ gap: 8 }}>
          <Txt variant="section" style={{ marginBottom: 4 }}>Recent check-ins</Txt>
          {history.length === 0 && <Txt variant="small">Your check-ins will show up here with the time you made them.</Txt>}
          {(showAll ? history : history.slice(0, RECENT)).map((c) => (
            <ListRow key={c.day} title={formatDayWithWeekday(c.day)} trailing={formatTime(c.hour, c.minute)} />
          ))}
          {history.length > RECENT && (
            <Button title={showAll ? 'Show fewer' : `Show all ${history.length}`} size="medium" kind="plain" onPress={() => setShowAll(!showAll)} />
          )}
        </Card>

        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: -12 }}>
          <Button title="Edit goal" icon="pencil-outline" size="medium" kind="plain" onPress={() => router.push({ pathname: '/goal-form', params: { id: goal.id } })} />
          <Button title="Delete" icon="trash-can-outline" size="medium" kind="danger" onPress={() => setDeleting(true)} />
        </View>
      </View>

      <ConfirmSheet
        visible={deleting}
        danger
        title="Delete this goal?"
        body={
          goal.checkIns.length > 0
            ? `“${goal.name}” and its ${plural(goal.checkIns.length, 'check-in')} will be removed from this phone. There is no copy to restore.`
            : `“${goal.name}” will be removed from this phone.`
        }
        confirm="Delete goal"
        onConfirm={() => { setDeleting(false); goBack('/goals'); deleteGoal(goal.id); }}
        onClose={() => setDeleting(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  numbers: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, marginBottom: 6 },
  reminder: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  reminderText: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  bell: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
});
