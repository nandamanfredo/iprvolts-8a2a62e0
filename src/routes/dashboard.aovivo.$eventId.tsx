import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ChordViewer } from "@/components/dashboard/ChordViewer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Radio, Play, Square, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/aovivo/$eventId")({
  component: AoVivoPage,
});

type Song = { id: string; title: string; artist: string | null; original_key: string | null; chords: string | null; lyrics: string | null };
type SetlistSong = { id: string; song_id: string; position: number; key_override: string | null; song?: Song };
type LiveSession = { event_id: string; current_song_id: string | null; current_key: string | null; is_active: boolean };

function AoVivoPage() {
  const { eventId } = Route.useParams();
  const { role } = useAuth();
  const canControl = role === "admin" || role === "lider";

  const [eventTitle, setEventTitle] = useState("");
  const [setlistId, setSetlistId] = useState<string | null>(null);
  const [items, setItems] = useState<SetlistSong[]>([]);
  const [live, setLive] = useState<LiveSession | null>(null);
  const [allSongs, setAllSongs] = useState<Song[]>([]);
  const [search, setSearch] = useState("");

  // Load event + setlist
  useEffect(() => {
    (async () => {
      const ev = await supabase.from("events").select("title").eq("id", eventId).maybeSingle();
      setEventTitle(ev.data?.title ?? "");
      let sl = await supabase.from("setlists").select("id").eq("event_id", eventId).maybeSingle();
      if (!sl.data && canControl) {
        const ins = await supabase.from("setlists").insert({ event_id: eventId, name: "Repertório" }).select("id").single();
        sl = { data: ins.data, error: ins.error } as typeof sl;
      }
      if (sl.data) setSetlistId(sl.data.id);
      const ls = await supabase.from("live_sessions").select("*").eq("event_id", eventId).maybeSingle();
      setLive(ls.data as LiveSession | null);
      const songs = await supabase.from("songs").select("id,title,artist,original_key,chords,lyrics").order("title");
      setAllSongs((songs.data ?? []) as Song[]);
    })();
  }, [eventId, canControl]);

  const loadItems = async (sid: string) => {
    const { data } = await supabase.from("setlist_songs").select("*, song:songs(*)").eq("setlist_id", sid).order("position");
    setItems((data ?? []) as SetlistSong[]);
  };
  useEffect(() => { if (setlistId) loadItems(setlistId); }, [setlistId]);

  // Realtime live session
  useEffect(() => {
    const ch = supabase
      .channel(`live-${eventId}-${Math.random()}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "live_sessions", filter: `event_id=eq.${eventId}` }, (payload) => {
        setLive((payload.new as LiveSession) ?? null);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "setlist_songs" }, () => {
        if (setlistId) loadItems(setlistId);
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [eventId, setlistId]);

  const currentSong = useMemo(() => {
    const found = items.find((i) => i.song_id === live?.current_song_id)?.song
      ?? allSongs.find((s) => s.id === live?.current_song_id);
    return found ?? null;
  }, [items, allSongs, live?.current_song_id]);

  const currentKey = live?.current_key
    ?? items.find((i) => i.song_id === live?.current_song_id)?.key_override
    ?? currentSong?.original_key
    ?? null;

  const addSong = async (songId: string) => {
    if (!setlistId) return;
    const nextPos = (items[items.length - 1]?.position ?? -1) + 1;
    const { error } = await supabase.from("setlist_songs").insert({ setlist_id: setlistId, song_id: songId, position: nextPos });
    if (error) toast.error(error.message);
  };
  const removeItem = async (id: string) => {
    const { error } = await supabase.from("setlist_songs").delete().eq("id", id);
    if (error) toast.error(error.message);
  };
  const setActive = async (songId: string | null, key: string | null) => {
    const payload = { event_id: eventId, current_song_id: songId, current_key: key, is_active: songId !== null };
    const { error } = await supabase.from("live_sessions").upsert(payload, { onConflict: "event_id" });
    if (error) toast.error(error.message);
  };

  const filteredSongs = allSongs.filter((s) =>
    !search || s.title.toLowerCase().includes(search.toLowerCase()) || (s.artist ?? "").toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <DashboardShell>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold flex items-center gap-2">
            <Radio className={`h-6 w-6 ${live?.is_active ? "text-red-500 animate-pulse" : "text-muted-foreground"}`} />
            Modo Ao Vivo
          </h1>
          <p className="text-sm text-muted-foreground">{eventTitle}</p>
        </div>
        {live?.is_active && <Badge className="bg-red-500 text-white">AO VIVO</Badge>}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_400px]">
        <div>
          {currentSong ? (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Tocando agora</div>
                  <h2 className="font-display text-2xl font-bold">{currentSong.title}</h2>
                  <div className="text-sm text-muted-foreground">{currentSong.artist} · Tom: {currentKey || "—"}</div>
                </div>
                {canControl && (
                  <Button size="sm" variant="outline" onClick={() => setActive(null, null)}>
                    <Square className="h-3 w-3" /> Encerrar
                  </Button>
                )}
              </div>
              <ChordViewer chords={currentSong.chords ?? ""} originalKey={currentSong.original_key} />
              {currentSong.lyrics && (
                <div className="mt-4 rounded-2xl border border-border p-4">
                  <div className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Letra (mídia/back)</div>
                  <pre className="whitespace-pre-wrap text-sm">{currentSong.lyrics}</pre>
                </div>
              )}
            </div>
          ) : (
            <Card className="p-10 text-center">
              <Radio className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-medium">Nenhuma música tocando</p>
              <p className="text-sm text-muted-foreground">
                {canControl ? "Selecione uma música no repertório ao lado para começar." : "Aguarde o líder iniciar."}
              </p>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Repertório do culto</h3>
              <Badge variant="outline">{items.length}</Badge>
            </div>
            {items.length === 0 ? (
              <p className="text-xs text-muted-foreground">Vazio</p>
            ) : (
              <ul className="space-y-1">
                {items.map((it, idx) => {
                  const active = live?.current_song_id === it.song_id;
                  return (
                    <li key={it.id} className={`flex items-center gap-2 rounded-lg border p-2 text-sm ${active ? "border-brand bg-brand/10" : "border-border"}`}>
                      <span className="text-xs text-muted-foreground w-5">{idx + 1}.</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium">{it.song?.title}</div>
                        <div className="truncate text-xs text-muted-foreground">{it.song?.artist} · {it.key_override || it.song?.original_key || "—"}</div>
                      </div>
                      {canControl && (
                        <>
                          <Button size="sm" variant={active ? "default" : "outline"} onClick={() => setActive(it.song_id, it.key_override || it.song?.original_key || null)}>
                            <Play className="h-3 w-3" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => removeItem(it.id)}><Trash2 className="h-3 w-3" /></Button>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {canControl && (
            <Card className="p-4">
              <h3 className="mb-2 font-semibold">Adicionar música</h3>
              <Input placeholder="Buscar..." value={search} onChange={(e) => setSearch(e.target.value)} className="mb-2" />
              <div className="max-h-64 overflow-auto space-y-1">
                {filteredSongs.slice(0, 30).map((s) => (
                  <button key={s.id} onClick={() => addSong(s.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-border p-2 text-left text-sm hover:bg-muted">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{s.title}</div>
                      <div className="truncate text-xs text-muted-foreground">{s.artist}</div>
                    </div>
                    <Plus className="h-3 w-3 shrink-0" />
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
