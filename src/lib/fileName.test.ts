// Renaming a file on the server (context/details/1070): the name is split the way the server
// splits it (server/files/file_helper.py), and the field keeps only what the server accepts.
import { filterFileStem, splitFileName } from './fileName';

describe('splitFileName: the stem to edit and the extension the server keeps', () => {
  test.each([
    ['dog.png', 'dog', '.png'],
    ['dog.PNG', 'dog', '.png'],
    ['holiday-photo.jpg', 'holiday-photo', '.jpg'],
    ['backup.tar.gz', 'backup', '.tar.gz'],
    ['BACKUP.TAR.GZ', 'BACKUP', '.tar.gz'],
    ['a.b.c', 'a.b', '.c'],
    ['照片.jpg', '照片', '.jpg'],
    ['README', 'README', ''],
    ['.gitignore', '.gitignore', ''],
    ['notes.', 'notes.', ''],
    ['.tar.gz', '.tar', '.gz'],
  ])('%s → %j + %j', (name, stem, extension) => {
    expect(splitFileName(name)).toEqual({ stem, extension });
  });
});

describe('filterFileStem: letters and digits of any script, spaces, "-" and "_"', () => {
  test.each(['holiday', 'my file_2026-12', '照片 二', 'Ünïcødé', 'ٱلصورة'])('keeps %j', (text) => {
    expect(filterFileStem(text)).toBe(text);
  });

  test.each([
    ['holiday.png', 'holidaypng'],
    ['my/holiday', 'myholiday'],
    ['back\\up', 'backup'],
    ['holiday!', 'holiday'],
    ['a:b*c?"d<e>f|g', 'abcdefg'],
    ['party 🎉', 'party '],
    ['tab\there', 'tabhere'],
  ])('drops what the server refuses: %j → %j', (text, kept) => {
    expect(filterFileStem(text)).toBe(kept);
  });
});
