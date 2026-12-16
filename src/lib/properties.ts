// Properties' values (context/details/1110). Missing values follow 2010's PropertySheet rule:
// Unknown when the thing exists but isn't known, N/A when it doesn't exist.
import Constants from 'expo-constants';

import type { StatusSegment } from '@/components/ui';
import { apiBaseUrl } from '@/constants/config';
import { strings } from '@/constants/strings';
import type { Connection } from '@/lib/useConnection';

const p = strings.properties;
const c = strings.connection;

/** How many characters of the device ID stay visible at each end. */
const ID_HEAD = 5;
const ID_TAIL = 3;
const ID_MASK = p.idMask;

/** `3f9a7***c5a`: enough to recognise the device, never the whole ID on screen. */
export function maskDeviceId(id: string): string {
  if (id.length <= ID_HEAD + ID_TAIL) return ID_MASK;
  return `${id.slice(0, ID_HEAD)}${ID_MASK}${id.slice(-ID_TAIL)}`;
}

const isBlank = (value: string | null | undefined): value is null | undefined | '' => !value?.trim();

export function orUnknown(value: string | null | undefined): string {
  return isBlank(value) ? p.unknown : value;
}

export function orNotApplicable(value: string | null | undefined): string {
  return isBlank(value) ? p.notApplicable : value;
}

/** The server address as set in .env (`EXPO_PUBLIC_API_BASE_URL`); null when it isn't set. */
export function serverAddress(): string | null {
  try {
    return apiBaseUrl();
  } catch {
    return null;
  }
}

/**
 * The file server's status, from the shared connection check (useConnection). Logged in and
 * answering counts as Connected, paired or not; a phone that isn't registered is Not connected.
 */
export function serverStatus(registered: boolean, connection: Connection): StatusSegment {
  if (!registered) return { text: c.notConnected, dot: false };
  switch (connection) {
    case 'checking':
      return { text: c.checking, dot: false };
    case 'paired':
    case 'unpaired':
      return { text: c.connected, dot: true };
    case 'serverError':
      return { text: c.serverError, dot: false };
    case 'refused':
      return { text: c.refused, dot: false };
  }
}

/** The app's name and version from app.json, through expo-constants. */
export function appInfo(): { name: string | null; version: string | null } {
  const config = Constants.expoConfig;
  return { name: config?.name ?? null, version: config?.version ?? null };
}
