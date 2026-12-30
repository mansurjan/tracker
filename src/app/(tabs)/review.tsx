import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { PageHeader, Screen } from '@/components/Screen';
import { colors, fonts } from '@/components/theme';
import { Button, Card, Icon, ListRow, Txt } from '@/components/ui';
import { formatDay, formatTime } from '@/lib/dates';
import { askForReminders } from '@/lib/reminders';
import { plural, weeklyReview, type ReviewRow } from '@/lib/stats';
import { useApp } from '@/state/AppState';

export default function Review() {
  const { goals, today, setReminder, refreshPermission } = useApp();
  const [planned, setPlanned] = useState<{ body: string; goalId: string } | null>(null);
  const review = weeklyReview(goals, today);
  const { next } = review;
  const openGoal = (id: string) => router.push({ pathname: '/goals/[id]', params: { id } }, { withAnchor: true });

  const plan = async () => {
    if (next.kind === 'edit') {
      router.push({ pathname: '/goal-form', params: { id: next.goalId } });
    } else if (next.kind === 'keep') {
      router.navigate('/goals');
    } else {
      const allowed = await askForReminders().catch(() => false);
      await refreshPermission();
      setReminder(next.goalId, next.reminder);
      const name = goals.find((g) => g.id === next.goalId)?.name;
      const time = formatTime(next.reminder.hour, next.reminder.minute);
      setPlanned({
        goalId: next.goalId,
        body: allowed
          ? `“${name}” now has a ${time} reminder.`
          : `“${name}” is planned for ${time}, but your phone is blocking notifications. Open the goal to fix it.`,
      });
    }
  };
  const showPlanned = planned && goals.some((g) => g.id === planned.goalId);

  return (
    <Screen inTabs>
      <PageHeader overline={`${formatDay(review.from)} – ${formatDay(review.to)}`} title="Weekly review" />
      <View style={{ gap: 32 }}>
        <Section
          title="Done" count={review.doneCount} rows={review.done} done onOpen={openGoal}
          empty="No check-ins in the last seven days."
        />
        <Section
          title="Missed" count={review.missedCount} rows={review.missed} done={false} onOpen={openGoal}
          empty={goals.length > 0 ? 'Nothing missed. Nice and steady.' : 'Nothing planned yet.'}
        />
        <Card tone="mint" style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={showPlanned ? 'check' : 'arrow-right'} color={colors.green} />
            <Txt variant="cardTitle">{showPlanned ? 'Planned for next week' : 'One next step'}</Txt>
          </View>
          {goals.length === 0 ? (
            <>
              <Txt>Add your first goal, then come back here to see how the week went.</Txt>
              <Button title="Add goal" size="medium" onPress={() => router.push('/new-goal')} style={{ marginTop: 8 }} />
            </>
          ) : showPlanned ? (
            <>
              <Txt accessibilityLiveRegion="polite">{planned.body}</Txt>
              <Button title="See goal" size="medium" onPress={() => openGoal(planned.goalId)} style={{ marginTop: 8 }} />
            </>
          ) : (
            <>
              <Txt>{next.body}</Txt>
              <Button
                title={{ reminder: 'Plan for next week', edit: 'Adjust this goal', keep: 'See your goals' }[next.kind]}
                size="medium" onPress={plan} style={{ marginTop: 8 }}
              />
            </>
          )}
        </Card>
      </View>
    </Screen>
  );
}

function Section({ title, count, rows, done, empty, onOpen }: {
  title: string; count: number; rows: ReviewRow[]; done: boolean; empty: string; onOpen: (id: string) => void;
}) {
  return (
    <Card style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
        <Txt variant="cardTitle">{title}</Txt>
        <Txt variant="mono" style={done && { color: colors.green, fontFamily: fonts.mono }}>{plural(count, 'check-in')}</Txt>
      </View>
      {rows.length === 0 && <Txt variant="small">{empty}</Txt>}
      {rows.map((r) => <ListRow key={r.goalId} title={r.name} detail={r.detail} done={done} onPress={() => onOpen(r.goalId)} />)}
    </Card>
  );
}
