// Chord transposition utility (sharp-based).
const SHARP_KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_TO_SHARP: Record<string, string> = {
  Db: "C#", Eb: "D#", Gb: "F#", Ab: "G#", Bb: "A#",
};
const SHARP_TO_FLAT: Record<string, string> = {
  "C#": "Db", "D#": "Eb", "F#": "Gb", "G#": "Ab", "A#": "Bb",
};

function normalize(root: string): string {
  return FLAT_TO_SHARP[root] ?? root;
}

export function shiftNote(root: string, semitones: number, preferFlats = false): string {
  const n = normalize(root);
  const i = SHARP_KEYS.indexOf(n);
  if (i < 0) return root;
  const out = SHARP_KEYS[(i + semitones + 12 * 100) % 12];
  return preferFlats && SHARP_TO_FLAT[out] ? SHARP_TO_FLAT[out] : out;
}

const CHORD_RE = /\b([A-G][#b]?)((?:maj|min|sus|dim|aug|add|m)?[0-9]*(?:\([^)]*\))?)((?:\/[A-G][#b]?)?)/g;

export function transposeChords(text: string, semitones: number): string {
  if (!text || !semitones) return text;
  return text.replace(CHORD_RE, (match, root: string, qual: string, bass: string) => {
    const newRoot = shiftNote(root, semitones);
    const newBass = bass ? "/" + shiftNote(bass.slice(1), semitones) : "";
    return newRoot + qual + newBass;
  });
}

export function transposeKey(key: string | null | undefined, semitones: number): string | null {
  if (!key) return null;
  const m = key.match(/^([A-G][#b]?)(.*)$/);
  if (!m) return key;
  return shiftNote(m[1], semitones) + (m[2] ?? "");
}

export function keyDistance(from: string | null | undefined, to: string | null | undefined): number {
  if (!from || !to) return 0;
  const a = normalize(from.match(/^[A-G][#b]?/)?.[0] ?? "C");
  const b = normalize(to.match(/^[A-G][#b]?/)?.[0] ?? "C");
  const ai = SHARP_KEYS.indexOf(a);
  const bi = SHARP_KEYS.indexOf(b);
  if (ai < 0 || bi < 0) return 0;
  return (bi - ai + 12) % 12;
}
