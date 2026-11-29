import { DevicePairStatus, DeviceStatus, FileStatus, PairingRequestStatus, Platform, SessionStatus } from './enums';

// The values go over the wire, so they must match file-dropper/server/enums.py exactly.
// The server's AppEnv isn't copied: the app's own environments are APP_ENVS in config.ts (1040).
test.each([
  ['DeviceStatus', DeviceStatus, { ACTIVE: 'active', REVOKED: 'revoked' }],
  ['Platform', Platform, { DESKTOP: 'desktop', ANDROID: 'android', IOS: 'ios' }],
  ['SessionStatus', SessionStatus, { ACTIVE: 'active', REVOKED: 'revoked' }],
  ['PairingRequestStatus', PairingRequestStatus, { PENDING: 'pending', ACCEPTED: 'accepted', REJECTED: 'rejected' }],
  [
    'FileStatus',
    FileStatus,
    { PENDING: 'pending', UPLOADED: 'uploaded', DELETED: 'deleted', DOWNLOADED: 'downloaded' },
  ],
  ['DevicePairStatus', DevicePairStatus, { ACTIVE: 'active', REVOKED: 'revoked' }],
])('%s matches the server', (_name, actual, expected) => {
  expect(actual).toEqual(expected);
});
