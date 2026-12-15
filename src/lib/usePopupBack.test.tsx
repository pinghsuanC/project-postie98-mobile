// usePopupBack (2010, Dialog notes): Android's Back closes a popup only while it is open and
// its screen is the one in focus; the session counts open popups for the Taskbar (1010).
import { act, fireEvent, renderRouter, screen } from 'expo-router/testing-library';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { BackHandler, Pressable, Text } from 'react-native';

import { getSession } from '@/state/session';

import { usePopupBack } from './usePopupBack';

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

let mockOpen = true;
const onBack = jest.fn();

// Toggle opens and closes the popup; Bump changes onBack, to check the newest one is called.
function PopupScreen() {
  const [isOpen, setOpen] = useState(mockOpen);
  const [round, setRound] = useState(0);
  usePopupBack(isOpen, () => onBack(round));
  return (
    <>
      <Text>popup screen</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="toggle" onPress={() => setOpen((o) => !o)} />
      <Pressable accessibilityRole="button" accessibilityLabel="bump" onPress={() => setRound((r) => r + 1)} />
    </>
  );
}
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

const open = () =>
  // A Stack, as in the app: the popup's screen stays mounted under the one pushed on top.
  renderRouter(
    { _layout: () => <Stack />, index: PopupScreen, properties: () => <Text>other screen</Text> },
    { initialUrl: '/' },
  );

beforeEach(() => {
  mockOpen = true;
  onBack.mockClear();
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

test('while open and focused, Back calls onBack and is consumed', async () => {
  await open();
  expect(await pressBack()).toBe(true);
  expect(onBack).toHaveBeenCalledTimes(1);
});

test('while closed, Back is left alone', async () => {
  mockOpen = false;
  await open();
  expect(await pressBack()).toBe(false);
  expect(onBack).not.toHaveBeenCalled();
});

test('opening later starts handling Back; closing stops it', async () => {
  mockOpen = false;
  await open();
  await press('toggle');
  expect(getSession().openPopups).toBe(1);
  expect(await pressBack()).toBe(true);
  await press('toggle');
  expect(getSession().openPopups).toBe(0);
  expect(await pressBack()).toBe(false);
  expect(onBack).toHaveBeenCalledTimes(1);
});

test('with another screen pushed on top, Back leaves that screen and the popup no longer counts', async () => {
  await open();
  expect(getSession().openPopups).toBe(1);
  await act(async () => router.push('/properties'));
  expect(screen).toHavePathname('/properties');
  expect(getSession().openPopups).toBe(0);
  // The navigator's own listener takes it: back to the popup's screen.
  await pressBack();
  expect(onBack).not.toHaveBeenCalled();
  expect(screen).toHavePathname('/');
});

test('coming back to the screen handles Back again', async () => {
  await open();
  await act(async () => router.push('/properties'));
  await act(async () => router.back());
  expect(getSession().openPopups).toBe(1);
  expect(await pressBack()).toBe(true);
  expect(onBack).toHaveBeenCalledTimes(1);
});

test('the listener and the count go when the screen unmounts', async () => {
  await open();
  await screen.unmount();
  expect(backHandlers).toHaveLength(0);
  expect(getSession().openPopups).toBe(0);
});

test('the newest onBack is called, not the one from the first render', async () => {
  await open();
  await press('bump');
  await pressBack();
  expect(onBack).toHaveBeenCalledWith(1);
});
