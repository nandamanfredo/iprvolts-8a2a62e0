import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Plus, Music, Sparkles, Youtube, Search, Trash2, Pencil, ListMusic } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { importSongFromAI } from "@/lib/songs.functions";
import { importSpotifyPlaylist } from "@/lib/spotify.functions";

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
};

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
          <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditing(null); }}>
            <DialogTrigger asChild>
              <Button onClick={() => setEditing(null)}><Plus className="h-4 w-4" /> Nova música</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader><DialogTitle>{editing ? "Editar música" : "Adicionar música"}</DialogTitle></DialogHeader>
              <SongForm initial={editing} onSaved={() => { setOpen(false); setEditing(null); load(); }} />
            </DialogContent>
          </Dialog>
        </div>
      </div>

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
          <p className="text-sm text-muted-foreground">Adicione uma música ou cole um link do YouTube para importar com IA.</p>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <Card key={s.id} className="p-4 flex flex-col gap-2">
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
              <div className="flex gap-2 mt-2">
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
            </Card>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

function SongForm({ initial, onSaved }: { initial: Song | null; onSaved: () => void }) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [artist, setArtist] = useState(initial?.artist ?? "");
  const [youtube, setYoutube] = useState(initial?.youtube_url ?? "");
  const [key, setKey] = useState(initial?.original_key ?? "");
  const [bpm, setBpm] = useState<string>(initial?.bpm?.toString() ?? "");
  const [lyrics, setLyrics] = useState(initial?.lyrics ?? "");
  const [chords, setChords] = useState(initial?.chords ?? "");
  const [importing, setImporting] = useState(false);
  const [saving, setSaving] = useState(false);
  const importFn = useServerFn(importSongFromAI);

  const aiImport = async () => {
    if (!title.trim()) { toast.error("Informe o título primeiro"); return; }
    setImporting(true);
    try {
      const r = await importFn({ data: { title, artist, youtubeUrl: youtube } });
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

  const save = async () => {
    if (!title.trim()) { toast.error("Título obrigatório"); return; }
    setSaving(true);
    const payload = {
      title: title.trim(),
      artist: artist.trim() || null,
      youtube_url: youtube.trim() || null,
      original_key: key.trim() || null,
      bpm: bpm ? Number(bpm) : null,
      lyrics: lyrics || null,
      chords: chords || null,
    };
    const op = initial
      ? supabase.from("songs").update(payload).eq("id", initial.id)
      : supabase.from("songs").insert(payload);
    const { error } = await op;
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("Música salva"); onSaved(); }
  };

  return (
    <div className="space-y-3 max-h-[70vh] overflow-auto">
      <div className="grid grid-cols-2 gap-2">
        <Input placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
        <Input placeholder="Artista" value={artist} onChange={(e) => setArtist(e.target.value)} />
      </div>
      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        <Input placeholder="Link do YouTube (opcional)" value={youtube} onChange={(e) => setYoutube(e.target.value)} />
        <Input placeholder="Tom" value={key} onChange={(e) => setKey(e.target.value)} className="w-20" />
        <Input placeholder="BPM" value={bpm} onChange={(e) => setBpm(e.target.value)} className="w-20" />
      </div>
      <Button type="button" variant="secondary" onClick={aiImport} disabled={importing} className="w-full">
        <Sparkles className="h-4 w-4" /> {importing ? "Buscando com IA..." : "Importar letra + cifra com IA"}
      </Button>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Cifra (acordes acima da letra)</label>
        <Textarea value={chords} onChange={(e) => setChords(e.target.value)} rows={10} className="font-mono text-xs" />
      </div>
      <div>
        <label className="text-xs font-medium text-muted-foreground">Letra (apenas texto, para mídia/back)</label>
        <Textarea value={lyrics} onChange={(e) => setLyrics(e.target.value)} rows={6} />
      </div>
      <Button onClick={save} disabled={saving} className="w-full">{saving ? "Salvando..." : "Salvar"}</Button>
    </div>
  );
}
