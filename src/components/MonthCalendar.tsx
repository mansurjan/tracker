import { Pressable, StyleSheet, View } from 'react-native';

import {
  addMonths, dayOfMonth, formatDayWithWeekday, formatMonth, monthGrid, WEEKDAY_LETTERS, type DayKey,
} from '@/lib/dates';
import { colors, fonts } from './theme';
import { RoundButton, Txt } from './ui';

export type CellStyle = 'filled' | 'today' | 'outlined' | 'soft' | 'plain' | 'disabled';

/** Month grid used for both the check-in history and picking a due date. */
export function MonthCalendar({ month, cell, describe, onPick }: {
  month: string;
  cell: (day: DayKey) => CellStyle;
  describe?: (day: DayKey) => string;
  onPick?: (day: DayKey) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.week} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {WEEKDAY_LETTERS.map((letter, i) => (
          <Txt key={i} variant="caption" style={styles.letter}>{letter}</Txt>
        ))}
      </View>
      {monthGrid(month).map((week, i) => (
        <View key={i} style={styles.week}>
          {week.map((day, j) => {
            if (!day) return <View key={j} style={styles.cell} />;
            const look = cell(day);
            return (
              <Pressable
                key={day}
                disabled={!onPick || look === 'disabled'}
                accessible
                accessibilityRole={onPick ? 'button' : 'text'}
                accessibilityLabel={[formatDayWithWeekday(day), describe?.(day)].filter(Boolean).join(', ')}
                accessibilityState={onPick ? { selected: look === 'filled', disabled: look === 'disabled' } : undefined}
                onPress={() => onPick?.(day)}
                style={styles.cell}
              >
                <View style={[StyleSheet.absoluteFill, cellStyles[look]]} />
                <Txt
                  variant="mono"
                  maxFontSizeMultiplier={1.2}
                  style={{
                    color: look === 'filled' ? '#FFFFFF' : look === 'today' ? colors.green : colors.muted,
                    fontFamily: look === 'today' ? fonts.monoBold : fonts.mono,
                    opacity: look === 'disabled' ? 0.35 : 1,
                  }}
                >
                  {dayOfMonth(day)}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function MonthSwitcher({ month, onChange, min, max }: {
  month: string; onChange: (month: string) => void; min?: string; max?: string;
}) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <RoundButton
        icon="chevron-left" size={36} label={`Show ${formatMonth(addMonths(month, -1))}`}
        disabled={!!min && month <= min} onPress={() => onChange(addMonths(month, -1))}
      />
      <RoundButton
        icon="chevron-right" size={36} label={`Show ${formatMonth(addMonths(month, 1))}`}
        disabled={!!max && month >= max} onPress={() => onChange(addMonths(month, 1))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 8 },
  letter: { flex: 1, textAlign: 'center', marginBottom: 4 },
  cell: { flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center' },
});

const cellStyles = StyleSheet.create({
  filled: { backgroundColor: colors.green },
  today: { backgroundColor: colors.mint, borderWidth: 2, borderColor: colors.green },
  outlined: { backgroundColor: colors.grey, borderWidth: 1, borderColor: '#D9D9D5' },
  soft: { backgroundColor: colors.grey },
  plain: {},
  disabled: {},
});
