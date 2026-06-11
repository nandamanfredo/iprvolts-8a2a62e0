import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Megaphone, Plus, Trash2, Pin } from "lucide-react";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

export const Route = createFileRoute("/dashboard/comunicados")({
  component: ComunicadosPage,
});

type Announcement = {
  id: string;
  title: string;
  body: string;
  ministry_id: string | null;
  created_by: string | null;
  created_at: string;
};
type Ministry = { id: string; name: string; emoji: string | null };
type Profile = { id: string; full_name: string };

async function fetchData() {
  const [a, m, p] = await Promise.all([
    supabase.from("announcements").select("id, title, body, ministry_id, created_by, created_at").order("created_at", { ascending: false }),
    supabase.from("ministries").select("id, name, emoji").order("name"),
    supabase.from("profiles").select("id, full_name"),
  ]);
  if (a.error) throw a.error;
  if (m.error) throw m.error;
  if (p.error) throw p.error;
  return {
    items: (a.data ?? []) as Announcement[],
    ministries: (m.data ?? []) as Ministry[],
    profiles: (p.data ?? []) as Profile[],
  };
}

function ComunicadosPage() {
  const { user, role } = useAuth();
  const qc = useQueryClient();
  const canPost = role === "admin" || role === "lider";
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [ministryId, setMinistryId] = useState<string>("all");

  const { data, isLoading } = useQuery({ queryKey: ["announcements"], queryFn: fetchData });

  const createMut = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("announcements").insert({
        title: title.trim(),
        body: body.trim(),
        ministry_id: ministryId === "all" ? null : ministryId,
        created_by: user!.id,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Comunicado publicado");
      qc.invalidateQueries({ queryKey: ["announcements"] });
      setOpen(false); setTitle(""); setBody(""); setMinistryId("all");
      // mark as read so the bell doesn't ping the author
      try {
        const last = new Date().toISOString();
        localStorage.setItem("notif:lastReadAt", last);
      } catch {/* ignore */}
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("announcements").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Comunicado removido");
      qc.invalidateQueries({ queryKey: ["announcements"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const ministryMap = new Map((data?.ministries ?? []).map((m) => [m.id, m]));
  const profileMap = new Map((data?.profiles ?? []).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">Módulo 4</div>
          <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">Comunicados</h1>
          <p className="mt-1 text-muted-foreground">Avisos para toda a igreja ou ministérios específicos.</p>
        </div>
        {canPost && (
          <Button onClick={() => setOpen(true)} className="gap-2">
            <Plus className="h-4 w-4" /> Novo comunicado
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Carregando…</div>
      ) : (data?.items ?? []).length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center">
          <Megaphone className="mx-auto h-10 w-10 text-muted-foreground" />
          <p className="mt-3 font-display text-lg font-semibold">Nenhum comunicado ainda</p>
          <p className="text-sm text-muted-foreground">Quando um líder publicar um aviso, ele aparece aqui.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {(data?.items ?? []).map((a) => {
            const m = a.ministry_id ? ministryMap.get(a.ministry_id) : null;
            const author = a.created_by ? profileMap.get(a.created_by) : null;
            const canDelete = role === "admin" || a.created_by === user?.id;
            return (
              <article key={a.id} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold">{a.title}</h2>
                      {m ? (
                        <Badge variant="secondary" className="gap-1">{m.emoji} {m.name}</Badge>
                      ) : (
                        <Badge className="gap-1 bg-brand/10 text-brand hover:bg-brand/15"><Pin className="h-3 w-3" /> Geral</Badge>
                      )}
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{a.body}</p>
                    <div className="mt-3 text-xs text-muted-foreground">
                      {author?.full_name ?? "Liderança"} · {formatDistanceToNow(new Date(a.created_at), { addSuffix: true, locale: ptBR })}
                    </div>
                  </div>
                  {canDelete && (
                    <Button variant="ghost" size="icon" onClick={() => {
                      if (confirm("Remover este comunicado?")) deleteMut.mutate(a.id);
                    }}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo comunicado</DialogTitle>
            <DialogDescription>Envie um aviso para toda a igreja ou para um ministério específico.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Título</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Ensaio extra no sábado" />
            </div>
            <div className="space-y-1.5">
              <Label>Mensagem</Label>
              <Textarea value={body} onChange={(e) => setBody(e.target.value)} rows={5} placeholder="Detalhes do aviso…" />
            </div>
            <div className="space-y-1.5">
              <Label>Destinatário</Label>
              <Select value={ministryId} onValueChange={setMinistryId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os voluntários</SelectItem>
                  {(data?.ministries ?? []).map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.emoji} {m.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={() => createMut.mutate()} disabled={!title.trim() || !body.trim() || createMut.isPending}>
              {createMut.isPending ? "Publicando…" : "Publicar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
