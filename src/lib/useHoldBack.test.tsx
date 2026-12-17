// useHoldBack (2010, beside usePopupBack): while active and its screen is in focus, Android's
// Back does nothing. Unlike usePopupBack it closes nothing and counts no popup in the session.
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { BackHandler, Pressable, Text } from 'react-native';

import { getSession } from '@/state/session';

import { useHoldBack } from './useHoldBack';

type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
const BACK_EVENT = {} as Parameters<BackListener>[0];
let backHandlers: BackListener[] = [];
/** Android's Back: the newest listener first; true when one consumed it. */
const pressBack = async () => {
  let consumed = false;
  await act(async () => {
    consumed = [...backHandlers].reverse().some((handler) => handler(BACK_EVENT) === true);
  });
  return consumed;
};

let mockActive = true;

// Toggle turns the hold on and off.
function HoldScreen() {
  const [active, setActive] = useState(mockActive);
  useHoldBack(active);
  return (
    <>
      <Text>held screen</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="toggle" onPress={() => setActive((a) => !a)} />
    </>
  );
}
const toggle = () => fireEvent.press(screen.getByRole('button', { name: 'toggle' }));

const open = () =>
  // A Stack, as in the app: the held screen stays mounted under the one pushed on top.
  renderRouter(
    { _layout: () => <Stack />, index: HoldScreen, properties: () => <Text>other screen</Text> },
    { initialUrl: '/' },
  );

beforeEach(() => {
  mockActive = true;
  getSession().reset();
  backHandlers = [];
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
    backHandlers.push(handler);
    return {
      remove: () => {
        backHandlers = backHandlers.filter((h) => h !== handler);
      },
    };
  });
});

afterEach(() => jest.restoreAllMocks());

test('while active and focused, Back is consumed and the screen stays', async () => {
  await open();
  expect(await pressBack()).toBe(true);
  expect(screen).toHavePathname('/');
  expect(screen.getByText('held screen')).toBeTruthy();
});

test('it counts no popup in the session (the Taskbar is not hidden)', async () => {
  await open();
  expect(getSession().openPopups).toBe(0);
});

test('while inactive, Back is left alone', async () => {
  mockActive = false;
  await open();
  expect(await pressBack()).toBe(false);
});

test('turning it on later holds Back; turning it off lets Back go', async () => {
  mockActive = false;
  await open();
  await toggle();
  expect(await pressBack()).toBe(true);
  await toggle();
  expect(await pressBack()).toBe(false);
});

test('with another screen pushed on top, Back leaves that screen', async () => {
  await open();
  await act(async () => router.push('/properties'));
  expect(screen).toHavePathname('/properties');
  await pressBack();
  expect(screen).toHavePathname('/');
});

test('the listener goes when the screen unmounts', async () => {
  await open();
  await screen.unmount();
  expect(backHandlers).toHaveLength(0);
});
