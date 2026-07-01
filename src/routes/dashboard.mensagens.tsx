import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send, Search, ArrowLeft, MessagesSquare } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/dashboard/mensagens")({
  component: MensagensPage,
});

type Profile = { id: string; full_name: string; email: string | null };
type Message = {
  id: string;
  from_user: string;
  to_user: string;
  content: string;
  read_at: string | null;
  created_at: string;
};

function MensagensPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: profiles = [] } = useQuery({
    queryKey: ["chat-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("id, full_name, email").order("full_name");
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const { data: messages = [] } = useQuery({
    queryKey: ["chat-messages", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("messages")
        .select("id, from_user, to_user, content, read_at, created_at")
        .or(`from_user.eq.${user!.id},to_user.eq.${user!.id}`)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Message[];
    },
  });

  // Realtime
  useEffect(() => {
    if (!user) return;
    const ch = supabase
      .channel(`msg-${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => {
        qc.invalidateQueries({ queryKey: ["chat-messages", user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user, qc]);

  // Conversas por outra pessoa (última mensagem + não lidas)
  const conversations = useMemo(() => {
    if (!user) return [];
    const map = new Map<string, { other: Profile; last: Message; unread: number }>();
    for (const m of messages) {
      const otherId = m.from_user === user.id ? m.to_user : m.from_user;
      const other = profiles.find((p) => p.id === otherId);
      if (!other) continue;
      const existing = map.get(otherId);
      const unreadInc = m.to_user === user.id && !m.read_at ? 1 : 0;
      if (!existing || m.created_at > existing.last.created_at) {
        map.set(otherId, { other, last: m, unread: (existing?.unread ?? 0) + unreadInc });
      } else {
        existing.unread += unreadInc;
      }
    }
    let list = [...map.values()].sort((a, b) => b.last.created_at.localeCompare(a.last.created_at));
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((c) => c.other.full_name?.toLowerCase().includes(q));
    }
    return list;
  }, [messages, profiles, user, search]);

  const otherProfiles = useMemo(
    () => profiles.filter((p) => p.id !== user?.id && (!search || p.full_name?.toLowerCase().includes(search.toLowerCase()))),
    [profiles, user, search],
  );

  const thread = useMemo(
    () => messages.filter((m) => selected && (m.from_user === selected || m.to_user === selected)),
    [messages, selected],
  );

  const selectedProfile = profiles.find((p) => p.id === selected);

  // Auto scroll
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [thread.length, selected]);

  // Marca como lidas ao abrir conversa
  useEffect(() => {
    if (!selected || !user) return;
    const unread = thread.filter((m) => m.to_user === user.id && !m.read_at).map((m) => m.id);
    if (unread.length === 0) return;
    supabase.from("messages").update({ read_at: new Date().toISOString() }).in("id", unread).then(() => {
      qc.invalidateQueries({ queryKey: ["chat-messages", user.id] });
    });
  }, [selected, thread, user, qc]);

  const send = async () => {
    if (!draft.trim() || !selected || !user) return;
    const content = draft.trim();
    setDraft("");
    const { error } = await supabase.from("messages").insert({ from_user: user.id, to_user: selected, content });
    if (error) { toast.error(error.message); setDraft(content); return; }
    qc.invalidateQueries({ queryKey: ["chat-messages", user.id] });
  };

  return (
    <div className="h-[calc(100vh-8rem)]">
      <div className="grid h-full gap-0 overflow-hidden rounded-2xl border border-border bg-card lg:grid-cols-[320px_1fr]">
        {/* Lista */}
        <aside className={`flex flex-col border-r border-border ${selected ? "hidden lg:flex" : "flex"}`}>
          <div className="border-b border-border p-3">
            <h1 className="mb-2 font-display text-lg font-bold">Mensagens</h1>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar pessoas..." className="pl-9"/>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {conversations.length > 0 && (
              <div className="px-3 pt-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Conversas</div>
            )}
            {conversations.map((c) => (
              <button key={c.other.id} onClick={() => setSelected(c.other.id)}
                className={`flex w-full items-center gap-3 border-b border-border/50 px-3 py-3 text-left transition-colors hover:bg-muted/50 ${selected === c.other.id ? "bg-muted/60" : ""}`}>
                <Avatar name={c.other.full_name}/>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{c.other.full_name}</span>
                    <span className="text-[10px] text-muted-foreground">{fmtTime(c.last.created_at)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs text-muted-foreground">{c.last.content}</span>
                    {c.unread > 0 && <span className="rounded-full bg-brand px-1.5 text-[10px] font-bold text-brand-foreground">{c.unread}</span>}
                  </div>
                </div>
              </button>
            ))}
            <div className="px-3 pt-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Nova conversa</div>
            {otherProfiles.filter((p) => !conversations.some((c) => c.other.id === p.id)).map((p) => (
              <button key={p.id} onClick={() => setSelected(p.id)}
                className="flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-muted/50">
                <Avatar name={p.full_name}/>
                <span className="truncate text-sm">{p.full_name}</span>
              </button>
            ))}
          </div>
        </aside>

        {/* Thread */}
        <section className={`flex-col ${selected ? "flex" : "hidden lg:flex"}`}>
          {!selected ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-muted-foreground">
              <MessagesSquare className="h-12 w-12 opacity-40"/>
              <p>Selecione uma conversa para começar</p>
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 border-b border-border p-3">
                <button onClick={() => setSelected(null)} className="lg:hidden"><ArrowLeft className="h-5 w-5"/></button>
                <Avatar name={selectedProfile?.full_name ?? "?"}/>
                <div className="min-w-0">
                  <div className="truncate font-semibold">{selectedProfile?.full_name}</div>
                  <div className="truncate text-xs text-muted-foreground">{selectedProfile?.email}</div>
                </div>
              </header>
              <div ref={scrollRef} className="flex-1 space-y-2 overflow-y-auto bg-muted/20 p-4">
                {thread.map((m) => {
                  const mine = m.from_user === user?.id;
                  return (
                    <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                      <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? "rounded-br-sm bg-brand text-brand-foreground" : "rounded-bl-sm bg-card"}`}>
                        <p className="whitespace-pre-wrap break-words">{m.content}</p>
                        <div className={`mt-1 text-[10px] ${mine ? "text-brand-foreground/70" : "text-muted-foreground"}`}>{fmtTime(m.created_at)}</div>
                      </div>
                    </div>
                  );
                })}
                {thread.length === 0 && <p className="pt-8 text-center text-sm text-muted-foreground">Nenhuma mensagem ainda. Diga oi!</p>}
              </div>
              <form className="flex items-end gap-2 border-t border-border p-3" onSubmit={(e) => { e.preventDefault(); send(); }}>
                <Input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Escreva uma mensagem..." maxLength={4000}/>
                <Button type="submit" disabled={!draft.trim()} className="gap-1"><Send className="h-4 w-4"/></Button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full font-display text-sm font-bold text-brand-foreground" style={{ background: "var(--gradient-brand)" }}>
      {(name || "?").charAt(0).toUpperCase()}
    </div>
  );
}

function fmtTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}
