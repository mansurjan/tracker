import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, GUTTER, MAX_WIDTH } from './theme';
import { RoundButton, Txt } from './ui';

/** Scrolling page with an optional footer that stays above the keyboard and the home indicator. */
export function Screen({ children, footer, inTabs = false }: {
  children: ReactNode; footer?: ReactNode; inTabs?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 20, paddingBottom: footer || inTabs ? 28 : insets.bottom + 28 }]}
      >
        {children}
      </ScrollView>
      {footer && <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>{footer}</View>}
    </KeyboardAvoidingView>
  );
}

/** Small line of context above a large title, as on every tab. */
export function PageHeader({ overline, title, trailing }: { overline: string; title: string; trailing?: ReactNode }) {
  return (
    <View style={styles.pageHeader}>
      <View style={{ flex: 1 }}>
        <Txt variant="small">{overline}</Txt>
        <Txt variant="title" accessibilityRole="header">{title}</Txt>
      </View>
      {trailing}
    </View>
  );
}

export function BackHeader({ onBack, center, trailing }: { onBack: () => void; center?: ReactNode; trailing?: ReactNode }) {
  // On narrow phones or with large text there is no room for all three.
  const { width, fontScale } = useWindowDimensions();
  const crowded = !!trailing && width / Math.min(fontScale, 1.4) < 360;
  return (
    <View style={styles.backHeader}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>
        <RoundButton icon="arrow-left" label="Back" onPress={onBack} />
      </View>
      {!crowded && center}
      <View style={{ flex: 1, alignItems: 'flex-end' }}>{trailing}</View>
    </View>
  );
}

/** Two-part progress mark: create a goal, then set its reminder. */
export function StepDots({ step }: { step: 1 | 2 }) {
  return (
    <View accessible accessibilityLabel={`Step ${step} of 2`} style={{ flexDirection: 'row', gap: 8 }}>
      {[1, 2].map((n) => (
        <View key={n} style={{ width: n === step ? 32 : 8, height: 8, borderRadius: 4, backgroundColor: n > step ? colors.border : colors.green }} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER },
  footer: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, paddingTop: 12 },
  pageHeader: { flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginBottom: 28 },
  backHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 32, minHeight: 44 },
});
