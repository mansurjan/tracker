import { MaterialIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { colors, fonts } from '@/components/theme';
import { Badge, Button, Card, Icon, Txt } from '@/components/ui';

export default function Welcome() {
  return (
    <Screen footer={<Button title="Start" onPress={() => router.push('/new-goal')} />}>
      <View style={styles.header}>
        <View style={styles.logo}><MaterialIcons name="eco" size={18} color="#FFFFFF" /></View>
        <Txt variant="label" style={{ flex: 1, fontSize: 16 }}>Goals 2027</Txt>
        <Badge tone="grey">Offline & private</Badge>
      </View>
      <View style={{ flex: 1, justifyContent: 'center', paddingTop: 48 }}>
        <Card style={{ gap: 8 }}>
          <View style={styles.cardHeader}>
            <Txt variant="small" style={{ color: colors.green, fontFamily: fonts.medium }}>2027 Planner</Txt>
            <Txt variant="mono">Day 1</Txt>
          </View>
          <View style={[styles.row, { backgroundColor: colors.mint }]}>
            <View style={[styles.dot, { backgroundColor: colors.green }]}><Icon name="check" size={14} color="#FFFFFF" /></View>
            <Txt variant="small" style={{ color: colors.green, fontFamily: fonts.medium }}>Daily quiet check-ins</Txt>
          </View>
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.border }]} />
            <Txt variant="small">Steady weekly progress</Txt>
          </View>
        </Card>
        <Txt variant="hero" accessibilityRole="header" style={{ marginTop: 32 }}>Reach your 2027 goals</Txt>
        <Txt style={{ marginTop: 8 }}>
          A calm space for daily check-ins and steady progress. Everything stays on your device.
        </Txt>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.green, alignItems: 'center', justifyContent: 'center' },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingHorizontal: 12, borderRadius: 24, backgroundColor: colors.grey },
  dot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
