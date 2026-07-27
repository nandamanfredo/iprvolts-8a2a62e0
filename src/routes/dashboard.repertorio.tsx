import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Plus, Music, Sparkles, Youtube, Search, Trash2, Pencil, ListMusic, ArrowLeft, X,
} from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { importSongFromAI } from "@/lib/songs.functions";
import { importSpotifyPlaylist } from "@/lib/spotify.functions";
import {
  searchTracks, suggestGospel, resolveMusicLinks, type SearchedTrack,
} from "@/lib/music-search.functions";

export const Route = createFileRoute("/dashboard/repertorio")({
  component: RepertorioPage,
});

type Song = {
  id: string;
  title: string;
  artist: string | null;
  youtube_url: string | null;
  original_key: string | null;
  lyrics: string | null;
  chords: string | null;
  bpm: number | null;
  tags: string[] | null;
  duration_seconds: number | null;
  notes: string | null;
  cover_url: string | null;
  deezer_url: string | null;
  spotify_url: string | null;
  lyrics_url: string | null;
  youtube_music_url: string | null;
  apple_music_url: string | null;
  amazon_music_url: string | null;
};

function fmtDur(sec: number | null | undefined) {
  if (!sec) return "";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function RepertorioPage() {
  const [songs, setSongs] = useState<Song[]>([]);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Song | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase.from("songs").select("*").order("title");
    setSongs((data ?? []) as Song[]);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const filtered = songs.filter((s) => {
    const t = q.toLowerCase();
    return !t || s.title.toLowerCase().includes(t) || (s.artist ?? "").toLowerCase().includes(t);
  });

  const onDelete = async (id: string) => {
    if (!confirm("Apagar música?")) return;
    const { error } = await supabase.from("songs").delete().eq("id", id);
    if (error) toast.error(error.message);
    else { toast.success("Música removida"); load(); }
  };

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Repertório</h1>
          <p className="text-sm text-muted-foreground">Biblioteca de músicas, letras e cifras</p>
        </div>
        <div className="flex gap-2">
          <SpotifyImportDialog existing={songs} onDone={load} />
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4" /> Nova música
          </Button>
        </div>
      </div>

      <AddSongDialog
        open={open}
        editing={editing}
        existing={songs}
        onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}
        onSaved={() => { setOpen(false); setEditing(null); load(); }}
      />

      <div className="mb-4 relative">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por título ou artista" className="pl-9" />
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-12">Carregando...</div>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center">
          <Music className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-medium">Nenhuma música ainda</p>
          <p className="text-sm text-muted-foreground">Adicione uma música ou importe uma playlist do Spotify.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <Card key={s.id} className="p-4 flex gap-3">
              {s.cover_url ? (
                <img src={s.cover_url} alt="" className="h-16 w-16 rounded-md object-cover shrink-0" />
              ) : (
                <div className="h-16 w-16 rounded-md bg-muted shrink-0 flex items-center justify-center">
                  <Music className="h-6 w-6 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold truncate">{s.title}</div>
                    <div className="text-xs text-muted-foreground truncate">{s.artist || "—"}</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    {s.original_key && <Badge variant="secondary">{s.original_key}</Badge>}
                    {s.bpm && <Badge variant="outline">{s.bpm} bpm</Badge>}
                  </div>
                </div>
                <div className="flex gap-1 mt-auto">
                  <Link to="/dashboard/cifra/$songId" params={{ songId: s.id }} className="flex-1">
                    <Button size="sm" variant="default" className="w-full"><Music className="h-3 w-3" /> Cifra</Button>
                  </Link>
                  {s.youtube_url && (
                    <a href={s.youtube_url} target="_blank" rel="noreferrer">
                      <Button size="sm" variant="outline"><Youtube className="h-3 w-3" /></Button>
                    </a>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setOpen(true); }}><Pencil className="h-3 w-3" /></Button>
                  <Button size="sm" variant="ghost" onClick={() => onDelete(s.id)}><Trash2 className="h-3 w-3" /></Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

// ---------- Add / Edit dialog ----------

type Draft = Partial<Song> & { title: string };

function AddSongDialog({
  open, editing, existing, onOpenChange, onSaved,
}: {
  open: boolean;
  editing: Song | null;
  existing: Song[];
  onOpenChange: (v: boolean) => void;
  onSaved: () => void;
}) {
  const [step, setStep] = useState<"search" | "form">("search");
  const [draft, setDraft] = useState<Draft | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editing) { setStep("form"); setDraft(editing); }
    else { setStep("search"); setDraft(null); }
  }, [open, editing]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 gap-0">
        {step === "search" ? (
          <SearchStep
            existing={existing}
            onManual={() => { setDraft({ title: "" }); setStep("form"); }}
            onPick={(t) => { setDraft(trackToDraft(t)); setStep("form"); }}
          />
        ) : (
          <FormStep
            initial={draft ?? { title: "" }}
            isEdit={!!editing}
            onBack={editing ? undefined : () => setStep("search")}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function trackToDraft(t: SearchedTrack): Draft {
  return {
    title: t.title,
    artist: t.artist,
    cover_url: t.cover_url,
    duration_seconds: t.duration,
    deezer_url: t.deezer_url,
  };
}

// ---------- Search step ----------

function SearchStep({
  existing, onManual, onPick,
}: {
  existing: Song[];
  onManual: () => void;
  onPick: (t: SearchedTrack) => void;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchedTrack[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SearchedTrack[]>([]);
  const runSearch = useServerFn(searchTracks);
  const runSuggest = useServerFn(suggestGospel);

  useEffect(() => {
    runSuggest().then((r) => setSuggestions(r.tracks)).catch(() => {});
  }, [runSuggest]);

  useEffect(() => {
    const term = q.trim();
    if (!term) { setResults(null); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const r = await runSearch({ data: { query: term } });
        setResults(r.tracks);
      } catch (e) {
        toast.error((e as Error).message);
      } finally { setLoading(false); }
    }, 400);
    return () => clearTimeout(t);
  }, [q, runSearch]);

  const existingKeys = useMemo(
    () => new Set(existing.map((s) => `${s.title.toLowerCase()}|${(s.artist ?? "").toLowerCase()}`)),
    [existing],
  );

  const shown = results ?? suggestions;

  return (
    <div className="flex flex-col max-h-[85vh]">
      <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
        <DialogTitle className="text-center">Adicionar música ao repertório</DialogTitle>
        <div className="mt-2 flex items-center justify-center gap-4 text-xs text-muted-foreground">
          <span className="font-semibold">DEEZER</span>
          <span className="text-emerald-500 font-semibold">Spotify</span>
        </div>
      </DialogHeader>

      <div className="px-6 py-4 border-b border-border">
        <label className="text-xs text-muted-foreground">Pesquise a música pelo título ou artista</label>
        <div className="mt-1 relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar música"
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex-1 overflow-auto px-6 py-4">
        <div className="text-xs uppercase tracking-widest text-muted-foreground mb-3">
          {results ? (loading ? "Buscando..." : `Resultados (${results.length})`) : "Sugestões de músicas"}
        </div>
        {shown.length === 0 && !loading ? (
          <div className="text-sm text-muted-foreground py-6 text-center">Nenhuma faixa encontrada.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {shown.map((t, i) => {
              const dup = existingKeys.has(`${t.title.toLowerCase()}|${t.artist.toLowerCase()}`);
              return (
                <button
                  key={`${t.deezer_url ?? i}`}
                  onClick={() => onPick(t)}
                  className="text-left group rounded-xl border border-border p-2 hover:border-primary transition"
                >
                  {t.cover_url ? (
                    <img src={t.cover_url} alt="" className="w-full aspect-square rounded-lg object-cover" />
                  ) : (
                    <div className="w-full aspect-square rounded-lg bg-muted flex items-center justify-center">
                      <Music className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}
                  <div className="mt-2 text-sm font-semibold line-clamp-2">{t.title}</div>
                  <div className="text-xs text-muted-foreground truncate">{t.artist}</div>
                  <div className="mt-2 text-xs font-medium text-primary flex items-center justify-between">
                    <span>{dup ? "Já no repertório" : "Adicionar ao repertório →"}</span>
                    {t.duration ? <span className="text-muted-foreground">{fmtDur(t.duration)}</span> : null}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        onClick={onManual}
        className="border-t border-dashed border-primary/40 px-6 py-4 flex items-center gap-3 hover:bg-primary/5 text-left"
      >
        <div className="h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
          <Plus className="h-5 w-5" />
        </div>
        <div>
          <div className="font-semibold text-primary">Adicione manualmente</div>
          <div className="text-xs text-muted-foreground">
            Cadastre sua canção preferida com cifra, links e observações
          </div>
        </div>
      </button>
    </div>
  );
}

// ---------- Form step ----------

function FormStep({
  initial, isEdit, onBack, onSaved,
}: {
  initial: Draft;
  isEdit: boolean;
  onBack?: () => void;
  onSaved: () => void;
}) {
  const [title, setTitle] = useState(initial.title ?? "");
  const [artist, setArtist] = useState(initial.artist ?? "");
  const [coverUrl] = useState(initial.cover_url ?? null);
  const [key, setKey] = useState(initial.original_key ?? "");
  const [bpm, setBpm] = useState<string>(initial.bpm ? String(initial.bpm) : "");
  const [duration, setDuration] = useState<string>(initial.duration_seconds ? fmtDur(initial.duration_seconds) : "");
  const [notes, setNotes] = useState(initial.notes ?? "");
  const [tags, setTags] = useState<string[]>(initial.tags ?? []);
  const [tagInput, setTagInput] = useState("");

  const [deezerUrl, setDeezerUrl] = useState(initial.deezer_url ?? "");
  const [spotifyUrl, setSpotifyUrl] = useState(initial.spotify_url ?? "");
  const [youtubeUrl, setYoutubeUrl] = useState(initial.youtube_url ?? "");
  const [lyricsUrl, setLyricsUrl] = useState(initial.lyrics_url ?? "");
  const [ytMusicUrl, setYtMusicUrl] = useState(initial.youtube_music_url ?? "");
  const [appleMusicUrl, setAppleMusicUrl] = useState(initial.apple_music_url ?? "");
  const [amazonMusicUrl, setAmazonMusicUrl] = useState(initial.amazon_music_url ?? "");

  const [lyrics, setLyrics] = useState(initial.lyrics ?? "");
  const [chords, setChords] = useState(initial.chords ?? "");
  const [importing, setImporting] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const aiFn = useServerFn(importSongFromAI);
  const resolveFn = useServerFn(resolveMusicLinks);

  // Auto-resolve extra links when we come from search and don't have spotify yet.
  useEffect(() => {
    if (!title || !artist) return;
    if (spotifyUrl || ytMusicUrl) return;
    let cancel = false;
    (async () => {
      try {
        const r = await resolveFn({ data: { title, artist } });
        if (cancel) return;
        if (!spotifyUrl && r.spotify_url) setSpotifyUrl(r.spotify_url);
        if (!ytMusicUrl) setYtMusicUrl(r.youtube_music_url);
        if (!appleMusicUrl) setAppleMusicUrl(r.apple_music_url);
        if (!amazonMusicUrl) setAmazonMusicUrl(r.amazon_music_url);
        if (!lyricsUrl) setLyricsUrl(r.lyrics_url);
        if (!youtubeUrl) setYoutubeUrl(r.youtube_url);
      } catch {}
    })();
    return () => { cancel = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const aiImport = async () => {
    if (!title.trim()) { toast.error("Informe o título primeiro"); return; }
    setImporting(true);
    try {
      const r = await aiFn({ data: { title, artist, youtubeUrl } });
      if (r.artist && !artist) setArtist(r.artist);
      if (r.original_key) setKey(r.original_key);
      if (r.bpm) setBpm(String(r.bpm));
      if (r.lyrics) setLyrics(r.lyrics);
      if (r.chords) setChords(r.chords);
      toast.success("Importado pela IA — revise antes de salvar");
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setImporting(false); }
  };

  const resolveLinks = async () => {
    if (!title.trim() || !artist.trim()) { toast.error("Informe título e artista"); return; }
    setResolving(true);
    try {
      const r = await resolveFn({ data: { title, artist } });
      if (r.spotify_url) setSpotifyUrl(r.spotify_url);
      setYtMusicUrl(r.youtube_music_url);
      setAppleMusicUrl(r.apple_music_url);
      setAmazonMusicUrl(r.amazon_music_url);
      setLyricsUrl(r.lyrics_url);
      if (!youtubeUrl) setYoutubeUrl(r.youtube_url);
      toast.success("Links atualizados");
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setResolving(false); }
  };

  const parseDuration = (v: string): number | null => {
    const m = v.match(/^(\d+):(\d{1,2})$/);
    if (m) return Number(m[1]) * 60 + Number(m[2]);
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  };

  const save = async () => {
    if (!title.trim()) { toast.error("Nome da música é obrigatório"); return; }
    setSaving(true);
    const payload = {
      title: title.trim(),
      artist: artist.trim() || null,
      original_key: key.trim() || null,
      bpm: bpm ? Number(bpm) : null,
      duration_seconds: duration ? parseDuration(duration) : null,
      notes: notes.trim() || null,
      tags: tags.length ? tags : null,
      cover_url: coverUrl || null,
      deezer_url: deezerUrl.trim() || null,
      spotify_url: spotifyUrl.trim() || null,
      youtube_url: youtubeUrl.trim() || null,
      lyrics_url: lyricsUrl.trim() || null,
      youtube_music_url: ytMusicUrl.trim() || null,
      apple_music_url: appleMusicUrl.trim() || null,
      amazon_music_url: amazonMusicUrl.trim() || null,
      lyrics: lyrics || null,
      chords: chords || null,
    };
    const op = isEdit && initial.id
      ? supabase.from("songs").update(payload).eq("id", initial.id)
      : supabase.from("songs").insert(payload);
    const { error } = await op;
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("Música salva"); onSaved(); }
  };

  const addTag = () => {
    const v = tagInput.trim();
    if (!v) return;
    if (!tags.includes(v)) setTags([...tags, v]);
    setTagInput("");
  };

  return (
    <div className="flex flex-col max-h-[85vh]">
      <DialogHeader className="px-6 pt-5 pb-3 border-b border-border flex-row items-center gap-2 space-y-0">
        {onBack && (
          <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="h-4 w-4" /></Button>
        )}
        <DialogTitle className="flex-1">{isEdit ? "Editar música" : "Adicione uma nova música ou versão"}</DialogTitle>
      </DialogHeader>

      <div className="flex-1 overflow-auto px-6 py-4 space-y-5">
        {coverUrl && (
          <div className="flex items-center gap-3">
            <img src={coverUrl} alt="" className="h-16 w-16 rounded-md object-cover" />
            <div className="text-sm text-muted-foreground">Capa da faixa (Deezer)</div>
          </div>
        )}

        <div className="space-y-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Nome da música *</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Nome do Artista</label>
            <Input value={artist} onChange={(e) => setArtist(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Tom</label>
            <Input placeholder="C (Am)" value={key} onChange={(e) => setKey(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">BPM</label>
            <Input value={bpm} onChange={(e) => setBpm(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Duração</label>
            <Input placeholder="4:30" value={duration} onChange={(e) => setDuration(e.target.value)} />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground">Observação</label>
          <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground">Tags</label>
          <div className="flex flex-wrap gap-1 mt-1">
            {tags.map((t) => (
              <Badge key={t} variant="secondary" className="gap-1">
                {t}
                <button onClick={() => setTags(tags.filter((x) => x !== t))}><X className="h-3 w-3" /></button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2 mt-2">
            <Input
              placeholder="Adicionar tag"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }}
            />
            <Button type="button" variant="outline" onClick={addTag}>Adicionar</Button>
          </div>
        </div>

        <div className="rounded-lg border border-border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Adicione os links úteis para referências
            </div>
            <Button type="button" size="sm" variant="ghost" onClick={resolveLinks} disabled={resolving}>
              {resolving ? "Buscando..." : "Preencher links"}
            </Button>
          </div>
          <LinkField label="Link do áudio Deezer" value={deezerUrl} onChange={setDeezerUrl} />
          <LinkField label="Link do áudio Spotify" value={spotifyUrl} onChange={setSpotifyUrl} />
          <LinkField label="Link do vídeo (ex: YouTube)" value={youtubeUrl} onChange={setYoutubeUrl} />
          <LinkField label="Link da letra (ex: Letras)" value={lyricsUrl} onChange={setLyricsUrl} />
          <LinkField label="YouTube Music" value={ytMusicUrl} onChange={setYtMusicUrl} />
          <LinkField label="Apple Music" value={appleMusicUrl} onChange={setAppleMusicUrl} />
          <LinkField label="Amazon Music" value={amazonMusicUrl} onChange={setAmazonMusicUrl} />
        </div>

        <div className="rounded-lg border border-border p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Cifra & Letra</div>
            <Button type="button" size="sm" variant="secondary" onClick={aiImport} disabled={importing}>
              <Sparkles className="h-4 w-4" /> {importing ? "Buscando..." : "Importar com IA"}
            </Button>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Cifra (acordes acima da letra)</label>
            <Textarea value={chords} onChange={(e) => setChords(e.target.value)} rows={8} className="font-mono text-xs" />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Letra (para mídia/back)</label>
            <Textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} rows={5} />
          </div>
        </div>
      </div>

      <div className="border-t border-border p-4">
        <Button onClick={save} disabled={saving} className="w-full">{saving ? "Salvando..." : "Salvar música"}</Button>
      </div>
    </div>
  );
}

function LinkField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-xs text-muted-foreground">{label}</label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://..." />
    </div>
  );
}

// ---------- Spotify playlist import (unchanged) ----------

function SpotifyImportDialog({ existing, onDone }: { existing: Song[]; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [tracks, setTracks] = useState<{ id: string; title: string; artist: string }[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number; current: string } | null>(null);
  const fetchPlaylist = useServerFn(importSpotifyPlaylist);
  const aiImport = useServerFn(importSongFromAI);

  const existingTitles = new Set(existing.map((s) => s.title.trim().toLowerCase()));

  const load = async () => {
    if (!url.trim()) { toast.error("Cole o link da playlist"); return; }
    setLoading(true);
    try {
      const r = await fetchPlaylist({ data: { url } });
      setTracks(r.tracks);
      const sel: Record<string, boolean> = {};
      r.tracks.forEach((t) => { sel[t.id] = !existingTitles.has(t.title.trim().toLowerCase()); });
      setSelected(sel);
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setLoading(false); }
  };

  const runImport = async () => {
    const chosen = tracks.filter((t) => selected[t.id]);
    if (chosen.length === 0) { toast.error("Selecione ao menos uma música"); return; }
    setImporting(true);
    let ok = 0, skipped = 0, failed = 0;
    for (let i = 0; i < chosen.length; i++) {
      const t = chosen[i];
      setProgress({ done: i, total: chosen.length, current: t.title });
      if (existingTitles.has(t.title.trim().toLowerCase())) { skipped++; continue; }
      try {
        const r = await aiImport({ data: { title: t.title, artist: t.artist } });
        const { error } = await supabase.from("songs").insert({
          title: r.title || t.title,
          artist: r.artist || t.artist || null,
          original_key: r.original_key || null,
          bpm: r.bpm || null,
          lyrics: r.lyrics || null,
          chords: r.chords || null,
        });
        if (error) failed++; else ok++;
      } catch { failed++; }
    }
    setProgress(null);
    setImporting(false);
    toast.success(`Importadas: ${ok} · Puladas: ${skipped}${failed ? ` · Falhas: ${failed}` : ""}`);
    setOpen(false);
    setTracks([]);
    setUrl("");
    onDone();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!importing) setOpen(v); }}>
      <DialogTrigger asChild>
        <Button variant="outline"><ListMusic className="h-4 w-4" /> Importar playlist</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Importar playlist do Spotify</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="flex gap-2">
            <Input
              placeholder="Link da playlist pública do Spotify"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading || importing}
            />
            <Button onClick={load} disabled={loading || importing}>{loading ? "Carregando..." : "Buscar"}</Button>
          </div>
          {tracks.length > 0 && (
            <>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{tracks.length} faixas · {Object.values(selected).filter(Boolean).length} selecionadas</span>
                <div className="flex gap-2">
                  <button className="underline" onClick={() => setSelected(Object.fromEntries(tracks.map((t) => [t.id, true])))}>Todas</button>
                  <button className="underline" onClick={() => setSelected({})}>Nenhuma</button>
                </div>
              </div>
              <div className="max-h-[45vh] overflow-auto rounded border border-border divide-y divide-border">
                {tracks.map((t) => {
                  const dup = existingTitles.has(t.title.trim().toLowerCase());
                  return (
                    <label key={t.id} className="flex items-center gap-3 p-2 text-sm hover:bg-muted/40 cursor-pointer">
                      <Checkbox
                        checked={!!selected[t.id]}
                        onCheckedChange={(v) => setSelected((s) => ({ ...s, [t.id]: !!v }))}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{t.title}</div>
                        <div className="truncate text-xs text-muted-foreground">{t.artist}</div>
                      </div>
                      {dup && <Badge variant="outline" className="shrink-0">já existe</Badge>}
                    </label>
                  );
                })}
              </div>
              {progress && (
                <div className="text-xs text-muted-foreground">
                  Importando {progress.done + 1}/{progress.total}: <span className="font-medium">{progress.current}</span>
                </div>
              )}
              <Button onClick={runImport} disabled={importing} className="w-full">
                <Sparkles className="h-4 w-4" /> {importing ? "Importando com IA..." : "Importar selecionadas com IA"}
              </Button>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
