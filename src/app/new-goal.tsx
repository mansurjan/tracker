import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { BackHeader, Screen, StepDots } from '@/components/Screen';
import { colors } from '@/components/theme';
import { Icon, Txt, type IconName } from '@/components/ui';
import { describeSchedule, TEMPLATES, type Template } from '@/lib/goals';
import { goBack } from '@/lib/navigation';

const ICONS: Record<Template['icon'], IconName> = {
  run: 'run', book: 'book-open-page-variant-outline', piggy: 'piggy-bank-outline',
  meditation: 'meditation', dumbbell: 'dumbbell', language: 'translate',
};

export default function NewGoal() {
  return (
    <Screen>
      <BackHeader onBack={() => goBack('/')} center={<StepDots step={1} />} />
      <Txt variant="title" accessibilityRole="header">Choose a goal</Txt>
      <Txt style={{ marginTop: 6, marginBottom: 28 }}>Start from an idea or write your own. You can change every detail.</Txt>
      <View style={{ gap: 12 }}>
        <Option
          icon="pencil-outline" mint title="Write your own" detail="Start with a blank goal"
          onPress={() => router.push('/goal-form')}
        />
        {TEMPLATES.map((t) => (
          <Option
            key={t.id} icon={ICONS[t.icon]} title={t.name} detail={`${t.category} · ${describeSchedule(t.schedule)}`}
            onPress={() => router.push({ pathname: '/goal-form', params: { template: t.id } })}
          />
        ))}
      </View>
    </Screen>
  );
}

function Option({ icon, title, detail, mint, onPress }: {
  icon: IconName; title: string; detail: string; mint?: boolean; onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${title}, ${detail}`} onPress={onPress}
      style={({ pressed }) => [styles.option, mint && { backgroundColor: colors.mint, borderColor: colors.mintBorder }, pressed && { opacity: 0.7 }]}
    >
      <View style={[styles.icon, mint && { backgroundColor: colors.green }]}>
        <Icon name={icon} color={mint ? '#FFFFFF' : colors.green} />
      </View>
      <View style={{ flex: 1 }}>
        <Txt variant="section">{title}</Txt>
        <Txt variant="caption">{detail}</Txt>
      </View>
      <Icon name="chevron-right" color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 24, padding: 16 },
  icon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
});
