// Renaming a file on the server (context/details/1070, Rename): POST /files/rename-file, turned
// into an outcome for Server status. It never throws, so the screen has one branch per outcome.
import { renameFile } from '@/api/files';
import { ApiError } from '@/api/client';

export type RenameOutcome =
  /** 200: the stored name, with the file's old extension lower-cased (`holiday.png`). */
  | { kind: 'done'; fileName: string }
  /** 400: the server refused the name itself. Typing another one can fix it. */
  | { kind: 'badName' }
  /** 404: the file is no longer on the server. */
  | { kind: 'gone' }
  /** 409: the PC already downloaded (or the file was deleted); it can't be renamed any more. */
  | { kind: 'locked' }
  /** No usable answer (network, timeout, 5xx, no server URL). */
  | { kind: 'unreachable' }
  /** Any other refusal (401, 403, 422, Cloudflare, an answer without the envelope). */
  | { kind: 'rejected'; status: number };

/** Rename `fileId` to `stem` (the new name without its extension, already trimmed). */
export async function renameServerFile(fileId: string, stem: string): Promise<RenameOutcome> {
  try {
    const { file_name } = await renameFile(fileId, stem);
    return { kind: 'done', fileName: file_name };
  } catch (error) {
    return failureOf(error);
  }
}

function failureOf(error: unknown): RenameOutcome {
  if (!(error instanceof ApiError) || error.status >= 500) return { kind: 'unreachable' };
  // A Cloudflare Access refusal (a 401 / 403, or its login page) lands in default: rejected.
  switch (error.status) {
    case 400:
      return { kind: 'badName' };
    case 404:
      return { kind: 'gone' };
    case 409:
      return { kind: 'locked' };
    default:
      return { kind: 'rejected', status: error.status };
  }
}
