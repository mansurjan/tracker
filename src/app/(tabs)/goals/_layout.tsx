import { Stack } from 'expo-router';

import { colors } from '@/components/theme';

export const unstable_settings = { anchor: 'index' };

export default function GoalsLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
