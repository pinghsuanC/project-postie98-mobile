// Imports point one way (Part 6 of house cleaning): app → components → lib → state / constants.
// lib/ and state/ never reach up into components/, and the upload queue's rules don't import
// the session store (the store imports their types instead).
// The project has no Node types (@types/node), so `fs` comes through Jest, typed by what's used.
type Entry = { name: string; isDirectory: () => boolean };
type Fs = {
  readdirSync: (dir: string, options: { withFileTypes: true }) => Entry[];
  readFileSync: (file: string, encoding: 'utf8') => string;
};
const { readdirSync, readFileSync } = jest.requireActual<Fs>('fs');

/** Jest runs from the project root (package.json). */
const SRC = 'src';
const join = (...parts: string[]) => parts.join('/');

/** Every non-test .ts / .tsx file under `dir`. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/[.-]test\.tsx?$/.test(entry.name) ? [path] : [];
  });
}

/** The module paths a file imports (import … from, export … from, require, import()). */
function importsOf(file: string): string[] {
  const text = readFileSync(file, 'utf8');
  const found = text.matchAll(/(?:from\s+|require\(\s*|import\(\s*)['"]([^'"]+)['"]/g);
  return [...found].map((match) => match[1]);
}

const toComponents = (spec: string) => /^@\/components(\/|$)/.test(spec) || /(^|\/)components(\/|$)/.test(spec);

test.each(['lib', 'state'])('nothing under src/%s imports from components/', (folder) => {
  const offenders = sourceFiles(join(SRC, folder)).flatMap((file) =>
    importsOf(file)
      .filter(toComponents)
      .map((spec) => `${file} → ${spec}`),
  );
  expect(offenders).toEqual([]);
});

test('lib/uploadQueue.ts does not import the session store', () => {
  const specs = importsOf(join(SRC, 'lib', 'uploadQueue.ts'));
  expect(specs.filter((spec) => spec === '@/state/session' || spec.endsWith('state/session'))).toEqual([]);
});
