import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { motion } from "framer-motion";
import { Activity, Search } from "lucide-react";

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  faculty_created: { label: "Faculty Created", color: "bg-success/10 text-success" },
  queue_created: { label: "Queue Created", color: "bg-primary/10 text-primary" },
  special_request_approved: { label: "Request Approved", color: "bg-success/10 text-success" },
  special_request_rejected: { label: "Request Rejected", color: "bg-destructive/10 text-destructive" },
};

export default function AdminActivityLogs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");

  useEffect(() => {
    (async () => {
      const { data: logRows } = await supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      const userIds = Array.from(new Set((logRows || []).map((l) => l.user_id)));
      let profileMap: Record<string, any> = {};
      if (userIds.length) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name, email")
          .in("user_id", userIds);
        profiles?.forEach((p) => { profileMap[p.user_id] = p; });
      }
      setLogs((logRows || []).map((l) => ({ ...l, profile: profileMap[l.user_id] })));
      setLoading(false);
    })();
  }, []);

  const actions = Array.from(new Set(logs.map((l) => l.action)));

  const filtered = logs.filter((l) => {
    if (actionFilter !== "all" && l.action !== actionFilter) return false;
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      l.profile?.full_name?.toLowerCase().includes(s) ||
      l.profile?.email?.toLowerCase().includes(s) ||
      l.details?.toLowerCase().includes(s) ||
      l.action?.toLowerCase().includes(s)
    );
  });

  if (loading)
    return (
      <div className="flex justify-center py-12">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <Activity className="h-6 w-6" /> Activity Logs
        </h1>
        <p className="text-muted-foreground">Every important system action with timestamps</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by user, action, or details..."
            className="w-full rounded-lg border border-input bg-card pl-10 pr-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-lg border border-input bg-card px-4 py-2.5 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="all">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>{ACTION_LABELS[a]?.label || a}</option>
          ))}
        </select>
      </div>

      <div className="rounded-xl bg-card shadow-card overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-center text-muted-foreground py-12">No activity logs match your filters.</p>
        ) : (
          <div className="divide-y divide-border">
            {filtered.map((log, i) => {
              const meta = ACTION_LABELS[log.action] || { label: log.action, color: "bg-secondary text-foreground" };
              return (
                <motion.div
                  key={log.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3) }}
                  className="flex flex-wrap items-start justify-between gap-3 p-4 hover:bg-secondary/40"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${meta.color}`}>
                        {meta.label}
                      </span>
                      <span className="text-sm font-medium text-foreground">
                        {log.profile?.full_name || log.profile?.email || "Unknown user"}
                      </span>
                    </div>
                    {log.details && (
                      <p className="mt-1.5 text-sm text-muted-foreground">{log.details}</p>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
