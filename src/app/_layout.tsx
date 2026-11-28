import { useFonts } from 'expo-font';
import { Stack, useNavigationContainerRef, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DevButton } from '@/components/dev/DevButton';
import { fontFiles } from '@/components/ui/fonts';
import { SHOW_TESTING_MENU } from '@/constants/config';
import { colors } from '@/theme';

// Keep the splash screen up until the fonts are ready.
SplashScreen.preventAutoHideAsync();

/** The testing menu's route name in the root stack (src/app/dev.tsx). */
const DEV_ROUTE = 'dev';
/** The route group whose screens show the Taskbar (src/app/(taskbar)/). */
const TASKBAR_GROUP = '(taskbar)';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontFiles);
  // On a font error, carry on with the system fonts rather than staying on the splash screen.
  const ready = fontsLoaded || fontError !== null;
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const navigation = useNavigationContainerRef();

  // The DEV button resets the whole history (nested stacks too) so the menu is the only
  // screen; router.dismissAll() would only clear the closest stack. Expo Router puts this
  // layout's Stack inside a top-level route of its own, so the reset targets that Stack.
  // A RESET needs the complete state (key, routeNames, …): keep the Stack's own and swap
  // its routes; the router gives the new route its key.
  const openTestingMenu = useCallback(() => {
    const stack = navigation.getRootState().routes[0]?.state;
    if (!stack?.key) return;
    navigation.dispatch({
      type: 'RESET',
      payload: { ...stack, stale: false, index: 0, routes: [{ name: DEV_ROUTE }] },
      target: stack.key,
    });
  }, [navigation]);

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
