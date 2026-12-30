import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { MonthCalendar, MonthSwitcher } from '@/components/MonthCalendar';
import { PageHeader, Screen } from '@/components/Screen';
import { colors, fonts } from '@/components/theme';
import { Card, Icon, ProgressBar, Txt } from '@/components/ui';
import { formatMonth, monthKey, type DayKey } from '@/lib/dates';
import { currentStreak, dayStatus, overallPercent, progressTip } from '@/lib/stats';
import { useApp } from '@/state/AppState';

export default function Progress() {
  const { goals, today } = useApp();
  const thisMonth = monthKey(today);
  // Follows the current month until another one is chosen.
  const [picked, setPicked] = useState<string | null>(null);
  const month = picked ?? thisMonth;
  const firstMonth = goals.reduce((min, g) => (g.createdOn < min ? g.createdOn : min), today).slice(0, 7);

  const value = overallPercent(goals);
  const streak = currentStreak(goals, today);
  const tip = progressTip(goals, today);

  const describe = (day: DayKey) =>
    ({ done: 'done', missed: 'missed', rest: day === today ? 'today' : 'nothing planned', future: 'upcoming' })[dayStatus(goals, day, today)];
  const cell = (day: DayKey) => {
    const status = dayStatus(goals, day, today);
    if (status === 'done') return 'filled';
    if (day === today) return 'today';
    return ({ missed: 'outlined', rest: 'plain', future: 'soft' } as const)[status];
  };

  return (
    <Screen inTabs>
      <PageHeader
        overline={formatMonth(month)} title="Progress"
        trailing={
          firstMonth < thisMonth && (
            <MonthSwitcher month={month} min={firstMonth} max={thisMonth} onChange={(m) => setPicked(m === thisMonth ? null : m)} />
          )
        }
      />
      <View style={{ gap: 32 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={styles.stat}>
            <Txt variant="small">Percent complete</Txt>
            <View>
              <Txt style={[styles.number, { color: colors.green }]}>{value}%</Txt>
              <ProgressBar value={value} height={8} />
            </View>
          </Card>
          <Card style={styles.stat}>
            <Txt variant="small">Current streak</Txt>
            <Txt style={styles.number}>
              {streak} <Txt variant="small">{streak === 1 ? 'day' : 'days'}</Txt>
            </Txt>
          </Card>
        </View>

        <Card>
          <View style={styles.legend}>
            <Txt variant="section" style={{ flex: 1 }}>Check-in calendar</Txt>
            <View style={[styles.dot, { backgroundColor: colors.green, borderColor: colors.green }]} />
            <Txt variant="caption">Done</Txt>
            <View style={[styles.dot, { marginLeft: 6 }]} />
            <Txt variant="caption">Missed</Txt>
          </View>
          <MonthCalendar month={month} cell={cell} describe={describe} />
        </Card>

        <Card tone="mint" style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="lightbulb-outline" color={colors.green} />
            <Txt variant="section" style={{ flex: 1 }}>{tip.title}</Txt>
          </View>
          <Txt variant="small" style={{ lineHeight: 22 }}>{tip.body}</Txt>
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stat: { flex: 1, minHeight: 120, justifyContent: 'space-between' },
  number: { fontFamily: fonts.semibold, fontSize: 26, lineHeight: 34, color: colors.text },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: 16 },
  dot: { width: 10, height: 10, borderRadius: 5, borderWidth: 1, borderColor: colors.muted },
});
