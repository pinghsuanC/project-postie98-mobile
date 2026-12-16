// Moves shared by several screens (Server status, Upload, Properties, Pairing steps 1 and 2).
import { router, type Href } from 'expo-router';

/** Back to Home, closing every screen above it. */
export function goHome(): void {
  router.dismissTo('/home');
}

/** Back where the user came from; `path` when there's no screen behind (opened directly). */
export function goBackOr(path: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(path);
}
