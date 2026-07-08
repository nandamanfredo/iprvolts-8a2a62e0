import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bell, Megaphone, Calendar } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

type Item =
  | { kind: "announcement"; id: string; title: string; body: string; at: string; href: string }
  | { kind: "assignment"; id: string; title: string; body: string; at: string; href: string };

const LAST_READ_KEY = "notif:lastReadAt";

export function NotificationBell() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [lastRead, setLastRead] = useState<string>(() => {
    if (typeof window === "undefined") return new Date(0).toISOString();
    return localStorage.getItem(LAST_READ_KEY) ?? new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    const load = async () => {
      const sinceIso = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
      const nowIso = new Date().toISOString();
      const [a, sa] = await Promise.all([
        supabase
          .from("announcements")
          .select("id, title, body, created_at, ministry_id")
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(15),
        supabase
          .from("schedule_assignments")
          .select("id, created_at, schedule:schedule_id(id, event:event_id(title, starts_at))")
          .eq("user_id", user.id)
          .gte("created_at", sinceIso)
          .order("created_at", { ascending: false })
          .limit(20),
      ]);

      const list: Item[] = [];
      (a.data ?? []).forEach((row) =>
        list.push({
          kind: "announcement",
          id: row.id,
          title: row.title,
          body: row.body,
          at: row.created_at,
          href: "/dashboard/comunicados",
        }),
      );
      (sa.data ?? []).forEach((row: any) => {
        const ev = row.schedule?.event;
        if (!ev) return;
        // Só notifica escalas para eventos futuros
        if (new Date(ev.starts_at).toISOString() < nowIso) return;
        list.push({
          kind: "assignment",
          id: row.id,
          title: `Você foi escalado: ${ev.title}`,
          body: format(new Date(ev.starts_at), "dd 'de' MMM 'às' HH:mm", { locale: ptBR }),
          at: row.created_at,
          href: "/dashboard/escalas",
        });
      });
      list.sort((x, y) => +new Date(y.at) - +new Date(x.at));
      if (!cancelled) setItems(list.slice(0, 20));
    };


    load();

    const ch = supabase
      .channel(`notif-bell-${user.id}-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "announcements" }, load)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "schedule_assignments", filter: `user_id=eq.${user.id}` },
        load,
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(ch);
    };
  }, [user]);

  const unread = useMemo(
    () => items.filter((i) => new Date(i.at) > new Date(lastRead)).length,
    [items, lastRead],
  );

  const markRead = () => {
    const now = new Date().toISOString();
    try {
      localStorage.setItem(LAST_READ_KEY, now);
    } catch {/* ignore */}
    setLastRead(now);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) markRead();
      }}
    >
      <PopoverTrigger asChild>
        <button
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="Notificações"
        >
          <Bell className="h-4 w-4" />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="font-display text-sm font-bold">Notificações</div>
          <Button variant="ghost" size="sm" onClick={markRead} className="h-7 text-xs">
            Marcar como lidas
          </Button>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {items.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-muted-foreground">Sem novidades por aqui.</div>
          ) : (
            items.map((i) => {
              const isNew = new Date(i.at) > new Date(lastRead);
              const Icon = i.kind === "announcement" ? Megaphone : Calendar;
              return (
                <Link
                  key={`${i.kind}-${i.id}`}
                  to={i.href}
                  onClick={() => setOpen(false)}
                  className="flex gap-3 border-b border-border/60 px-4 py-3 transition-colors last:border-0 hover:bg-muted/50"
                >
                  <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isNew ? "bg-brand/10 text-brand" : "bg-muted text-muted-foreground"}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold">{i.title}</p>
                      {isNew && <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />}
                    </div>
                    <p className="line-clamp-2 text-xs text-muted-foreground">{i.body}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                      {formatDistanceToNow(new Date(i.at), { addSuffix: true, locale: ptBR })}
                    </p>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
