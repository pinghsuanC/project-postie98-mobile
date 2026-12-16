import { useFonts } from 'expo-font';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DevButton } from '@/components/dev/DevButton';
import { fontFiles } from '@/components/ui/fonts';
import { setSessionRenewer } from '@/api/client';
import { SHOW_TESTING_MENU } from '@/constants/config';
import { renewSession } from '@/lib/sessionRenewal';
import { useResetHistory } from '@/lib/useResetHistory';
import { getSession, useSession } from '@/state/session';
import { colors } from '@/theme';

// Keep the splash screen up until the fonts are ready.
SplashScreen.preventAutoHideAsync();

// A protected request that finds the 24 h session over logs in again with this (1010).
setSessionRenewer(renewSession);

/** The testing menu's route name in the root stack (src/app/dev.tsx). */
const DEV_ROUTE = 'dev';
/** The route group whose screens show the Taskbar (src/app/(taskbar)/). */
const TASKBAR_GROUP = '(taskbar)';
/** Landing's route name in the root stack (src/app/index.tsx). */
const LANDING_ROUTE = 'index';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  // On a font error, carry on with the system fonts rather than staying on the splash screen.
  const ready = fontsLoaded || fontError !== null;
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const resetTo = useResetHistory();

  // The DEV button resets the whole history, so the menu is the only screen.
  const openTestingMenu = useCallback(() => resetTo(DEV_ROUTE), [resetTo]);

  // Logging in again after a 401 failed (1010): back to Landing, with nothing behind it, whose
  // start-up decides where the phone goes (Register, Retry, Server config…).
  const sessionLost = useSession((s) => s.sessionLost);
  useEffect(() => {
    if (!sessionLost) return;
    getSession().setSessionLost(false);
    resetTo(LANDING_ROUTE);
  }, [sessionLost, resetTo]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    // Padded clear of the status bar and the sides. The bottom inset (Android's navigation
    // buttons or gesture bar) belongs to each screen, so a screen change never resizes the
    // one still showing: every screen is padded by it, except the taskbar group, whose
    // Taskbar grows over it.
    <View
      testID="app-root"
      style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}
    >
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: [styles.screen, { paddingBottom: insets.bottom }] }}>
        <Stack.Screen name={TASKBAR_GROUP} options={{ contentStyle: styles.screen }} />
      </Stack>
      {SHOW_TESTING_MENU && pathname !== `/${DEV_ROUTE}` ? <DevButton onPress={openTestingMenu} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.desktop },
  screen: { backgroundColor: colors.desktop },
});
