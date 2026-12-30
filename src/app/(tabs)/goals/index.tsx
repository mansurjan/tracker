import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { CheckInButton } from '@/components/CheckInButton';
import { PageHeader, Screen } from '@/components/Screen';
import { colors, fonts } from '@/components/theme';
import { Badge, Button, Card, ProgressBar, Txt } from '@/components/ui';
import { formatDayWithWeekday, formatDayWithYear } from '@/lib/dates';
import { isComplete, percent, type Goal } from '@/lib/goals';
import { todaySummary } from '@/lib/stats';
import { useApp } from '@/state/AppState';

export default function Goals() {
  const { goals, today } = useApp();
  const active = goals.filter((g) => !isComplete(g));
  const completed = goals.filter(isComplete);
  const { done, total } = todaySummary(goals, today);

  return (
    <Screen inTabs>
      <PageHeader
        overline={formatDayWithWeekday(today)} title="Goals"
        trailing={goals.length > 0 && <Badge>{active.length} active</Badge>}
      />
      {goals.length === 0 ? (
        <Card style={{ gap: 6 }}>
          <Txt variant="cardTitle">No goals yet</Txt>
          <Txt variant="small">Add one small goal and check in when you do it. That is all it takes to start.</Txt>
        </Card>
      ) : (
        <View style={styles.summary}>
          <View style={styles.dot} />
          <Txt variant="small" style={{ flex: 1, color: colors.text, fontFamily: fonts.medium }}>
            {total === 0 ? 'Nothing planned today' : `${done} of ${total} checked in today`}
          </Txt>
          <View style={{ width: 64 }}><ProgressBar value={total === 0 ? 0 : (done / total) * 100} height={8} /></View>
        </View>
      )}

      <View style={{ gap: 16 }}>
        {active.map((g) => <GoalCard key={g.id} goal={g} />)}
      </View>
      <Button title="Add goal" icon="plus" onPress={() => router.push('/new-goal')} style={{ marginTop: 32 }} />
      {completed.length > 0 && (
        <View style={{ gap: 16, marginTop: 36 }}>
          <Txt variant="section">Completed</Txt>
          {completed.map((g) => <GoalCard key={g.id} goal={g} />)}
        </View>
      )}
    </Screen>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const { today } = useApp();
  const value = percent(goal.checkIns.length, goal.target);
  const overdue = goal.dueOn < today && !isComplete(goal);
  return (
    <Card style={{ padding: 0 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${goal.name}, ${value}% complete, due ${formatDayWithYear(goal.dueOn)}`}
        onPress={() => router.push({ pathname: '/goals/[id]', params: { id: goal.id } })}
        style={({ pressed }) => [styles.open, pressed && { opacity: 0.6 }]}
      >
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Txt variant="cardTitle" style={{ flex: 1 }}>{goal.name}</Txt>
          <Txt variant="mono" style={{ color: colors.green, marginTop: 2 }}>{value}%</Txt>
        </View>
        <Txt variant="small" style={[{ marginBottom: 10 }, overdue && { color: colors.danger }]}>
          {overdue ? 'Past due since' : 'Due'} {formatDayWithYear(goal.dueOn)}
        </Txt>
        <ProgressBar value={value} />
      </Pressable>
      <View style={styles.actions}>
        <Txt variant="caption" style={{ flex: 1 }}>{goal.checkIns.length} of {goal.target} check-ins</Txt>
        <CheckInButton goal={goal} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  summary: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 999, minHeight: 40, paddingVertical: 8, paddingHorizontal: 16, marginBottom: 32 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.green },
  open: { paddingHorizontal: 20, paddingTop: 20 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 20 },
});
