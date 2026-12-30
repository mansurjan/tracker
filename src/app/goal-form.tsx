import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { MonthCalendar, MonthSwitcher } from '@/components/MonthCalendar';
import { BackHeader, Screen, StepDots } from '@/components/Screen';
import { colors, fonts } from '@/components/theme';
import { Button, Card, Chip, Icon, RoundButton, Txt } from '@/components/ui';
import {
  addMonths, endOfMonth, formatDayWithYear, formatMonth, monthKey, ordinal, WEEKDAY_LETTERS, WEEKDAYS,
} from '@/lib/dates';
import {
  CATEGORIES, countPlannedDays, currentSchedule, EVERY_DAY, MAX_NAME, MAX_TARGET, TEMPLATES, validateGoal,
  type GoalInput,
} from '@/lib/goals';
import { goBack } from '@/lib/navigation';
import { plural } from '@/lib/stats';
import { useApp } from '@/state/AppState';

export default function GoalForm() {
  const { id, template } = useLocalSearchParams<{ id?: string; template?: string }>();
  const { goals, today, addGoal, updateGoal } = useApp();
  const editing = goals.find((g) => g.id === id);

  const [input, setInput] = useState<GoalInput>(() => {
    if (editing) {
      return {
        name: editing.name, category: editing.category, dueOn: editing.dueOn,
        target: editing.target, schedule: currentSchedule(editing),
      };
    }
    const t = TEMPLATES.find((x) => x.id === template);
    return {
      name: t?.name ?? '',
      category: t?.category ?? CATEGORIES[0],
      schedule: t?.schedule ?? { kind: 'weekly', days: EVERY_DAY },
      target: t?.target ?? 20,
      dueOn: endOfMonth(addMonths(monthKey(today), t?.dueInMonths ?? 3)),
    };
  });
  // Kept so switching between weekly and monthly does not lose the choice.
  const [weekDays, setWeekDays] = useState(input.schedule.kind === 'weekly' ? input.schedule.days : EVERY_DAY);
  const [monthDay, setMonthDay] = useState(input.schedule.kind === 'monthly' ? input.schedule.day : 1);
  const [targetText, setTargetText] = useState(String(input.target));
  const [pickingDate, setPickingDate] = useState(false);
  const [month, setMonth] = useState(monthKey(input.dueOn));
  const [submitted, setSubmitted] = useState(false);
  const saved = useRef(false);

  const set = (patch: Partial<GoalInput>) => setInput((i) => ({ ...i, ...patch }));
  const setTarget = (target: number) => {
    set({ target });
    setTargetText(target > 0 ? String(target) : '');
  };
  const setDays = (days: number[]) => {
    setWeekDays(days);
    set({ schedule: { kind: 'weekly', days } });
  };
  const setDay = (day: number) => {
    setMonthDay(day);
    set({ schedule: { kind: 'monthly', day } });
  };

  const problems = validateGoal(input, today, editing);
  const errors = submitted ? problems : {};
  const done = editing?.checkIns.length ?? 0;
  const plannedDays = done + countPlannedDays(input.schedule, today, input.dueOn);

  const submit = () => {
    setSubmitted(true);
    if (Object.keys(problems).length > 0 || saved.current) return;
    saved.current = true; // a quick double tap must not add the goal twice
    if (editing) {
      updateGoal(editing.id, input);
      goBack('/goals');
    } else {
      router.replace({ pathname: '/reminder', params: { id: addGoal(input), setup: '1' } });
    }
  };

  return (
    <Screen footer={<Button title={editing ? 'Save changes' : 'Continue'} onPress={submit} />}>
      <BackHeader onBack={() => goBack(editing ? '/goals' : '/new-goal')} center={editing ? <Txt variant="small">Edit goal</Txt> : <StepDots step={1} />} />
      <Txt variant="title" accessibilityRole="header">{editing ? 'Edit goal' : 'Create goal'}</Txt>
      <Txt style={{ marginTop: 6, marginBottom: 28 }}>Keep it small enough to do on a busy day.</Txt>

      <View style={{ gap: 16 }}>
        <Card style={styles.field}>
          <Txt variant="section">Goal name</Txt>
          <TextInput
            accessibilityLabel="Goal name"
            value={input.name}
            onChangeText={(name) => set({ name })}
            placeholder="Walk after lunch"
            placeholderTextColor="#767C79"
            maxLength={MAX_NAME}
            maxFontSizeMultiplier={1.4}
            returnKeyType="done"
            autoFocus={!editing && !template}
            style={styles.input}
          />
          <FieldError text={errors.name} />
          <View style={styles.wrapRow}>
            {CATEGORIES.map((c) => (
              <Chip key={c} title={c} selected={input.category === c} onPress={() => set({ category: c })} />
            ))}
          </View>
        </Card>

        <Card style={styles.field}>
          <Txt variant="section">Check-in days</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Chip title="Weekly" selected={input.schedule.kind === 'weekly'} onPress={() => setDays(weekDays)} />
            <Chip title="Monthly" selected={input.schedule.kind === 'monthly'} onPress={() => setDay(monthDay)} />
          </View>
          {input.schedule.kind === 'weekly' ? (
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {WEEKDAY_LETTERS.map((letter, i) => {
                const selected = weekDays.includes(i);
                return (
                  <Chip
                    key={i} title={letter} label={WEEKDAYS[i]} selected={selected}
                    onPress={() => setDays(selected ? weekDays.filter((d) => d !== i) : [...weekDays, i].sort((a, b) => a - b))}
                    style={styles.dayChip}
                  />
                );
              })}
            </View>
          ) : (
            <View style={styles.stepper}>
              <RoundButton filled icon="minus" label="Earlier day" disabled={monthDay <= 1} onPress={() => setDay(monthDay - 1)} />
              <Txt variant="label" style={{ flex: 1, textAlign: 'center' }}>On the {ordinal(monthDay)}</Txt>
              <RoundButton filled icon="plus" label="Later day" disabled={monthDay >= 31} onPress={() => setDay(monthDay + 1)} />
            </View>
          )}
          <FieldError text={errors.schedule} />
        </Card>

        <Card style={styles.field}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Due date, ${formatDayWithYear(input.dueOn)}`}
            accessibilityState={{ expanded: pickingDate }}
            onPress={() => { setMonth(monthKey(input.dueOn)); setPickingDate(!pickingDate); }}
            style={styles.dateRow}
          >
            <View style={{ flex: 1 }}>
              <Txt variant="section">Due date</Txt>
              <Txt variant="small">{formatDayWithYear(input.dueOn)}</Txt>
            </View>
            <Icon name={pickingDate ? 'chevron-up' : 'chevron-down'} />
          </Pressable>
          {pickingDate && (
            <>
              <View style={styles.monthRow}>
                <Txt variant="label">{formatMonth(month)}</Txt>
                <MonthSwitcher month={month} onChange={setMonth} min={monthKey(today)} max={addMonths(monthKey(today), 120)} />
              </View>
              <MonthCalendar
                month={month}
                cell={(day) => (day === input.dueOn ? 'filled' : day < today ? 'disabled' : day === today ? 'outlined' : 'plain')}
                onPick={(dueOn) => { set({ dueOn }); setPickingDate(false); }}
              />
            </>
          )}
          <FieldError text={errors.dueOn} />
        </Card>

        <Card style={styles.field}>
          <Txt variant="section">Check-ins to finish</Txt>
          <View style={styles.stepper}>
            <RoundButton filled icon="minus" label="Fewer check-ins" disabled={input.target <= Math.max(1, done)} onPress={() => setTarget(input.target - 1)} />
            <TextInput
              accessibilityLabel="Number of check-ins to finish"
              value={targetText}
              onChangeText={(text) => {
                const digits = text.replace(/\D/g, '');
                setTargetText(digits);
                set({ target: Number(digits) });
              }}
              keyboardType="number-pad"
              maxLength={3}
              selectTextOnFocus
              maxFontSizeMultiplier={1.3}
              style={styles.target}
            />
            <RoundButton filled icon="plus" label="More check-ins" disabled={input.target >= MAX_TARGET} onPress={() => setTarget(input.target + 1)} />
          </View>
          {plannedDays > 0 && plannedDays <= MAX_TARGET && plannedDays !== input.target && (
            <View style={styles.hint}>
              <Txt variant="caption" style={{ flex: 1 }}>
                {input.target > plannedDays
                  ? `Only ${plural(plannedDays, 'check-in')} fit before your due date.`
                  : `Up to ${plural(plannedDays, 'check-in')} fit before your due date.`}
              </Txt>
              <Chip title={`Use ${plannedDays}`} selected={false} onPress={() => setTarget(plannedDays)} />
            </View>
          )}
          <FieldError text={errors.target} />
        </Card>
        {Object.keys(errors).length > 0 && <FieldError text="Fix the marked fields above to continue." />}
      </View>
    </Screen>
  );
}

function FieldError({ text }: { text?: string }) {
  if (!text) return null;
  return <Txt variant="caption" accessibilityLiveRegion="polite" style={{ color: colors.danger, fontFamily: fonts.medium }}>{text}</Txt>;
}

const styles = StyleSheet.create({
  field: { gap: 12 },
  input: { fontFamily: fonts.regular, fontSize: 16, color: colors.text, backgroundColor: colors.grey, borderRadius: 16, paddingHorizontal: 16, minHeight: 48 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  dayChip: { flex: 1, paddingHorizontal: 0, minHeight: 40 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  target: { flex: 1, minWidth: 0, textAlign: 'center', fontFamily: fonts.mono, fontSize: 26, color: colors.text, minHeight: 48, paddingVertical: 0 },
  dateRow: { flexDirection: 'row', alignItems: 'center' },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});
