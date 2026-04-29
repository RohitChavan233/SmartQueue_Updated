import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Ticket, ShieldAlert } from "lucide-react";

export default function FacultyStudents() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!user) return;
    const { data: myQueues } = await supabase.from("queues").select("id, title").eq("faculty_id", user.id);
    const qIds = myQueues?.map(q => q.id) || [];
    if (qIds.length === 0) { setBookings([]); setLoading(false); return; }
    const { data } = await supabase.from("bookings").select("*").in("queue_id", qIds).in("status", ["waiting", "in_progress"]).order("position");

    const studentIds = [...new Set((data || []).map(b => b.student_id))];
    let profileMap: Record<string, any> = {};
    if (studentIds.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("*").in("user_id", studentIds);
      profiles?.forEach(p => { profileMap[p.user_id] = p; });
    }
    const queueMap: Record<string, string> = {};
    myQueues?.forEach(q => { queueMap[q.id] = q.title; });

    setBookings((data || []).map(b => ({ ...b, student_name: profileMap[b.student_id]?.full_name || "Unknown", queue_title: queueMap[b.queue_id] })));
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
    if (!user) return;
    const channel = supabase.channel("faculty-bookings").on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => fetchData()).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const updateStatus = async (id: string, status: string, studentId?: string) => {
    await supabase.from("bookings").update({ status }).eq("id", id);

    // Send notification to student
    if (studentId) {
      const msg = status === "in_progress" ? "🔔 It's your turn now!" :
                  status === "completed" ? "✅ Your appointment is completed" :
                  status === "no_show" ? "❌ You were marked as no-show. You can rejoin from My Bookings." : "";
      if (msg) {
        await supabase.from("notifications").insert({
          user_id: studentId, title: status === "in_progress" ? "Your Turn!" : status === "completed" ? "Completed" : "No Show",
          message: msg, type: status === "in_progress" ? "alert" : "info",
        });
      }
    }

    toast.success(`Marked as ${status}`);
    fetchData();
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  // Current token display
  const inProgress = bookings.find(b => b.status === "in_progress");

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Students in Queue</h1><p className="text-muted-foreground">Real-time view of students waiting</p></div>

      {/* Current Token Display */}
      {inProgress && (
        <div className="rounded-xl bg-success/5 border border-success/20 p-5 flex items-center gap-4">
          <div className="rounded-xl bg-success/10 p-4"><Ticket className="h-8 w-8 text-success" /></div>
          <div>
            <p className="text-sm text-muted-foreground">Now Serving</p>
            <p className="text-3xl font-bold text-success">{inProgress.token_number || `#${inProgress.position}`}</p>
            <p className="text-sm text-foreground">{inProgress.student_name}</p>
          </div>
        </div>
      )}

      {bookings.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card"><p className="text-muted-foreground">No students in queue right now</p></div>
      ) : (
        <div className="space-y-3">
          {bookings.map(b => (
            <div key={b.id} className="rounded-xl bg-card p-5 shadow-card flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="text-center min-w-[48px]">
                  <p className="text-xs text-muted-foreground">Token</p>
                  <p className="text-lg font-bold text-primary">{b.token_number || `#${b.position}`}</p>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-foreground">{b.student_name}</p>
                    {b.priority_category && b.priority_category !== "normal" && (
                      <span className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${b.priority_category === "urgent" ? "bg-warning/10 text-warning" : "bg-info/10 text-info"}`}>
                        <ShieldAlert className="h-3 w-3" /> {b.priority_category}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{b.queue_title} • Pos #{b.position} • {b.slot_time?.slice(0,5)}</p>
                </div>
              </div>
              <div className="flex gap-2">
                {b.status === "waiting" && <button onClick={() => updateStatus(b.id, "in_progress", b.student_id)} className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-medium text-success hover:bg-success/20">Call Next</button>}
                {b.status === "in_progress" && <button onClick={() => updateStatus(b.id, "completed", b.student_id)} className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20">Complete</button>}
                <button onClick={() => updateStatus(b.id, "no_show", b.student_id)} className="rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20">No Show</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
