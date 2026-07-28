import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Church, Plus, Music, Trash2, GripVertical, ArrowUp, ArrowDown, Search, Calendar, Clock, MapPin, Radio,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/cultos")({
  component: CultosPage,
});

type EventRow = {
  id: string;
  title: string;
  event_type: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
};

type Song = {
  id: string;
  title: string;
  artist: string | null;
  original_key: string | null;
  cover_url: string | null;
  duration_seconds: number | null;
};

type SetlistSong = {
  id: string;
  song_id: string;
  position: number;
  key_override: string | null;
  notes: string | null;
  song?: Song;
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function CultosPage() {
  const { role } = useAuth();
  const canEdit = role === "admin" || role === "lider";

  const [events, setEvents] = useState<EventRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("events")
      .select("id,title,event_type,starts_at,ends_at,location")
      .order("starts_at", { ascending: false });
    const list = (data ?? []) as EventRow[];
    setEvents(list);
    setSelectedId((prev) => prev ?? list[0]?.id ?? null);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const selected = events.find((e) => e.id === selectedId) ?? null;

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Church className="h-7 w-7 text-brand" /> Cultos
          </h1>
          <p className="text-sm text-muted-foreground">
            Monte o repertório de louvor de cada culto ou evento.
          </p>
        </div>
        {canEdit && <NewCultoDialog onCreated={(id) => { load(); setSelectedId(id); }} />}
      </div>

      {loading ? (
        <div className="py-12 text-center text-muted-foreground">Carregando...</div>
      ) : events.length === 0 ? (
        <Card className="p-10 text-center">
          <Church className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-medium">Nenhum culto cadastrado</p>
          <p className="text-sm text-muted-foreground">Crie um culto para começar a montar o repertório.</p>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="space-y-2">
            {events.map((e) => {
              const active = selectedId === e.id;
              return (
                <button
                  key={e.id}
                  onClick={() => setSelectedId(e.id)}
                  className={`w-full text-left rounded-xl border p-3 transition ${
                    active ? "border-brand bg-brand/5" : "border-border hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-semibold truncate">{e.title}</div>
                    <Badge variant={active ? "default" : "outline"} className="shrink-0 text-[10px] uppercase">
                      {e.event_type}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{fmtDate(e.starts_at)}</span>
                    {e.location && (
                      <span className="flex items-center gap-1 truncate"><MapPin className="h-3 w-3" />{e.location}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {selected ? (
            <SetlistEditor event={selected} canEdit={canEdit} />
          ) : (
            <Card className="p-10 text-center text-muted-foreground">Selecione um culto ao lado</Card>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

// -------------- New culto dialog --------------

function NewCultoDialog({ onCreated }: { onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("Culto de Domingo");
  const [type, setType] = useState<string>("culto");
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState<string>("19:00");
  const [location, setLocation] = useState<string>("14ª IPR");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!title.trim()) return toast.error("Informe o título do culto");
    setSaving(true);
    const iso = new Date(`${date}T${time}:00`).toISOString();
    const { data, error } = await supabase
      .from("events")
      .insert({ title: title.trim(), event_type: type, starts_at: iso, location: location.trim() || null })
      .select("id")
      .single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Culto criado");
    setOpen(false);
    onCreated(data!.id);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="h-4 w-4" /> Novo culto</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Novo culto / evento</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-muted-foreground">Título</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Tipo</label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="culto">Culto</SelectItem>
                <SelectItem value="ensaio">Ensaio</SelectItem>
                <SelectItem value="conferencia">Conferência</SelectItem>
                <SelectItem value="evento">Outro evento</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs text-muted-foreground">Data</label>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Hora</label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="text-xs text-muted-foreground">Local</label>
            <Input value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Criar culto"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// -------------- Setlist editor --------------

function SetlistEditor({ event, canEdit }: { event: EventRow; canEdit: boolean }) {
  const [setlistId, setSetlistId] = useState<string | null>(null);
  const [items, setItems] = useState<SetlistSong[]>([]);
  const [songs, setSongs] = useState<Song[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      let sl = await supabase.from("setlists").select("id").eq("event_id", event.id).maybeSingle();
      if (!sl.data && canEdit) {
        const ins = await supabase.from("setlists").insert({ event_id: event.id, name: "Louvores do culto" }).select("id").single();
        if (!ins.error) sl = { data: ins.data, error: null } as typeof sl;
      }
      if (cancelled) return;
      setSetlistId(sl.data?.id ?? null);
      const s = await supabase.from("songs").select("id,title,artist,original_key,cover_url,duration_seconds").order("title");
      if (cancelled) return;
      setSongs((s.data ?? []) as Song[]);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [event.id, canEdit]);

  const loadItems = async (sid: string) => {
    const { data } = await supabase
      .from("setlist_songs")
      .select("*, song:songs(id,title,artist,original_key,cover_url,duration_seconds)")
      .eq("setlist_id", sid)
      .order("position");
    setItems((data ?? []) as SetlistSong[]);
  };
  useEffect(() => { if (setlistId) loadItems(setlistId); }, [setlistId]);

  const addSong = async (songId: string) => {
    if (!setlistId) return;
    if (items.some((i) => i.song_id === songId)) return toast.info("Louvor já está no repertório");
    const nextPos = (items[items.length - 1]?.position ?? -1) + 1;
    const { error } = await supabase.from("setlist_songs").insert({ setlist_id: setlistId, song_id: songId, position: nextPos });
    if (error) return toast.error(error.message);
    await loadItems(setlistId);
  };
  const removeItem = async (id: string) => {
    const { error } = await supabase.from("setlist_songs").delete().eq("id", id);
    if (error) return toast.error(error.message);
    if (setlistId) await loadItems(setlistId);
  };
  const move = async (idx: number, dir: -1 | 1) => {
    const j = idx + dir;
    if (j < 0 || j >= items.length) return;
    const a = items[idx];
    const b = items[j];
    await supabase.from("setlist_songs").update({ position: b.position }).eq("id", a.id);
    await supabase.from("setlist_songs").update({ position: a.position }).eq("id", b.id);
    if (setlistId) await loadItems(setlistId);
  };

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    const inSet = new Set(items.map((i) => i.song_id));
    return songs.filter((s) => !inSet.has(s.id) && (!term || s.title.toLowerCase().includes(term) || (s.artist ?? "").toLowerCase().includes(term)));
  }, [songs, items, q]);

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Repertório do culto</div>
            <div className="text-lg font-semibold">{event.title}</div>
            <div className="text-xs text-muted-foreground flex items-center gap-3 mt-0.5">
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{fmtDate(event.starts_at)}</span>
              {event.location && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{event.location}</span>}
            </div>
          </div>
          <Link to="/dashboard/aovivo/$eventId" params={{ eventId: event.id }}>
            <Button variant="outline" size="sm"><Radio className="h-3 w-3" /> Modo ao vivo</Button>
          </Link>
        </div>

        {loading ? (
          <div className="py-8 text-center text-sm text-muted-foreground">Carregando...</div>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            Nenhum louvor adicionado ainda. Escolha abaixo na biblioteca.
          </div>
        ) : (
          <ol className="space-y-2">
            {items.map((it, idx) => (
              <li key={it.id} className="flex items-center gap-3 rounded-lg border border-border p-2">
                <GripVertical className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="w-6 text-center text-xs font-mono text-muted-foreground">{idx + 1}</span>
                {it.song?.cover_url ? (
                  <img src={it.song.cover_url} className="h-10 w-10 rounded object-cover" alt="" />
                ) : (
                  <div className="h-10 w-10 rounded bg-muted flex items-center justify-center"><Music className="h-4 w-4 text-muted-foreground" /></div>
                )}
                <div className="min-w-0 flex-1">
                  <Link to="/dashboard/cifra/$songId" params={{ songId: it.song_id }} className="block truncate font-medium hover:underline">
                    {it.song?.title}
                  </Link>
                  <div className="truncate text-xs text-muted-foreground">{it.song?.artist ?? "—"}</div>
                </div>
                {it.song?.original_key && <Badge variant="secondary">{it.song.original_key}</Badge>}
                {canEdit && (
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => move(idx, -1)} disabled={idx === 0}><ArrowUp className="h-3 w-3" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => move(idx, 1)} disabled={idx === items.length - 1}><ArrowDown className="h-3 w-3" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => removeItem(it.id)}><Trash2 className="h-3 w-3" /></Button>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </Card>

      {canEdit && (
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div className="text-sm font-semibold">Biblioteca de louvores</div>
            <Link to="/dashboard/repertorio" className="text-xs text-primary hover:underline">Gerenciar repertório →</Link>
          </div>
          <div className="mb-3 relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar louvor por título ou artista" className="pl-9" />
          </div>
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-sm text-muted-foreground">Nenhum louvor disponível.</div>
          ) : (
            <div className="grid gap-2 max-h-[420px] overflow-auto pr-1">
              {filtered.map((s) => (
                <button
                  key={s.id}
                  onClick={() => addSong(s.id)}
                  className="flex items-center gap-3 rounded-lg border border-border p-2 text-left hover:border-primary/60 hover:bg-primary/5"
                >
                  {s.cover_url ? (
                    <img src={s.cover_url} className="h-10 w-10 rounded object-cover" alt="" />
                  ) : (
                    <div className="h-10 w-10 rounded bg-muted flex items-center justify-center"><Music className="h-4 w-4 text-muted-foreground" /></div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{s.title}</div>
                    <div className="truncate text-xs text-muted-foreground">{s.artist ?? "—"}</div>
                  </div>
                  {s.original_key && <Badge variant="outline">{s.original_key}</Badge>}
                  <Plus className="h-4 w-4 text-primary" />
                </button>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
