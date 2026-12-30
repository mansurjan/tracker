import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, GUTTER, MAX_WIDTH } from './theme';
import { Icon, Txt, type IconName } from './ui';

const TABS: Record<string, { title: string; icon: IconName; active: IconName }> = {
  goals: { title: 'Goals', icon: 'check-circle-outline', active: 'check-circle' },
  progress: { title: 'Progress', icon: 'calendar-blank-outline', active: 'calendar-blank' },
  review: { title: 'Review', icon: 'creation-outline', active: 'creation' },
};

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.pill} accessibilityRole="tablist">
        {state.routes.map((route, index) => {
          const tab = TABS[route.name];
          if (!tab) return null;
          const focused = state.index === index;
          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={tab.title}
              accessibilityState={{ selected: focused }}
              onPress={() => {
                const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                if (!focused && !event.defaultPrevented) navigateToTab(route.key);
              }}
              style={[styles.tab, focused && { backgroundColor: colors.mint }]}
            >
              <Icon name={focused ? tab.active : tab.icon} size={20} color={focused ? colors.green : colors.muted} />
              <Txt
                variant="caption"
                maxFontSizeMultiplier={1.2}
                style={{ color: focused ? colors.green : colors.muted, fontFamily: focused ? fonts.medium : fonts.regular }}
              >
                {tab.title}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.background, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12, paddingHorizontal: GUTTER, alignItems: 'center' },
  pill: { flexDirection: 'row', width: '100%', maxWidth: MAX_WIDTH - GUTTER * 2, backgroundColor: colors.card, borderRadius: 999, borderWidth: 1, borderColor: colors.border, padding: 6 },
  tab: { flex: 1, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingVertical: 7, gap: 1 },
});
