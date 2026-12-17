import { router } from 'expo-router';

import { goBackOr, goHome } from '@/lib/navigation';

jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn(), canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

const r = jest.mocked(router);

beforeEach(() => jest.clearAllMocks());

test('goHome dismisses down to Home', () => {
  goHome();
  expect(r.dismissTo).toHaveBeenCalledWith('/home');
});

test('goBackOr goes back when there is a screen behind', () => {
  r.canGoBack.mockReturnValue(true);
  goBackOr('/pairing/scan');
  expect(r.back).toHaveBeenCalledTimes(1);
  expect(r.replace).not.toHaveBeenCalled();
});

test('goBackOr replaces with the given path when nothing is behind', () => {
  r.canGoBack.mockReturnValue(false);
  goBackOr('/pairing/scan');
  expect(r.replace).toHaveBeenCalledWith('/pairing/scan');
  expect(r.back).not.toHaveBeenCalled();
});
