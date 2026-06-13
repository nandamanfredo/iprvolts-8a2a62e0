import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ChordViewer } from "@/components/dashboard/ChordViewer";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Youtube } from "lucide-react";

export const Route = createFileRoute("/dashboard/cifra/$songId")({
  component: CifraPage,
});

type Song = {
  id: string; title: string; artist: string | null; youtube_url: string | null;
  original_key: string | null; chords: string | null; lyrics: string | null; bpm: number | null;
};

function CifraPage() {
  const { songId } = Route.useParams();
  const [song, setSong] = useState<Song | null>(null);

  useEffect(() => {
    supabase.from("songs").select("*").eq("id", songId).maybeSingle().then(({ data }) => {
      setSong(data as Song | null);
    });
  }, [songId]);

  if (!song) return <DashboardShell><div className="py-12 text-center text-muted-foreground">Carregando...</div></DashboardShell>;

  return (
    <DashboardShell>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <Link to="/dashboard/repertorio"><Button size="sm" variant="ghost"><ArrowLeft className="h-3 w-3" /> Repertório</Button></Link>
          <h1 className="mt-2 font-display text-3xl font-bold">{song.title}</h1>
          <div className="text-sm text-muted-foreground">{song.artist}{song.bpm ? ` · ${song.bpm} bpm` : ""}</div>
        </div>
        {song.youtube_url && (
          <a href={song.youtube_url} target="_blank" rel="noreferrer">
            <Button variant="outline" size="sm"><Youtube className="h-3 w-3" /> YouTube</Button>
          </a>
        )}
      </div>
      <ChordViewer chords={song.chords ?? ""} originalKey={song.original_key} />
      {song.lyrics && (
        <div className="mt-6 rounded-2xl border border-border p-5">
          <div className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Letra (para mídia/back)</div>
          <pre className="whitespace-pre-wrap text-sm leading-relaxed">{song.lyrics}</pre>
        </div>
      )}
    </DashboardShell>
  );
}
