// Android's Back held on a screen that mustn't be left (context/details/2010, beside
// usePopupBack): Back does nothing while `active` and the screen is in focus. Unlike
// usePopupBack it closes nothing and counts no popup in the session, so the Taskbar stays.
// Server config uses it while its check runs (1100).
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';

/** While `active` and focused, Android's Back does nothing. Blur, off and unmount release it. */
export function useHoldBack(active: boolean): void {
  useFocusEffect(
    useCallback(() => {
      if (!active) return;
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => subscription.remove();
    }, [active]),
  );
}
