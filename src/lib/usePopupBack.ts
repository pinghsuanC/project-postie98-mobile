// Android's Back for a screen's popup (context/details/2010, Dialog notes). A screen under a
// Stack stays mounted when another opens on top of it, so a plain BackHandler effect would
// keep taking Back from that other screen. This one listens only while the popup is open AND
// its screen is in focus, and counts the popup in the session for the Taskbar (1010).
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';

import { getSession } from '@/state/session';

/**
 * While `open` and focused, Android's Back calls `onBack` and goes no further (the screen
 * stays). `onBack` decides what closes, or nothing (e.g. while busy). Blur, close and unmount
 * all remove the listener.
 */
export function usePopupBack(open: boolean, onBack: () => void): void {
  // The newest onBack, without re-adding the listener on every render.
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  }, [onBack]);

  useFocusEffect(
    useCallback(() => {
      if (!open) return;
      const session = getSession();
      session.popupOpened();
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        latest.current();
        return true;
      });
      return () => {
        subscription.remove();
        getSession().popupClosed();
      };
    }, [open]),
  );
}
