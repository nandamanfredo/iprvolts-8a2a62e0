import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { transposeChords, transposeKey } from "@/lib/chords";
import { Minus, Plus, Play, Pause, Moon, Sun, Type } from "lucide-react";

/**
 * Renders chords with an inline `[C]word` Cifra Club-style layout, plus a
 * "Letra" tab that hides chords for media/back use.
 */
export function ChordViewer({
  chords,
  lyrics,
  originalKey,
  initialSemitones = 0,
}: {
  chords: string;
  lyrics?: string | null;
  originalKey?: string | null;
  initialSemitones?: number;
}) {
  const [semitones, setSemitones] = useState(initialSemitones);
  const [scrolling, setScrolling] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [fontSize, setFontSize] = useState(15);
  const [tab, setTab] = useState<"cifra" | "letra">("cifra");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrolling) return;
    const el = containerRef.current?.closest(".chord-scroll") as HTMLElement | null;
    let raf = 0;
    let last = performance.now();
    const step = (t: number) => {
      const dt = t - last;
      last = t;
      const delta = (speed * dt) / 50;
      if (el) el.scrollTop += delta;
      else window.scrollBy(0, delta);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [scrolling, speed]);

  const transposed = transposeChords(chords || "", semitones);
  const displayKey = transposeKey(originalKey ?? null, semitones);

  // Strip chord tokens for the "Letra" view.
  const lyricsOnly =
    (lyrics && lyrics.trim().length > 0)
      ? lyrics
      : (chords || "")
          .replace(/\[[^\]]*\]/g, "")
          .replace(/\{[^}]*\}/g, "")
          .replace(/^[ \t]*[A-G][#b]?[^\n]{0,20}\n(?=[A-Za-zÀ-ÿ])/gm, "")
          .replace(/\n{3,}/g, "\n\n");

  const theme = dark
    ? "rounded-2xl bg-zinc-950 text-zinc-50"
    : "rounded-2xl bg-white text-zinc-900 border border-border";
  const border = dark ? "border-white/10" : "border-border";

  return (
    <div className={theme}>
      <div className={`sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-t-2xl border-b ${border} bg-inherit px-3 py-2`}>
        <div className="flex rounded-lg border border-current/20 p-0.5">
          <button
            onClick={() => setTab("cifra")}
            className={`px-3 py-1 text-xs font-semibold rounded ${tab === "cifra" ? "bg-primary text-primary-foreground" : "opacity-70"}`}
          >
            Cifra
          </button>
          <button
            onClick={() => setTab("letra")}
            className={`px-3 py-1 text-xs font-semibold rounded ${tab === "letra" ? "bg-primary text-primary-foreground" : "opacity-70"}`}
          >
            Letra
          </button>
        </div>

        {tab === "cifra" && (
          <>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="outline" onClick={() => setSemitones((s) => s - 1)}><Minus className="h-3 w-3" /></Button>
              <div className="min-w-[70px] text-center text-sm font-mono">
                <div className="text-[10px] opacity-60 leading-none">Tom</div>
                <div className="font-semibold text-primary">{displayKey ?? (semitones >= 0 ? `+${semitones}` : semitones)}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => setSemitones((s) => s + 1)}><Plus className="h-3 w-3" /></Button>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSemitones(0)}>Original</Button>
            <div className="flex items-center gap-1">
              <Button size="sm" variant={scrolling ? "default" : "outline"} onClick={() => setScrolling((s) => !s)}>
                {scrolling ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              </Button>
              <input type="range" min={0.3} max={4} step={0.1} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-20" />
            </div>
          </>
        )}
        <div className="flex items-center gap-1">
          <Type className="h-3 w-3 opacity-60" />
          <Button size="sm" variant="outline" onClick={() => setFontSize((f) => Math.max(11, f - 1))}>A-</Button>
          <Button size="sm" variant="outline" onClick={() => setFontSize((f) => Math.min(28, f + 1))}>A+</Button>
        </div>
        <Button size="sm" variant="outline" onClick={() => setDark((d) => !d)} className="ml-auto">
          {dark ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
        </Button>
      </div>

      <div ref={containerRef} className="chord-scroll max-h-[70vh] overflow-auto p-5">
        {tab === "cifra" ? (
          <InlineChordsView text={transposed} fontSize={fontSize} dark={dark} />
        ) : (
          <pre className="whitespace-pre-wrap font-sans leading-relaxed" style={{ fontSize }}>
            {lyricsOnly || <span className="opacity-60">Sem letra cadastrada.</span>}
          </pre>
        )}
      </div>
    </div>
  );
}

/**
 * Renders text where inline `[Chord]` tokens become an orange chord label
 * positioned above the next syllable, and `{Section}` tokens become a bold
 * section header — same visual model as Cifra Club.
 */
function InlineChordsView({ text, fontSize, dark }: { text: string; fontSize: number; dark: boolean }) {
  if (!text) return <span className="opacity-60">Sem cifra cadastrada.</span>;
  const chordColor = dark ? "text-orange-400" : "text-orange-600";
  const sectionColor = dark ? "text-zinc-300" : "text-zinc-700";
  const lines = text.split(/\r?\n/);
  return (
    <div className="font-mono leading-[2.1]" style={{ fontSize }}>
      {lines.map((line, li) => {
        const section = line.match(/^\s*\{([^}]+)\}\s*$/);
        if (section) {
          return (
            <div key={li} className={`mt-4 mb-1 font-bold uppercase tracking-wider text-sm ${sectionColor}`}>
              [{section[1]}]
            </div>
          );
        }
        if (!line.trim()) return <div key={li} className="h-4" />;
        // Split by chord tokens, keep chord + following text pieces.
        const parts: { chord?: string; text: string }[] = [];
        const re = /\[([^\]]+)\]/g;
        let last = 0;
        let m: RegExpExecArray | null;
        let firstChord: string | null = null;
        while ((m = re.exec(line))) {
          const before = line.slice(last, m.index);
          if (before) parts.push({ text: before });
          parts.push({ chord: m[1], text: "" });
          last = m.index + m[0].length;
        }
        const tail = line.slice(last);
        if (tail) parts.push({ text: tail });

        // Merge consecutive text so a chord attaches to the immediate next text run.
        const merged: { chord?: string; text: string }[] = [];
        for (const p of parts) {
          if (p.chord) {
            merged.push({ chord: p.chord, text: "" });
            if (!firstChord) firstChord = p.chord;
          } else if (merged.length && !merged[merged.length - 1].text) {
            merged[merged.length - 1].text = p.text;
          } else {
            merged.push({ text: p.text });
          }
        }

        // No chords in this line → could be a raw chord line (e.g. "A  E  Bm").
        const hasChord = merged.some((p) => p.chord);
        const isChordOnlyLine = !hasChord && /^\s*([A-G][#b]?[^\s]{0,6}\s+){1,}[A-G][#b]?[^\s]{0,6}\s*$/.test(line);
        if (isChordOnlyLine) {
          return <div key={li} className={`font-bold ${chordColor}`}>{line}</div>;
        }

        return (
          <div key={li} className="flex flex-wrap items-end">
            {merged.map((p, pi) => (
              <span key={pi} className="relative inline-block whitespace-pre">
                {p.chord && (
                  <span className={`absolute -top-5 left-0 font-bold ${chordColor}`} style={{ fontSize: fontSize * 0.95 }}>
                    {p.chord}
                  </span>
                )}
                {p.text || (p.chord ? "\u00A0" : "")}
              </span>
            ))}
          </div>
        );
      })}
    </div>
  );
}
