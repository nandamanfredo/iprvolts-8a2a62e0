// Pure functions for automatic schedule generation.

export type MemberRow = {
  user_id: string;
  ministry_id: string;
  position_id: string | null;
  is_fixed: boolean;
};

export type StatRow = { user_id: string; count: number; lastAt: number | null };

export interface AutoCtx {
  members: MemberRow[];
  stats: Map<string, StatRow>;
  /** user_id assigned per event_id (across all ministries) */
  busyByEvent: Map<string, Set<string>>;
}

export function pickVolunteers(
  ctx: AutoCtx,
  args: {
    eventId: string;
    ministryId: string;
    positionId: string;
    quantity: number;
  },
): string[] {
  const busy = ctx.busyByEvent.get(args.eventId) ?? new Set<string>();
  const candidates = ctx.members.filter(
    (m) =>
      m.ministry_id === args.ministryId &&
      m.position_id === args.positionId &&
      !busy.has(m.user_id),
  );

  candidates.sort((a, b) => {
    // 1. Fixed first
    if (a.is_fixed !== b.is_fixed) return a.is_fixed ? -1 : 1;
    const sa = ctx.stats.get(a.user_id) ?? { user_id: a.user_id, count: 0, lastAt: null };
    const sb = ctx.stats.get(b.user_id) ?? { user_id: b.user_id, count: 0, lastAt: null };
    // 2. Fewer services
    if (sa.count !== sb.count) return sa.count - sb.count;
    // 3. Longer time without serving
    const la = sa.lastAt ?? 0;
    const lb = sb.lastAt ?? 0;
    return la - lb;
  });

  const picked = candidates.slice(0, args.quantity).map((m) => m.user_id);
  picked.forEach((u) => {
    busy.add(u);
    const s = ctx.stats.get(u) ?? { user_id: u, count: 0, lastAt: null };
    ctx.stats.set(u, { user_id: u, count: s.count + 1, lastAt: Date.now() });
  });
  ctx.busyByEvent.set(args.eventId, busy);
  return picked;
}
