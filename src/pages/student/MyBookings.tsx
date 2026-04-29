import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { Clock, MapPin, RotateCcw, Ticket } from "lucide-react";

function estimateWaitMinutes(position: number | null, slotDuration: number): number | null {
  if (!position || position <= 1) return null;
  return (position - 1) * slotDuration;
}

function formatWait(minutes: number): string {
  if (minutes < 60) return `~${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `~${h}h ${m}m` : `~${h}h`;
}

export default function MyBookings() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBookings = async () => {
    if (!user) return;
    const { data } = await supabase.from("bookings").select("*, queues(*)").eq("student_id", user.id).in("status", ["waiting", "in_progress"]).order("slot_date");
    setBookings(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchBookings();
    if (!user) return;
    const channel = supabase.channel("my-bookings-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings", filter: `student_id=eq.${user.id}` }, () => fetchBookings())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const cancelBooking = async (id: string) => {
    const { error } = await supabase.from("bookings").update({ status: "cancelled" }).eq("id", id);
    if (error) toast.error("Failed to cancel");
    else { toast.success("Booking cancelled"); fetchBookings(); }
  };

  const rejoinQueue = async (b: any) => {
    if (!user) return;
    // Get new position at end of queue
    const { count } = await supabase.from("bookings").select("*", { count: "exact", head: true })
      .eq("queue_id", b.queue_id).eq("slot_date", b.slot_date).eq("slot_time", b.slot_time).neq("status", "cancelled");
    const newPosition = (count || 0) + 1;
    const { error } = await supabase.from("bookings").update({ status: "waiting", position: newPosition }).eq("id", b.id);
    if (error) toast.error("Failed to rejoin");
    else { toast.success(`Rejoined at position #${newPosition}`); fetchBookings(); }
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">My Bookings</h1><p className="text-muted-foreground">Your active queue bookings with live updates</p></div>
      {bookings.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card"><div className="text-4xl mb-3">📭</div><p className="text-muted-foreground">No active bookings. Book a queue slot to get started!</p></div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b, i) => {
            const slotDuration = b.queues?.slot_duration_minutes || 15;
            const waitMin = estimateWaitMinutes(b.position, slotDuration);
            return (
              <motion.div key={b.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="rounded-xl bg-card p-5 shadow-card">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-foreground">{b.queues?.title}</h3>
                      {b.token_number && (
                        <span className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary">
                          <Ticket className="h-3 w-3" /> {b.token_number}
                        </span>
                      )}
                      {b.priority_category && b.priority_category !== "normal" && (
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${b.priority_category === "urgent" ? "bg-warning/10 text-warning" : "bg-info/10 text-info"}`}>
                          {b.priority_category}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{b.slot_date} at {b.slot_time?.slice(0, 5)}</p>
                    {b.queues?.location && <p className="flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" /> {b.queues.location}</p>}

                    {/* Smart wait time */}
                    {b.status === "waiting" && waitMin !== null && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <Clock className="h-3.5 w-3.5 text-info" />
                        <span className="text-sm font-medium text-info">Your turn in {formatWait(waitMin)}</span>
                      </div>
                    )}
                    {b.status === "waiting" && b.position && b.position <= 3 && (
                      <div className="mt-1 rounded-lg bg-warning/10 px-3 py-1.5 text-xs font-semibold text-warning animate-pulse">
                        ⚠️ You are {b.position === 1 ? "next!" : `${b.position} positions away`}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {b.position && (
                      <div className="text-center">
                        <p className="text-xs text-muted-foreground">Position</p>
                        <p className="text-2xl font-bold text-primary">#{b.position}</p>
                      </div>
                    )}
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      b.status === "in_progress" ? "bg-success/10 text-success animate-pulse-soft" : "bg-warning/10 text-warning"
                    }`}>{b.status === "in_progress" ? "🔔 Your Turn!" : "Waiting"}</span>
                    {b.status === "waiting" && (
                      <button onClick={() => cancelBooking(b.id)} className="rounded-lg border border-destructive/30 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/10 transition-all">Cancel</button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* No-show bookings that can rejoin */}
      <NoShowRejoin userId={user?.id} onRejoin={fetchBookings} />
    </div>
  );
}

function NoShowRejoin({ userId, onRejoin }: { userId?: string; onRejoin: () => void }) {
  const [noShows, setNoShows] = useState<any[]>([]);
  useEffect(() => {
    if (!userId) return;
    supabase.from("bookings").select("*, queues(title, slot_duration_minutes)").eq("student_id", userId).eq("status", "no_show")
      .gte("slot_date", new Date().toISOString().split("T")[0]).order("slot_date")
      .then(({ data }) => setNoShows(data || []));
  }, [userId]);

  const rejoin = async (b: any) => {
    const { count } = await supabase.from("bookings").select("*", { count: "exact", head: true })
      .eq("queue_id", b.queue_id).eq("slot_date", b.slot_date).eq("slot_time", b.slot_time).neq("status", "cancelled");
    const newPos = (count || 0) + 1;
    await supabase.from("bookings").update({ status: "waiting", position: newPos }).eq("id", b.id);
    toast.success(`Rejoined at position #${newPos}`);
    setNoShows(prev => prev.filter(x => x.id !== b.id));
    onRejoin();
  };

  if (noShows.length === 0) return null;
  return (
    <div className="space-y-3">
      <h3 className="text-lg font-semibold text-foreground">Missed Your Turn?</h3>
      {noShows.map(b => (
        <div key={b.id} className="rounded-xl bg-destructive/5 border border-destructive/20 p-4 flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">{b.queues?.title}</p>
            <p className="text-sm text-muted-foreground">{b.slot_date} at {b.slot_time?.slice(0,5)}</p>
          </div>
          <button onClick={() => rejoin(b)} className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/20">
            <RotateCcw className="h-3.5 w-3.5" /> Rejoin Queue
          </button>
        </div>
      ))}
    </div>
  );
}
