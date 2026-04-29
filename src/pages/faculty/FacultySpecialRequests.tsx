import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";

export default function FacultySpecialRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    if (!user) return;
    const { data } = await supabase.from("special_appointments").select("*").eq("faculty_id", user.id).order("created_at", { ascending: false });
    const studentIds = [...new Set((data || []).map(r => r.student_id))];
    let profileMap: Record<string, string> = {};
    if (studentIds.length > 0) {
      const { data: profiles } = await supabase.from("profiles").select("user_id, full_name").in("user_id", studentIds);
      profiles?.forEach(p => { profileMap[p.user_id] = p.full_name || "Unknown"; });
    }
    setRequests((data || []).map(r => ({ ...r, student_name: profileMap[r.student_id] })));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [user]);

  const handleAction = async (id: string, status: string, notes?: string) => {
    const req = requests.find(r => r.id === id);
    await supabase.from("special_appointments").update({ status, faculty_notes: notes }).eq("id", id);
    if (req?.student_id) {
      await supabase.from("notifications").insert({
        user_id: req.student_id,
        title: status === "approved" ? "Special appointment approved ✅" : "Special appointment rejected",
        message: status === "approved"
          ? `Your request "${req.reason}" was approved by faculty.`
          : `Your request "${req.reason}" was rejected.`,
        type: status === "approved" ? "success" : "info",
      });
    }
    if (user) {
      const { logActivity } = await import("@/lib/activityLog");
      await logActivity({
        userId: user.id,
        action: `special_request_${status}`,
        entityType: "special_appointment",
        entityId: id,
        details: `Special request ${status}`,
      });
    }
    toast.success(`Request ${status}`);
    fetchData();
  };

  if (loading) return <div className="flex justify-center py-12"><div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" /></div>;

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-foreground">Special Appointment Requests</h1><p className="text-muted-foreground">Approve or reject student requests</p></div>
      {requests.length === 0 ? (
        <div className="rounded-xl bg-card p-12 text-center shadow-card"><p className="text-muted-foreground">No special requests</p></div>
      ) : (
        <div className="space-y-3">
          {requests.map(r => (
            <div key={r.id} className="rounded-xl bg-card p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-foreground">{r.student_name}</p>
                  <p className="font-medium text-foreground mt-1">{r.reason}</p>
                  {r.description && <p className="text-sm text-muted-foreground mt-1">{r.description}</p>}
                  {r.preferred_date && <p className="text-sm text-muted-foreground">📅 {r.preferred_date} {r.preferred_time?.slice(0,5)}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    r.status === "approved" ? "bg-success/10 text-success" : r.status === "rejected" ? "bg-destructive/10 text-destructive" : "bg-warning/10 text-warning"
                  }`}>{r.status}</span>
                  {r.status === "pending" && <>
                    <button onClick={() => handleAction(r.id, "approved")} className="rounded-lg bg-success/10 px-3 py-1.5 text-xs font-medium text-success hover:bg-success/20">Approve</button>
                    <button onClick={() => handleAction(r.id, "rejected")} className="rounded-lg bg-destructive/10 px-3 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20">Reject</button>
                  </>}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
