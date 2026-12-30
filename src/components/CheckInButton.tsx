import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Platform, type StyleProp, type ViewStyle } from 'react-native';

import { checkInOn, isComplete, type Goal } from '@/lib/goals';
import { useApp } from '@/state/AppState';
import { Button, ConfirmSheet } from './ui';

export function CheckInButton({ goal, large = false, style }: { goal: Goal; large?: boolean; style?: StyleProp<ViewStyle> }) {
  const { today, checkIn, undoCheckIn } = useApp();
  const [asking, setAsking] = useState(false);
  const size = large ? 'medium' : 'small';

  if (checkInOn(goal, today)) {
    return (
      <>
        <Button
          title={large ? 'Checked in today' : 'Checked in'} icon="check-all" kind="mint" size={size} style={style}
          accessibilityLabel={`${goal.name}: checked in today`}
          accessibilityHint="Lets you undo today's check-in"
          onPress={() => setAsking(true)}
        />
        <ConfirmSheet
          visible={asking}
          title="Undo today's check-in?"
          body={`“${goal.name}” will go back to ${goal.checkIns.length - 1} of ${goal.target}.`}
          confirm="Undo check-in"
          onConfirm={() => { undoCheckIn(goal.id); setAsking(false); }}
          onClose={() => setAsking(false)}
        />
      </>
    );
  }
  if (isComplete(goal)) {
    return <Button title="Completed" icon="check-decagram" kind="mint" size={size} style={[style, { opacity: 1 }]} disabled />;
  }
  return (
    <Button
      title={large ? 'Check in today' : 'Check in'} icon="check" size={size} style={style}
      accessibilityLabel={`Check in: ${goal.name}`}
      onPress={() => {
        checkIn(goal.id);
        if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      }}
    />
  );
}
