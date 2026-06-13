import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { transposeChords, transposeKey } from "@/lib/chords";
import { Minus, Plus, Play, Pause, Moon, Sun, Type } from "lucide-react";

export function ChordViewer({
  chords,
  originalKey,
  initialSemitones = 0,
}: {
  chords: string;
  originalKey?: string | null;
  initialSemitones?: number;
}) {
  const [semitones, setSemitones] = useState(initialSemitones);
  const [scrolling, setScrolling] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [dark, setDark] = useState(true);
  const [fontSize, setFontSize] = useState(15);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!scrolling) return;
    const el = containerRef.current?.closest(".chord-scroll") as HTMLElement | null;
    const target = el ?? window;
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

  return (
    <div className={dark ? "rounded-2xl bg-zinc-950 text-zinc-50" : "rounded-2xl bg-white text-zinc-900 border border-border"}>
      <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2 rounded-t-2xl border-b border-white/10 bg-inherit px-3 py-2">
        <div className="flex items-center gap-1">
          <Button size="sm" variant="outline" onClick={() => setSemitones((s) => s - 1)}><Minus className="h-3 w-3" /></Button>
          <div className="min-w-[80px] text-center text-sm font-mono">
            <div className="text-xs opacity-60">Tom</div>
            <div className="font-semibold">{displayKey ?? (semitones >= 0 ? `+${semitones}` : semitones)}</div>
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
        <pre className="whitespace-pre-wrap font-mono leading-relaxed" style={{ fontSize }}>
          {transposed || <span className="opacity-60">Sem cifra cadastrada.</span>}
        </pre>
      </div>
    </div>
  );
}
