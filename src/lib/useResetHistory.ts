// Start the history again from one screen, so Back has nothing to return to (the testing menu,
// Landing after a lost session (1010), and the server-config screen after unregister, 1055).
// router.dismissAll() would only clear the closest stack, leaving e.g. the (taskbar) group's Home
// behind; this resets the root Stack, nested stacks and all. Expo Router puts the root layout's
// Stack inside a top-level route of its own, so the reset targets that Stack. A RESET needs the
// complete state (key, routeNames, …): keep the Stack's own and swap its routes; the router gives
// the new route its key.
import { useNavigationContainerRef } from 'expo-router';
import { useCallback } from 'react';

/** Returns `resetTo(routeName)`: make that root-stack route the only screen. */
export function useResetHistory(): (routeName: string) => void {
  const navigation = useNavigationContainerRef();
  return useCallback(
    (routeName: string) => {
      const stack = navigation.getRootState().routes[0]?.state;
      if (!stack?.key) return;
      navigation.dispatch({
        type: 'RESET',
        payload: { ...stack, stale: false, index: 0, routes: [{ name: routeName }] },
        target: stack.key,
      });
    },
    [navigation],
  );
}
