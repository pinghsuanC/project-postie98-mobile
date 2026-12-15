// Renaming a file on the server (context/details/1070, `POST /files/rename-file`): the phone
// sends only the new name without its extension, and the server keeps the old extension,
// lower-cased. These mirror the server's rules (server/files/file_helper.py), so the popup
// shows the extension the server will keep and the field holds only what it accepts.

/** Extensions of several parts, kept whole (longest first), as on the server. */
const MULTI_PART_EXTENSIONS = ['.tar.gz'];

/** The extension the server keeps for `name`, lower-cased ("" when it has none). */
function extensionOf(name: string): string {
  const lowered = name.toLowerCase();
  const multi = MULTI_PART_EXTENSIONS.find((ext) => lowered.endsWith(ext) && lowered.length > ext.length);
  if (multi) return multi;
  // Python's PurePath.suffix: the last dot, not leading (".gitignore"), not trailing ("notes.").
  const dot = lowered.lastIndexOf('.');
  return dot <= 0 || dot === lowered.length - 1 ? '' : lowered.slice(dot);
}

/** "dog.PNG" → { stem: "dog", extension: ".png" }; "README" → { stem: "README", extension: "" }. */
export function splitFileName(name: string): { stem: string; extension: string } {
  const extension = extensionOf(name);
  return { stem: name.slice(0, name.length - extension.length), extension };
}

/**
 * Letters and digits of any script (照片 too), spaces, "-" and "_": what the server's
 * `[\w\- ]` accepts. Python's `\w` is letters, numbers and "_", without combining marks.
 */
const NOT_ALLOWED = /[^\p{L}\p{N}_\- ]/gu;

/** Drops every character the server would refuse in a new name (a TextField `filter`). */
export function filterFileStem(text: string): string {
  return text.replace(NOT_ALLOWED, '');
}
