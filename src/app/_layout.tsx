import { Alatsi_400Regular } from '@expo-google-fonts/alatsi/400Regular';
import { Cousine_400Regular } from '@expo-google-fonts/cousine/400Regular';
import { Cousine_700Bold } from '@expo-google-fonts/cousine/700Bold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ReminderTaps } from '@/components/ReminderTaps';
import { colors, GUTTER } from '@/components/theme';
import { Button, Txt } from '@/components/ui';
import { setUpReminders } from '@/lib/reminders';
import { AppProvider, useApp } from '@/state/AppState';

SplashScreen.preventAutoHideAsync().catch(() => {});
setUpReminders();

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <Root />
      </AppProvider>
    </SafeAreaProvider>
  );
}

function Root() {
  const { status, retry, saveFailed } = useApp();
  const [fontsLoaded, fontError] = useFonts({
    Alatsi_400Regular, Cousine_400Regular, Cousine_700Bold,
    InstrumentSans_400Regular, InstrumentSans_500Medium, InstrumentSans_600SemiBold,
  });
  const waiting = status === 'loading' || !(fontsLoaded || fontError);

  useEffect(() => {
    if (!waiting) SplashScreen.hideAsync().catch(() => {});
  }, [waiting]);

  if (waiting) return <View style={{ flex: 1, backgroundColor: colors.background }} />;
  if (status === 'error') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: 'center', padding: GUTTER }}>
        <Txt variant="title">Your goals could not be read</Txt>
        <Txt style={{ marginVertical: 16 }}>Nothing was changed or deleted. Check that your phone has free space, then try again.</Txt>
        <Button title="Try again" onPress={retry} />
      </View>
    );
  }
  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="reminder" options={{ gestureEnabled: false }} />
      </Stack>
      <ReminderTaps />
      {saveFailed && (
        <View accessibilityRole="alert" style={{ backgroundColor: colors.danger, padding: 16, paddingBottom: 28 }}>
          <Txt variant="small" style={{ color: '#FFFFFF' }}>
            Your last change could not be saved. Free up some space on your phone, then make a change again.
          </Txt>
        </View>
      )}
    </>
  );
}
